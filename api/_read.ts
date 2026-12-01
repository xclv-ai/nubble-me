/* Shared reading steps for /api/daily and /api/refresh. */
import { ask, fc, rpc, search, type Hit } from "./_lib.js";

type Rival = { name: string };
type Topic = { topic: string };
type Statement = { text: string };
export type Watch = { site: string; main_claim: string | null; rivals: Rival[]; topics?: Topic[]; statements?: Statement[]; products?: { name: string }[]; edge?: { text: string }[]; last_run?: string | null };

/** Sites added with "add your site" carry their own sensitive topics and brand statements; pokpok.ai keeps the original reading. */
const marketQuery = (w: Watch) => (w.topics?.length ? w.topics.slice(0, 3).map((t) => t.topic).join(" OR ") : MARKET_QUERY);
const marketIs = (w: Watch) => (w.topics?.length ? w.topics.map((t) => t.topic).join(", ") : "AI search, AI visibility or how AI describes brands");
const claims = (w: Watch) => (w.statements && w.statements.length > 1 ? ` Its other brand statements: ${w.statements.slice(1).map((s) => `"${s.text}"`).join(" ")}.` : "") +
  (w.products?.length ? ` Its products: ${w.products.map((p) => p.name).join(", ")}.` : "") +
  (w.edge?.length ? ` What makes it different: ${w.edge.map((e) => e.text).join(" ")}` : "");

/** This week's news in the category every watched site sits in (one category today: AI search visibility and brand perception). */
const MARKET_QUERY = "AI search visibility OR \"generative engine optimization\" OR \"brand perception\" AI";

const DAY = (d: Date) => d.toISOString().slice(0, 10);

/** "3 days ago", "Nov 19, 2026", "2026-11-19" → YYYY-MM-DD, or today when unknown. */
function dayOf(raw: string | undefined, now: Date) {
  if (!raw) return DAY(now);
  const ago = raw.match(/(\d+)\s+(hour|day|week)s?\s+ago/i);
  if (ago) {
    const n = Number(ago[1]);
    const ms = ago[2].toLowerCase() === "hour" ? 0 : ago[2].toLowerCase() === "day" ? n * 864e5 : n * 7 * 864e5;
    return DAY(new Date(now.getTime() - ms));
  }
  const t = Date.parse(raw);
  return Number.isNaN(t) ? DAY(now) : DAY(new Date(t));
}

export async function readSite(w: Watch, now: Date, key: string) {
  const known = new Set<string>((await rpc("nubble_job", { p_secret: key, p_action: "known", p_site: w.site })) ?? []);
  const found: (Hit & { rival: string })[] = [];
  const all = await Promise.all(w.rivals.map((r) => search(`"${r.name}"`, 6, "qdr:w", true).catch(() => [] as Hit[])));
  // the market itself, not only the rivals (owner, 30 Nov: "where are news?")
  const market = await search(marketQuery(w), 8, "qdr:w", true).catch(() => [] as Hit[]);
  for (const h of market) if (!known.has(h.url) && !found.some((f) => f.url === h.url)) found.push({ ...h, rival: "Market" });
  for (const [i, r] of w.rivals.entries()) {
    const first = r.name.toLowerCase().split(" ")[0].replace(/\.ai$/, "");
    for (const h of all[i]) {
      if (known.has(h.url) || found.some((f) => f.url === h.url)) continue;
      if (!`${h.title} ${h.description}`.toLowerCase().includes(first)) continue;
      found.push({ ...h, rival: r.name });
    }
  }
  if (!found.length) return 0;
  const pool = found.map((h, i) => `[${i}] rival: ${h.rival}\n${h.url}\n${h.title}\n${h.description}`).join("\n\n");
  const out = await ask(
    `You are Nubble. For one startup you read its rivals' news and say what each item means for that startup. Plain words, short sentences. Use only the result text. Skip 'best tools' lists, comparison pages and reviews. A rival item must be about the rival itself (not a different company with a similar name); a 'Market' item must be real news about ${marketIs(w)}. Never invent.`,
    `Startup: ${w.site}. Its main claim: ${w.main_claim ?? "unknown"}.${claims(w)}\n\nResults:\n${pool}\n\nReturn {"items": [{"result": number, "title": string (for a rival item the rival name first; for a Market item the company or source first; under 80 characters), "label": "code-red" | "weakened" | "worth-knowing" | "none", "summary": string (executive summary: two or three plain sentences on what the rival did, from the result text only), "soWhat": string (one or two sentences: what it changes for ${w.site}, spoken to its founder as \"you\" and \"your\", never by the company name; say "No change needed." when nothing)}]}. Include every real rival move, skip the rest. "code-red" only when the rival now makes the same main claim or ships the same product; "weakened" when it takes away part of what makes ${w.site} different.`,
  );
  const rows = (Array.isArray(out.items) ? out.items : [])
    .map((x: any) => ({ x, h: found[Number(x.result)] }))
    .filter(({ x, h }: any) => h && x.title)
    .map(({ x, h }: any) => ({
      site: w.site,
      rival: h.rival,
      day: dayOf(h.date, now),
      title: String(x.title).slice(0, 160),
      url: h.url,
      label: ["code-red", "weakened", "worth-knowing"].includes(x.label) ? x.label : null,
      summary: x.summary ? String(x.summary).slice(0, 800) : null,
      so_what: x.soWhat ? String(x.soWhat).slice(0, 600) : null,
      source: "daily",
    }));
  return rows.length ? Number(await rpc("nubble_job", { p_secret: key, p_action: "save", p_rows: rows })) : 0;
}


/** Fill the Executive summary and So what of saved moves that lack them (up to 8 per call), from each page's own text. */
export async function annotate(w: Watch, key: string) {
  const todo: { rival: string; title: string; url: string; label: string | null }[] = (await rpc("nubble_job", { p_secret: key, p_action: "missing", p_site: w.site })) ?? [];
  if (!todo.length) return 0;
  const pages = await Promise.all(
    todo.map((m) =>
      fc("scrape", { url: m.url, formats: ["markdown"], onlyMainContent: true, timeout: 20000 })
        .then((j: any) => String(j?.data?.markdown ?? "").replace(/\s+/g, " ").slice(0, 2500))
        .catch(() => ""),
    ),
  );
  const pool = todo.map((m, i) => `[${i}] rival: ${m.rival}\ntitle: ${m.title}\n${m.url}\n${pages[i] || "(page could not be read; use the title only)"}`).join("\n\n");
  const out = await ask(
    "You are Nubble. For one startup you explain each rival move in plain words, short sentences. Use only the given text. Never invent numbers or facts.",
    `Startup: ${w.site}. Its main claim: ${w.main_claim ?? "unknown"}.\n\nMoves:\n${pool}\n\nReturn {"items": [{"move": number, "summary": string (executive summary: two or three plain sentences on what the rival did), "label": "code-red" | "weakened" | "worth-knowing" | "none", "soWhat": string (one or two sentences: what it changes for ${w.site}, spoken to its founder as \"you\" and \"your\", never by the company name; say "No change needed." when nothing), "quote": string (the one to three sentences of the page that carry the news, copied word for word from the given text, under 300 characters; empty when the page could not be read)}]} with one item per move. "code-red" only when the rival now makes the same main claim or ships the same product; "weakened" when it takes away part of what makes ${w.site} different.`,
  );
  const rows = (Array.isArray(out.items) ? out.items : [])
    .map((x: any) => ({ x, m: todo[Number(x.move)] }))
    .filter(({ m }: any) => m)
    .map(({ x, m }: any) => ({
      url: m.url,
      summary: x.summary ? String(x.summary).slice(0, 800) : null,
      so_what: x.soWhat ? String(x.soWhat).slice(0, 600) : "No change needed.",
      label: ["code-red", "weakened", "worth-knowing"].includes(x.label) ? x.label : null,
      // Original = a quoted part plus the link (owner, 1 Dec). Kept only when it really is in the page text.
      quote: realQuote(x.quote, pages[todo.indexOf(m)]),
    }));
  return rows.length ? Number(await rpc("nubble_job", { p_secret: key, p_action: "annotate", p_site: w.site, p_rows: rows })) : 0;
}

const flat = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** A model's quote counts only when its words appear in the page text as they are. */
export function realQuote(q: unknown, page: string | undefined) {
  const s = String(q ?? "").replace(/\s+/g, " ").trim();
  if (s.length < 30 || !page) return null;
  return flat(page).includes(flat(s)) ? s.slice(0, 600) : null;
}

/** The paragraph of a page that carries the story (most words shared with its title and summary), cut to whole
 * sentences under 320 characters: the Original's quoted part. Null when no paragraph clearly matches. */
export async function firstQuote(url: string, hint: string) {
  const j: any = await fc("scrape", { url, formats: ["markdown"], onlyMainContent: true, timeout: 20000 });
  const md = String(j?.data?.markdown ?? "");
  const want = new Set(flat(hint).split(" ").filter((w) => w.length > 4));
  let best = "", top = 0;
  for (const raw of md.split(/\n\s*\n/)) {
    const p = raw.replace(/\s+/g, " ").trim();
    if (p.length < 100 || /^(#|>|!\[|\||\* |- |\[[^\]]*\]\([^)]*\)$)/.test(p) || /cookie|subscribe|sign up|newsletter|shareholder|all rights reserved/i.test(p)) continue;
    const plain = p.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "");
    const hits = new Set(flat(plain).split(" ").filter((w) => want.has(w))).size;
    if (hits > top) { top = hits; best = plain; }
  }
  if (top < 3) return null;
  const sentences = best.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [best];
  let out = "";
  for (const x of sentences) { if ((out + x).length > 320) break; out += x; }
  return (out || best.slice(0, 300)).trim();
}
