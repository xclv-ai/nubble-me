/* Pull the readable text out of an article page: headings, paragraphs and list items from <article> or <main>. */
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", mdash: "—", ndash: "–", hellip: "…" };
const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const text = (s: string) => decode(s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

export type Block = { t: "h" | "p" | "li"; x: string };
export function extract(html: string): { title: string; blocks: Block[] } {
  const title = text(html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i)?.[1] ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  let body = html.replace(/<(script|style|noscript|svg|nav|header|footer|form|aside|iframe)[\s\S]*?<\/\1>/gi, " ");
  const art = body.match(/<article[\s\S]*?<\/article>/gi);
  const main = body.match(/<main[\s\S]*?<\/main>/i);
  if (art) body = art.sort((a, b) => b.length - a.length)[0];
  else if (main) body = main[0];
  const blocks: Block[] = [];
  const seen = new Set<string>();
  let total = 0;
  for (const m of body.matchAll(/<(h[1-4]|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const tag = m[1].toLowerCase();
    const x = text(m[2]);
    if (!x || seen.has(x)) continue;
    if (tag === "p" && x.length < 40) continue;
    if (tag === "li" && x.length < 25) continue;
    seen.add(x);
    blocks.push({ t: tag.startsWith("h") ? "h" : tag === "li" ? "li" : "p", x });
    total += x.length;
    if (total > 14000) break;
  }
  return { title, blocks };
}
