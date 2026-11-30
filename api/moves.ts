/* GET /api/moves?site=pokpok.ai → the dashboard's data: the watched site, its rivals, when it was last read,
 * and every saved rival move with its day, link, label and So what (newest first). */
import { rpc } from "./_lib.js";

export default async function handler(req: any, res: any) {
  const site = String(req.query?.site ?? "").toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(site)) return res.status(400).json({ error: "Which site?" });
  try {
    const data = await rpc("nubble_read", { p_site: site });
    if (!data) return res.status(404).json({ error: "This site is not watched yet." });
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json(data);
  } catch (e: any) {
    return res.status(502).json({ error: "Could not read the dashboard.", detail: String(e?.message ?? e) });
  }
}
