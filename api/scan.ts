/* POST /api/scan { url } → the free run (owner go, 30 Nov 2026: "go scan").
 * 1. Firecrawl reads the founder's homepage.
 * 2. A cheap z.ai model writes the profile: what they sell, who buys, main claim, and a search phrase.
 * 3. Firecrawl searches the web live for rivals. The model may only name companies that appear in those
 *    results, and every rival keeps the link it was found at (checked here, not trusted).
 * 4. Firecrawl searches recent news on the top rivals; the model writes up to three So whats from those
 *    results only, each with its source link.
 * Keys come from Vercel env: FIRECRAWL_API_KEY, ZAI_API_KEY (optional ZAI_MODEL). */

import { refuse } from "./_limit.js";

const FC = "https://api.firecrawl.dev/v2";
const ZAI = "https://api.z.ai/api/paas/v4/chat/completions";

type Hit = { url: string; title: string; description: string };

async function fc(path: string, body: unknown) {
  const r = await fetch(`${FC}/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`firecrawl ${path} ${r.status}`);
  return r.json();
}

async function search(query: string, limit: number, tbs?: string, news = false): Promise<Hit[]> {
  const j = await fc("search", { query, limit, ...(tbs ? { tbs } : {}), ...(news ? { sources: ["news"] } : {}) });
  const list = (news ? j?.data?.news : null) ?? j?.data?.web ?? j?.data ?? [];
  return (Array.isArray(list) ? list : [])
    .map((w: any) => ({ url: String(w.url ?? ""), title: String(w.title ?? ""), description: String(w.description ?? w.snippet ?? "") }))
    .filter((w: Hit) => w.url);
}

async function ask(system: string, user: string): Promise<any> {
  const r = await fetch(ZAI, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.ZAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.ZAI_MODEL || "glm-5.3-flashx",
      temperature: 0.2,
      messages: [
        { role: "system", content: `${system}\nAnswer with one JSON object only. No markdown.` },
        { role: "user", content: user },
      ],
    }),
  });
  if (!r.ok) throw new Error(`model ${r.status}`);
  const j = await r.json();
  const text: string = j?.choices?.[0]?.message?.content ?? "";
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("model gave no json");
  return JSON.parse(m[0]);
}

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.FIRECRAWL_API_KEY || !process.env.ZAI_API_KEY) return res.status(503).json({ error: "scan not switched on yet" });
  const raw = String(req.body?.url ?? "").trim();
  const url = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
  const site = hostOf(url);
  if (!site || !site.includes(".")) return res.status(400).json({ error: "That does not look like a website." });
  // two locks before the first paid call: one free look per person a day, and a daily total for everybody
  const no = refuse(req, "scan");
  if (no) return res.status(429).json({ error: no });

  try {
    // 1. read the homepage
    const page = await fc("scrape", { url, formats: ["markdown"], onlyMainContent: true });
    const md: string = String(page?.data?.markdown ?? "").slice(0, 9000);
    if (md.length < 200) return res.status(422).json({ error: "We could not read that page." });

    // 2. profile
    const profile = await ask(
      "You read a startup's homepage and describe it plainly, using only what the page says. If the page does not say something, write \"not on the page\".",
      `Homepage of ${site}:\n\n${md}\n\nReturn {"sells": string, "whoBuys": string, "market": string, "mainClaim": string (quote the page), "searchQuery": string (a web search phrase that finds lists of this product's competitors, e.g. "best AI meeting note taker tools")}`,
    );

    // 3. rivals from a live search only
    // two searches: the category list, and people asking for alternatives to this exact site
    const both = await Promise.all([
      search(String(profile.searchQuery || `${site} competitors`), 6),
      search(`${site} alternatives competitors`, 6).catch(() => [] as Hit[]),
    ]);
    const seen = new Set<string>();
    const hits = both.flat().filter((h) => hostOf(h.url) !== site && !seen.has(h.url) && (seen.add(h.url), true)).slice(0, 10);
    const pool = hits.map((h, i) => `[${i}] ${h.url}\n${h.title}\n${h.description}`).join("\n\n");
    const picked = await ask(
      "You name a startup's competitors. Use ONLY companies named in the search results given. Never use memory. Each company must point to the index of the result where it is named.",
      `Startup: ${site}. It sells: ${profile.sells}. Main claim: ${profile.mainClaim}.\n\nSearch results:\n${pool}\n\nReturn {"rivals": [{"name": string, "result": number}]} with at most 6 direct competitors, biggest threat first. Do not include ${site}.`,
    );
    const rivals = (Array.isArray(picked.rivals) ? picked.rivals : [])
      .map((r: any) => ({ name: String(r.name ?? "").trim(), hit: hits[Number(r.result)] }))
      .filter((r: any) => r.name && r.hit && `${r.hit.title} ${r.hit.description}`.toLowerCase().includes(r.name.toLowerCase().split(" ")[0]))
      .slice(0, 6)
      .map((r: any) => ({ name: r.name, foundAt: hostOf(r.hit.url), url: r.hit.url }));

    // 4. recent news on the top three rivals → up to three So whats
    const news = (await Promise.all(rivals.slice(0, 3).map((r: any) => search(`"${r.name}" launches OR announces OR raises OR funding`, 3, "qdr:m", true)
      .then((n) => (n.length ? n : search(`"${r.name}" launches OR announces OR raises`, 3, "qdr:m")))
      .catch(() => [] as Hit[])
      // keep only results that really name this rival, and remember which rival it is
      .then((n) => n.filter((h) => `${h.title} ${h.description}`.toLowerCase().includes(r.name.toLowerCase().split(" ")[0])).map((h) => ({ ...h, rival: r.name })))))).flat();
    let sowhats: any[] = [];
    if (news.length) {
      const npool = news.map((h, i) => `[${i}] rival: ${h.rival}\n${h.url}\n${h.title}\n${h.description}`).join("\n\n");
      const out = await ask(
        "You are Nubble. For one startup, you retell rival news as what it means for that startup. Plain words, short sentences, no jargon. Use only the results given. If a result does not touch the startup, skip it. Skip 'best tools' lists, comparison pages and reviews: only real moves by a rival (launch, funding, price, hire, new claim). Never invent.",
        `Startup: ${site}. Sells: ${profile.sells}. Main claim: ${profile.mainClaim}.\n\nRecent results:\n${npool}\n\nReturn {"items": [{"result": number, "headline": string, "soWhat": string (2 sentences: what changed for ${site}), "label": "code red" | "weakened" | "worth knowing"}]} with at most 3 items. "code red" only if the rival now makes the same main claim or ships the same product.`,
      );
      sowhats = (Array.isArray(out.items) ? out.items : [])
        .map((x: any) => ({ ...x, hit: news[Number(x.result)] }))
        .filter((x: any) => x.hit && x.soWhat)
        .slice(0, 3)
        .map((x: any) => ({ headline: String(x.headline), soWhat: String(x.soWhat), label: String(x.label || "worth knowing"), url: x.hit.url, source: hostOf(x.hit.url) }));
    }

    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ site, profile: { sells: profile.sells, whoBuys: profile.whoBuys, market: profile.market, mainClaim: profile.mainClaim }, rivals, sowhats });
  } catch (e: any) {
    return res.status(502).json({ error: "The scan failed. Try again in a minute.", detail: String(e?.message ?? e) });
  }
}
