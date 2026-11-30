/* GET /api/original?site=pokpok.ai&url=… → the readable text of one saved move's original page, for the
 * "Original" depth. Only links already saved for that site are fetched (no open proxy). Free: a plain fetch. */
import { rpc } from "./_lib.js";
import { extract } from "./_extract.js";

const real = (u: string) => {
  try {
    const x = new URL(u);
    return (x.hostname.endsWith("google.com") && (x.searchParams.get("url") || x.searchParams.get("q"))) || u;
  } catch {
    return u;
  }
};

export default async function handler(req: any, res: any) {
  const site = String(req.query?.site ?? "").toLowerCase().replace(/^www\./, "");
  const url = String(req.query?.url ?? "");
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(site) || !url) return res.status(400).json({ error: "Which site and link?" });
  try {
    const data = await rpc("nubble_read", { p_site: site });
    const move = (data?.moves ?? []).find((m: any) => m.url === url || real(m.url) === url);
    if (!move) return res.status(404).json({ error: "This link is not one of your saved moves." });
    const target = real(move.url);
    if (!/^https?:\/\//.test(target)) return res.status(400).json({ error: "Bad link." });
    const r = await fetch(target, { headers: { "user-agent": "Mozilla/5.0 (compatible; nubble-reader/1.0)", accept: "text/html" }, signal: AbortSignal.timeout(9000), redirect: "follow" });
    if (!r.ok) return res.status(502).json({ error: `The source answered ${r.status}.` });
    const out = extract(await r.text());
    res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).json({ url: target, ...out });
  } catch (e: any) {
    return res.status(502).json({ error: "Could not read the original.", detail: String(e?.message ?? e) });
  }
}
