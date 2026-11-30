/** So whats speak to the founder: "pokpok.ai's claim" becomes "your claim", "pokpok must" becomes "you must".
 *  Older So whats were written in the third person; this rewrites them on screen (new ones are written with "you"). */
const VERB: Record<string, string> = { is: "are", was: "were", has: "have", does: "do", "isn't": "aren't", "doesn't": "don't", "hasn't": "haven't", "wasn't": "weren't" };
export function youify(text: string, site: string) {
  const base = site.split(".")[0];
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const name = `(?:${esc(site)}|${esc(base)})`;
  let s = text.replace(new RegExp(`\\b${name}(?:'s|’s)`, "gi"), "your");
  s = s.replace(new RegExp(`\\b${name}\\b(\\s+)(\\w+'?\\w*)`, "gi"), (_m, sp: string, w: string) => {
    const lw = w.toLowerCase();
    if (VERB[lw]) return `you${sp}${VERB[lw]}`;
    // a present-tense verb after the name: "covers" -> "cover"; leave modal and other words as they are
    if (/^(?:should|must|will|can|could|would|may|might|already|still|now|now's|alone)$/.test(lw)) return `you${sp}${w}`;
    if (/^[a-z]+(?:ss)$/.test(lw)) return `you${sp}${w}`;
    if (/^[a-z]+ies$/.test(lw)) return `you${sp}${w.slice(0, -3)}y`;
    if (/^[a-z]+(?:ches|shes|xes|sses|zes)$/.test(lw)) return `you${sp}${w.slice(0, -2)}`;
    if (/^[a-z]{3,}s$/.test(lw)) return `you${sp}${w.slice(0, -1)}`;
    return `you${sp}${w}`;
  });
  s = s.replace(new RegExp(`\\b${name}\\b`, "gi"), "you");
  s = s.replace(/\b(you (?:already|still|now) )([a-z]{3,})s\b/g, "$1$2");
  s = s.replace(/\b(?:the )?([\w-]+ position) of you\b/g, "your $1");
  // in a sentence where you are the subject, a later "its" / "it reads" means you too
  s = s
    .split(/(?<=[.!?])\s+/)
    .map((x) => {
      const i = x.search(/\byou\b/i);
      if (i < 0) return x;
      const head = x.slice(0, i);
      const tail = x.slice(i).replace(/\bits\b/g, "your").replace(/\bit (reads|does|is|needs|has)\b/g, (_m, v: string) => `you ${v === "is" ? "are" : v === "has" ? "have" : v === "does" ? "do" : v.slice(0, -1)}`);
      return head + tail;
    })
    .join(" ");
  // capital letter at the start of a sentence
  return s.replace(/(^|[.!?]\s+)(you|your)\b/g, (_m, p: string, w: string) => p + w[0].toUpperCase() + w.slice(1));
}
