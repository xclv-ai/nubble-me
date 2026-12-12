/* POST /api/refresh?site=pokpok.ai: the dashboard's "Read now" button (owner, 30 Nov: "where is button to refresh?").
 * Fills missing Executive summaries and So whats (up to 8 per press), and reads this week's rival news again
 * when the last read is older than 15 minutes. The cron secret stays on the server. */
import { rpc } from "./_lib.js";
import { annotate, readSite, type Watch } from "./_read.js";
import { refuse } from "./_limit.js";

export const config = { maxDuration: 300 };

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const site = String(req.query?.site ?? "").toLowerCase().replace(/^www\./, "");
  const key = process.env.CRON_SECRET;
  if (!key || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(site)) return res.status(400).json({ error: "Which site?" });
  const no = refuse(req, "refresh");
  if (no) return res.status(429).json({ error: no });
  try {
    const [w]: Watch[] = (await rpc("nubble_job", { p_secret: key, p_action: "watches", p_site: site })) ?? [];
    if (!w) return res.status(404).json({ error: "This site is not watched yet." });
    const now = new Date();
    const stale = !w.last_run || now.getTime() - new Date(w.last_run).getTime() > 15 * 60e3;
    const [added, explained] = await Promise.all([
      stale ? readSite(w, now, key).then(async (n) => (await rpc("nubble_job", { p_secret: key, p_action: "stamp", p_site: site }), n)) : Promise.resolve(0),
      annotate(w, key).catch(() => 0),
    ]);
    return res.status(200).json({ added, explained, read: stale });
  } catch (e: any) {
    return res.status(502).json({ error: "Could not read now.", detail: String(e?.message ?? e) });
  }
}
