/* GET /api/daily: the daily reading (owner, 30 Nov 2026: "it should be a fully working service").
 * Vercel cron calls it every morning (vercel.json). For every watched site in nubble_watch:
 * 1. Firecrawl searches the last week's news for each rival.
 * 2. Only results that name the rival are kept; links already saved are skipped.
 * 3. The model labels each new move for this one site (code red / weakened / worth knowing / none)
 *    and writes its So what, using only the result text.
 * 4. New moves go into nubble_moves with their day and link; last_run is stamped.
 * Protected by CRON_SECRET (Vercel sends it as a Bearer token). */
import { rpc } from "./_lib.js";
export const config = { maxDuration: 300 };
import { annotate, readSite, type Watch } from "./_read.js";

export default async function handler(req: any, res: any) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers?.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "not allowed" });
  const now = new Date();
  const watches: Watch[] = (await rpc("nubble_job", { p_secret: secret, p_action: "watches" })) ?? [];
  const report: Record<string, number | string> = {};
  for (const w of watches) {
    try {
      report[w.site] = await readSite(w, now, secret);
      await annotate(w, secret).catch(() => 0);
      await rpc("nubble_job", { p_secret: secret, p_action: "stamp", p_site: w.site });
    } catch (e: any) {
      report[w.site] = `failed: ${String(e?.message ?? e)}`;
    }
  }
  return res.status(200).json({ ran: now.toISOString(), added: report });
}
