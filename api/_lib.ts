/* Shared server helpers for /api/scan, /api/daily and /api/moves.
 * Keys come from Vercel env: FIRECRAWL_API_KEY, ZAI_API_KEY (optional ZAI_MODEL),
 * SUPABASE_URL, SUPABASE_ANON_KEY (public key: the server reaches only the two nubble_* functions), CRON_SECRET. */

const FC = "https://api.firecrawl.dev/v2";
const ZAI = "https://api.z.ai/api/paas/v4/chat/completions";

export type Hit = { url: string; title: string; description: string; date?: string };

export async function fc(path: string, body: unknown) {
  const r = await fetch(`${FC}/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`firecrawl ${path} ${r.status}`);
  return r.json();
}

export async function search(query: string, limit: number, tbs?: string, news = false): Promise<Hit[]> {
  const j = await fc("search", { query, limit, ...(tbs ? { tbs } : {}), ...(news ? { sources: ["news"] } : {}) });
  const list = (news ? j?.data?.news : null) ?? j?.data?.web ?? j?.data ?? [];
  return (Array.isArray(list) ? list : [])
    .map((w: any) => ({ url: String(w.url ?? ""), title: String(w.title ?? ""), description: String(w.description ?? w.snippet ?? ""), date: w.date ? String(w.date) : undefined }))
    .filter((w: Hit) => w.url && !w.url.startsWith("https://www.google.com/goto"));
}

export async function ask(system: string, user: string): Promise<any> {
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

export const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** Call a Supabase function with the public key. nubble_read is open; nubble_job needs the cron secret.
 * No full-access database key is ever given to nubble.me (owner, 30 Nov: one paid database, shared with POKPOK). */
export async function rpc(fn: string, args: Record<string, unknown>) {
  return db(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });
}

async function db(path: string, init: RequestInit = {}) {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error("database not configured");
  const r = await fetch(`${base}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (!r.ok) throw new Error(`db ${r.status} ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
