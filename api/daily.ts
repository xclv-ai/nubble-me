/* GET /api/daily: the daily reading (owner, 30 Nov 2026: "it should be a fully working service").
 * Vercel cron calls it every morning (vercel.json). For every watched site in nubble_watch:
 * 1. Firecrawl searches the last week's news for each rival.
 * 2. Only results that name the rival are kept; links already saved are skipped.
 * 3. The model labels each new move for this one site (code red / weakened / worth knowing / none)
 *    and writes its So what, using only the result text.
 * 4. New moves go into nubble_moves with their day and link; last_run is stamped.
 * Protected by CRON_SECRET (Vercel sends it as a Bearer token). */
import { ask, db, search, type Hit } from "./_lib";

type Rival = { name: string };
type Watch = { site: string; main_claim: string | null; rivals: Rival[] };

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

async function readSite(w: Watch, now: Date) {
  const known = new Set<string>(((await db(`nubble_moves?site=eq.${encodeURIComponent(w.site)}&select=url`)) ?? []).map((r: any) => r.url));
  const found: (Hit & { rival: string })[] = [];
  for (const r of w.rivals) {
    const first = r.name.toLowerCase().split(" ")[0].replace(/\.ai$/, "");
    const hits = await search(`"${r.name}"`, 6, "qdr:w", true).catch(() => [] as Hit[]);
    for (const h of hits) {
      if (known.has(h.url) || found.some((f) => f.url === h.url)) continue;
      if (!`${h.title} ${h.description}`.toLowerCase().includes(first)) continue;
      found.push({ ...h, rival: r.name });
    }
  }
  if (!found.length) return 0;
  const pool = found.map((h, i) => `[${i}] rival: ${h.rival}\n${h.url}\n${h.title}\n${h.description}`).join("\n\n");
  const out = await ask(
    "You are Nubble. For one startup you read its rivals' news and say what each item means for that startup. Plain words, short sentences. Use only the result text. Skip 'best tools' lists, comparison pages, reviews and items not about the rival itself. Never invent.",
    `Startup: ${w.site}. Its main claim: ${w.main_claim ?? "unknown"}.\n\nResults:\n${pool}\n\nReturn {"items": [{"result": number, "title": string (rival name first, under 80 characters), "label": "code-red" | "weakened" | "worth-knowing" | "none", "soWhat": string (one or two sentences: what it changes for ${w.site}; say "No change needed." when nothing)}]}. Include every real rival move, skip the rest. "code-red" only when the rival now makes the same main claim or ships the same product; "weakened" when it takes away part of what makes ${w.site} different.`,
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
      so_what: x.soWhat ? String(x.soWhat).slice(0, 600) : null,
      source: "daily",
    }));
  if (rows.length) await db("nubble_moves?on_conflict=site,url", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates" }, body: JSON.stringify(rows) });
  return rows.length;
}

export default async function handler(req: any, res: any) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers?.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "not allowed" });
  const now = new Date();
  const watches: Watch[] = (await db("nubble_watch?active=eq.true&select=site,main_claim,rivals")) ?? [];
  const report: Record<string, number | string> = {};
  for (const w of watches) {
    try {
      report[w.site] = await readSite(w, now);
      await db(`nubble_watch?site=eq.${encodeURIComponent(w.site)}`, { method: "PATCH", body: JSON.stringify({ last_run: now.toISOString() }) });
    } catch (e: any) {
      report[w.site] = `failed: ${String(e?.message ?? e)}`;
    }
  }
  return res.status(200).json({ ran: now.toISOString(), added: report });
}
