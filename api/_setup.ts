/* Add your site (owner, 1 Dec 2026: "add your url and system should find competitors, sensitive topics and brand statements").
 * draftSite: reads the homepage and works out three lists for the person to confirm or correct:
 *   rivals     found by a live web search only, each with the link of the page that names it (never from memory),
 *   topics     the subjects where a rival's move would hurt this company most (what Nubble watches hardest),
 *   statements the claims the company makes about itself, copied word for word from its own page (what Nubble defends).
 * confirmSite: saves the corrected lists, switches the daily reading on, and reads this week's news once. */
import { ask, fc, hostOf, rpc, search, type Hit } from "./_lib.js";
import { readSite, realQuote, type Watch } from "./_read.js";

export type Rival = { name: string; url: string; foundAt: string };
export type Topic = { topic: string; why: string };
export type Statement = { text: string; url: string };
export type Product = { name: string; what: string };
export type Edge = { text: string };
export type Draft = { site: string; name: string; sells: string; whoBuys: string; products: Product[]; edge: Edge[]; rivals: Rival[]; topics: Topic[]; statements: Statement[]; read_at: string };

const first = (name: string) => name.toLowerCase().split(/[\s.]/)[0];
const names = (h: Hit, name: string) => `${h.title} ${h.description}`.toLowerCase().includes(first(name));

export async function draftSite(site: string, about?: string): Promise<Draft> {
  // 1. read the homepage
  const home = `https://${site}`;
  const page = await fc("scrape", { url: home, formats: ["markdown"], onlyMainContent: true, timeout: 30000 }).catch(() => null);
  const md = String(page?.data?.markdown ?? "").slice(0, 9000);
  if (md.length < 200 && !about) throw new Error(`could not read ${site}. Tell me in plain words what the company sells and who its rivals are.`);

  // 2. profile, topics and statements, from the page only
  const p = await ask(
    "You read a startup's homepage and describe it plainly, using only what the page says. Never use memory. If the page does not say something, write \"not on the page\".",
    `Homepage of ${site}:\n\n${md || "(the page could not be read)"}\n\n${about ? `The founder adds, in their own words: ${about}\n\n` : ""}Return {` +
      `"name": string (the company or product name as the page writes it), ` +
      `"sells": string (what the product does, one plain line), ` +
      `"whoBuys": string (the buyer), ` +
      `"products": [{"name": string (the product or plan name as the page writes it), "what": string (one plain line: what it does)}] (1 to 5 products the page names; one entry for the whole company when it sells one thing), ` +
      `"edge": string[] (2 to 4 short plain sentences: what makes this company different from others in its market, as the page shows it: what it does that others do not, proof it gives, numbers it cites. Your words, the page's facts. Nothing the page does not say), ` +
      `"statements": string[] (3 to 5 claims the company makes about itself: what it promises, what makes it different. Copy each one word for word from the page, one full sentence or headline each, the strongest first), ` +
      `"topics": [{"topic": string (2 to 5 words, a subject someone would search news for), "why": string (one plain sentence: why a rival's move here would hurt ${site}, tied to what the page says)}] (3 to 5 topics: where a rival's launch, price cut or copied claim would hurt this company most), ` +
      `"searchQuery": string (a web search phrase that finds lists of this product's competitors, for example "best AI meeting note taker tools")}`,
  );
  const statements: Statement[] = (Array.isArray(p.statements) ? p.statements : [])
    .map((s: unknown) => realQuote(s, md))
    .filter((s: string | null): s is string => !!s)
    .slice(0, 5)
    .map((text: string) => ({ text, url: home }));
  const topics: Topic[] = (Array.isArray(p.topics) ? p.topics : [])
    .filter((t: any) => t?.topic)
    .slice(0, 5)
    .map((t: any) => ({ topic: String(t.topic).slice(0, 60), why: String(t.why ?? "").slice(0, 240) }));
  const name = String(p.name || site).trim();
  const products: Product[] = (Array.isArray(p.products) ? p.products : [])
    .filter((x: any) => x?.name)
    .slice(0, 5)
    .map((x: any) => ({ name: String(x.name).slice(0, 80), what: String(x.what ?? "").slice(0, 200) }));
  const edge: Edge[] = (Array.isArray(p.edge) ? p.edge : [])
    .map((x: unknown) => String(x ?? "").trim())
    .filter((x: string) => x.length > 10)
    .slice(0, 4)
    .map((text: string) => ({ text: text.slice(0, 240) }));

  // 3. rivals: direct rivals and major players, only companies named in a live search, each with its link
  const both = await Promise.all([
    search(String(p.searchQuery || `${site} competitors`), 8).catch(() => [] as Hit[]),
    search(`${site} alternatives competitors`, 8).catch(() => [] as Hit[]),
  ]);
  const seen = new Set<string>();
  const hits = both.flat().filter((h) => hostOf(h.url) !== site && !seen.has(h.url) && (seen.add(h.url), true)).slice(0, 14);
  let rivals: Rival[] = [];
  if (hits.length) {
    const pool = hits.map((h, i) => `[${i}] ${h.url}\n${h.title}\n${h.description}`).join("\n\n");
    const picked = await ask(
      "You name a startup's competitors. Use ONLY companies named in the search results given. Never use memory. Each company must point to the index of the result where it is named.",
      `Startup: ${name} (${site}). It sells: ${p.sells}. Its buyers: ${p.whoBuys}.\n\nSearch results:\n${pool}\n\nReturn {"rivals": [{"name": string, "result": number}]} with at most 7 companies: direct competitors that sell the same thing to the same buyers first, then the major players in this market. Biggest threat first. Never ${name} itself, never the website that published the list.`,
    );
    const self = first(name);
    rivals = (Array.isArray(picked.rivals) ? picked.rivals : [])
      .map((r: any) => ({ name: String(r.name ?? "").trim(), hit: hits[Number(r.result)] }))
      .filter((r: any) => r.name && r.hit && names(r.hit, r.name) && first(r.name) !== self)
      .filter((r: any, i: number, all: any[]) => all.findIndex((x) => x.name.toLowerCase() === r.name.toLowerCase()) === i)
      .slice(0, 7)
      .map((r: any) => ({ name: r.name, url: r.hit.url, foundAt: hostOf(r.hit.url) }));
  }
  return { site, name, sells: String(p.sells ?? ""), whoBuys: String(p.whoBuys ?? ""), products, edge, rivals, topics, statements, read_at: new Date().toISOString() };
}

/** A rival the person added: a web address is used as it is; a name is found with a live search tied to this
 * market, so a name twin (the Pok Pok kids' game for POKPOK) is not picked. Dropped when nothing names it. */
async function linkFor(raw: string, market: string): Promise<Rival | null> {
  if (/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(raw)) {
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return { name: hostOf(url) || raw, url, foundAt: hostOf(url) };
  }
  const words = market.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const hits = await search(`"${raw}" ${market}`, 5).catch(() => [] as Hit[]);
  const fits = (h: Hit) => names(h, raw) && words.some((w) => `${h.title} ${h.description}`.toLowerCase().includes(w));
  const h = hits.find((x) => fits(x) && hostOf(x.url).includes(first(raw))) ?? hits.find(fits);
  return h ? { name: raw, url: h.url, foundAt: hostOf(h.url) } : null;
}

export type Fix = { rivals?: (string | { name: string; url?: string })[]; topics?: string[]; statements?: string[]; products?: string[]; edge?: string[] };

/** Save the confirmed lists (the draft, with the person's corrections), switch the daily reading on, read once now. */
export async function confirmSite(site: string, fix: Fix, key: string) {
  const draft: Draft | null = await rpc("nubble_job", { p_secret: key, p_action: "get_draft", p_site: site });
  if (!draft) return { error: `Nubble has no lists for ${site} yet. Add the site first.` };
  const market = draft?.topics?.[0]?.topic ?? draft?.sells?.split(" ").slice(0, 6).join(" ") ?? "";
  const byName = new Map((draft?.rivals ?? []).map((r) => [r.name.toLowerCase(), r]));
  let rivals: Rival[] = draft?.rivals ?? [];
  const dropped: string[] = [];
  if (fix.rivals?.length) {
    rivals = [];
    for (const raw of fix.rivals.slice(0, 8)) {
      const nm = (typeof raw === "string" ? raw : raw?.name ?? "").trim();
      if (!nm) continue;
      const url = typeof raw === "string" ? undefined : raw.url;
      const known = byName.get(nm.toLowerCase());
      const r = known ?? (url && /^https?:\/\//.test(url) ? { name: nm, url, foundAt: hostOf(url) } : await linkFor(nm, market));
      if (r) rivals.push(r); else dropped.push(nm);
    }
  }
  const whyOf = new Map((draft?.topics ?? []).map((t) => [t.topic.toLowerCase(), t.why]));
  const topics: Topic[] = fix.topics?.length
    ? fix.topics.slice(0, 6).map((t) => ({ topic: String(t).slice(0, 60), why: whyOf.get(String(t).toLowerCase()) ?? "Added by you." }))
    : draft?.topics ?? [];
  const statements: Statement[] = fix.statements?.length
    ? fix.statements.slice(0, 6).map((t) => ({ text: String(t).slice(0, 400), url: draft?.statements.find((s) => s.text === t)?.url ?? "added by you" }))
    : draft?.statements ?? [];
  const whatOf = new Map((draft?.products ?? []).map((x) => [x.name.toLowerCase(), x.what]));
  const products: Product[] = fix.products?.length
    ? fix.products.slice(0, 6).map((n) => ({ name: String(n).slice(0, 80), what: whatOf.get(String(n).toLowerCase()) ?? "Added by you." }))
    : draft?.products ?? [];
  const edge: Edge[] = fix.edge?.length ? fix.edge.slice(0, 5).map((t) => ({ text: String(t).slice(0, 240) })) : draft?.edge ?? [];
  if (!rivals.length) return { error: `No rival with a source link is left for ${site}, so there is nothing to watch. Name one or two rivals.` };
  await rpc("nubble_job", { p_secret: key, p_action: "confirm", p_site: site, p_rows: { rivals, topics, statements, products, edge, main_claim: statements[0]?.text ?? null } });
  const w: Watch = { site, main_claim: statements[0]?.text ?? null, rivals, topics, statements, products, edge };
  const added = await readSite(w, new Date(), key);
  await rpc("nubble_job", { p_secret: key, p_action: "stamp", p_site: site });
  return { added, rivals, topics, statements, products, edge, dropped };
}
