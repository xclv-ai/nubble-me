/* POST /api/mcp: Nubble as a connector for Claude and ChatGPT (owner, 1 Dec 2026: "good now make it live mcp").
 * Plan: "Nubble for AI agents: one engine, three doors", door 1, step one.
 * Stateless MCP over HTTP (JSON answers, no sessions). One tool, nubble_rivals: give it a web address,
 * it answers with the rival news for that company in three depths (So what, Executive summary, Original =
 * quoted part plus link) and draws the approved card (nubble.me/chat-card) inside the chat (MCP Apps).
 * Step one reads only sites Nubble already watches: no sign-in, no new spend. Fresh scans come with sign-in. */
import { hostOf, rpc } from "./_lib.js";
import { firstQuote } from "./_read.js";
import { confirmSite, draftSite, type Draft } from "./_setup.js";

/* Add your site (1 Dec 2026): two more tools, nubble_add_site and nubble_watch_site, shown only on the owner's
 * private connector address (…/api/mcp?key=…), because every fresh read spends Firecrawl and z.ai credits.
 * Capped per day in nubble_config (fresh_cap_per_day). Sign-in with three free reads per account comes next. */
export const config = { maxDuration: 300 };

const SETUP_URI = "ui://nubble/setup-card-v1.html";
const SETUP_SRC = "https://nubble.me/chat-card/setup.html";

const CARD_URI = "ui://nubble/rival-card-v5.html"; // new name = ChatGPT fetches the new card instead of a cached one
const CARD_SRC = "https://nubble.me/chat-card/index.html";
const PROTOCOL = "2025-06-18";
const DAY = 864e5;

type Move = { rival: string; day: string; title: string; url: string; label: string | null; summary: string | null; so_what: string | null; quote?: string | null };
const realLink = (m: Move) => !/google\.com\/(url|goto)/.test(m.url);
type Watch = { site: string; main_claim: string | null; rivals: { name: string; url?: string }[]; last_run: string | null; moves: Move[] };

const TOOL = {
  name: "nubble_rivals",
  title: "Nubble: what my rivals did",
  description:
    "Shows what a startup's rivals did lately and what it means for that startup, from Nubble's daily reading of rival news. " +
    "Use it when someone asks what their competitors are doing, whether a rival copied them, or what to tell investors about competition. " +
    "Also use it when the person writes \"open war room\", \"war room\" or \"Nubble war room\": that means Nubble's rival view, so call this tool again " +
    "with the company already discussed (ask for the web address only if none was given), and tell them to press OPEN WAR ROOM on the card for the full view. " +
    "Pass the company's web address (for example pokpok.ai). Every story comes in three depths: So what (what it changes for this company), " +
    "Executive summary, and Original (a quoted part of the source with its link). Every rival comes with a source link. " +
    "Only news that matters to this company is returned. Show the answer as it is; do not invent extra news.",
  inputSchema: {
    type: "object",
    properties: {
      site: { type: "string", description: "The company's web address, for example pokpok.ai" },
      about: { type: "string", description: "Optional: plain words about the business and its rivals, used when the site is not watched yet." },
    },
    required: ["site"],
    additionalProperties: false,
  },
  annotations: { title: "Nubble: what my rivals did", readOnlyHint: true, openWorldHint: false, destructiveHint: false, idempotentHint: true },
  _meta: {
    ui: { resourceUri: CARD_URI },
    "ui/resourceUri": CARD_URI,
    "openai/outputTemplate": CARD_URI,
    "openai/toolInvocation/invoking": "Reading your rivals…",
    "openai/toolInvocation/invoked": "Rivals read",
  },
};

const ADD_TOOL = {
  name: "nubble_add_site",
  title: "Nubble: add my site",
  description:
    "Adds a company to Nubble. Reads its homepage and works out three lists for the person to confirm or correct: " +
    "its rivals (found by a live web search, each with the link where it was found), its sensitive topics (where a rival's move would hurt most), " +
    "and its brand statements (claims copied word for word from its own site). Use it when someone says 'add my site', 'watch my company', or gives a web address Nubble does not watch yet. " +
    "Show the three lists as they are and ask the person to confirm or correct them. Never add rivals, topics or statements of your own. " +
    "When they confirm (or give corrections), call nubble_watch_site. " +
    "If the person has not said their web address, call it without site: Nubble shows a field to type it in.",
  inputSchema: {
    type: "object",
    properties: {
      site: { type: "string", description: "The company's web address, for example notion.so. Leave out when the person has not given it." },
      about: { type: "string", description: "Optional: the person's own words about what the company sells and who its rivals are." },
    },
    additionalProperties: false,
  },
  annotations: { title: "Nubble: add my site", readOnlyHint: false, openWorldHint: true, destructiveHint: false, idempotentHint: false },
  _meta: {
    ui: { resourceUri: SETUP_URI },
    "ui/resourceUri": SETUP_URI,
    "openai/outputTemplate": SETUP_URI,
    "openai/toolInvocation/invoking": "Reading the site and searching for rivals…",
    "openai/toolInvocation/invoked": "Lists ready to confirm",
  },
};

const WATCH_TOOL = {
  name: "nubble_watch_site",
  title: "Nubble: start watching",
  description:
    "Confirms the lists from nubble_add_site, with the person's corrections, switches on Nubble's daily reading for that company, " +
    "reads this week's rival news once now, and shows the stories in three depths. Pass only what the person changed: " +
    "the full list of rivals to keep (names, plus any they added; added names get a source link from a live search or are dropped), " +
    "topics to keep or add, statements to keep or add. Leave a list out to keep it as Nubble found it.",
  inputSchema: {
    type: "object",
    properties: {
      site: { type: "string", description: "The company's web address, as given to nubble_add_site" },
      rivals: { type: "array", items: { type: "string" }, description: "Optional: the rival names to watch, after the person's corrections." },
      topics: { type: "array", items: { type: "string" }, description: "Optional: the sensitive topics to watch, after the person's corrections." },
      statements: { type: "array", items: { type: "string" }, description: "Optional: the brand statements to defend, after the person's corrections." },
      products: { type: "array", items: { type: "string" }, description: "Optional: the product names to protect, after the person's corrections." },
      edge: { type: "array", items: { type: "string" }, description: "Optional: what makes the company different, after the person's corrections." },
    },
    required: ["site"],
    additionalProperties: false,
  },
  annotations: { title: "Nubble: start watching", readOnlyHint: false, openWorldHint: true, destructiveHint: false, idempotentHint: false },
  _meta: TOOL._meta,
};

const cache: Record<string, { html: string; at: number }> = {};
async function cardHtml(src = CARD_SRC) {
  const c = cache[src];
  if (c && Date.now() - c.at < 10 * 60e3) return c.html;
  const r = await fetch(src);
  if (!r.ok) throw new Error(`card ${r.status}`);
  cache[src] = { html: await r.text(), at: Date.now() };
  return cache[src].html;
}

/** The owner's private connector address carries ?key=…; its sha256 is checked in the database, never stored in code. */
const ownerSeen = new Map<string, boolean>();
async function isOwner(key: string | undefined) {
  if (!key || !process.env.CRON_SECRET) return false;
  if (!ownerSeen.has(key)) ownerSeen.set(key, Boolean(await rpc("nubble_job", { p_secret: process.env.CRON_SECRET, p_action: "owner", p_rows: { key } }).catch(() => false)));
  return ownerSeen.get(key)!;
}

async function addSite(args: any) {
  if (!String(args?.site ?? "").trim()) return { text: "Nubble needs the company's web address. A field to type it in is shown in the card; or just say it in the chat.", card: { kind: "ask" } };
  const site = siteOf(args?.site);
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(site)) return { text: "Which company? Give me its web address, for example notion.so.", error: true };
  const key = process.env.CRON_SECRET!;
  const spend = await rpc("nubble_job", { p_secret: key, p_action: "spend" });
  if (spend.used > spend.cap) return { text: `Nubble already made ${spend.cap} fresh reads today, the daily limit. Try again tomorrow.`, error: true };
  const about = args?.about ? String(args.about).slice(0, 1500) : undefined;
  const d: Draft = await draftSite(site, about);
  await rpc("nubble_job", { p_secret: key, p_action: "draft", p_site: site, p_rows: d });
  const text = [
    `Nubble read ${site}${d.name && d.name !== site ? ` (${d.name})` : ""}. It sells: ${d.sells}`,
    ``,
    `Your products (what Nubble protects):`,
    ...(d.products.length ? d.products.map((x, i) => `${i + 1}. ${x.name}: ${x.what}`) : ["None named on the homepage."]),
    ``,
    `Your edge (what makes you different, as your site shows it):`,
    ...(d.edge.length ? d.edge.map((x, i) => `${i + 1}. ${x.text}`) : ["Nothing clear on the homepage. Tell me in one sentence."]),
    ``,
    `Rivals, found by a live web search (each with the page that names it):`,
    ...(d.rivals.length ? d.rivals.map((r, i) => `${i + 1}. ${r.name}. Found at: ${r.url}`) : ["None found. Name two or three rivals and Nubble will find their links."]),
    ``,
    `Sensitive topics (where a rival's move would hurt most, so Nubble watches them hardest):`,
    ...d.topics.map((t, i) => `${i + 1}. ${t.topic}: ${t.why}`),
    ``,
    `Brand statements (copied word for word from ${site}; a rival copying one is code red):`,
    ...(d.statements.length ? d.statements.map((s, i) => `${i + 1}. "${s.text}"`) : ["None could be quoted from the homepage. Give me the one sentence you lead with."]),
    ``,
    `Ask the person to confirm or correct these lists. Then call nubble_watch_site with site "${site}" and only what they changed.`,
  ].join("\n");
  return { text, card: { kind: "setup", ...d } };
}

async function watchSite(args: any) {
  const site = siteOf(args?.site);
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(site)) return { text: "Which company? Give me its web address.", error: true };
  const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : undefined);
  const r: any = await confirmSite(site, { rivals: list(args?.rivals), topics: list(args?.topics), statements: list(args?.statements), products: list(args?.products), edge: list(args?.edge) }, process.env.CRON_SECRET!);
  if (r.error) return { text: r.error, error: true };
  const head = [
    `Nubble now watches ${site} every morning: ${r.rivals.map((x: any) => x.name).join(", ")}.`,
    `Protecting: ${r.products.map((x: any) => x.name).join(", ") || "your company"}. Topics: ${r.topics.map((t: any) => t.topic).join(", ") || "none"}.`,
    ...(r.dropped.length ? [`Dropped, because no page found names them: ${r.dropped.join(", ")}.`] : []),
    ``,
  ].join("\n");
  const out: any = await rivalsFor({ site });
  return { ...out, text: head + out.text };
}

const CARD_META = {
  ui: {
    csp: { resourceDomains: ["https://fonts.googleapis.com", "https://fonts.gstatic.com"], connectDomains: [] as string[] },
    prefersBorder: false,
  },
  "openai/widgetDescription": "Nubble's rival radar for one company: rivals as targets (closer and bigger = more danger) and the top story in three depths.",
  "openai/widgetCSP": { connect_domains: [] as string[], resource_domains: ["https://fonts.googleapis.com", "https://fonts.gstatic.com"] },
  "openai/widgetPrefersBorder": false,
};

const SETUP_META = {
  ...CARD_META,
  "openai/widgetDescription": "Nubble's three lists for one company, to confirm or correct: rivals with source links, sensitive topics, brand statements.",
};

const siteOf = (raw: string) => {
  const s = String(raw ?? "").trim().toLowerCase();
  return (hostOf(/^https?:\/\//.test(s) ? s : `https://${s}`) || s).replace(/^www\./, "");
};
const ago = (day: string, now: number) => (now - Date.parse(day)) / DAY;
const fmt = (day: string) => new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const WEIGHT: Record<string, number> = { "code-red": 80, weakened: 55, "worth-knowing": 20 };
const NAME: Record<string, string> = { "code-red": "CODE RED", weakened: "WEAKENED A CLAIM", "worth-knowing": "Worth knowing" };

/** Danger per rival: its worst move in 90 days (code red 80, or 55 once older than a month; weakened 55; worth knowing 20) plus 4 per move this month. */
function radar(w: Watch, now: number) {
  return w.rivals.map((r) => {
    const mine = w.moves.filter((m) => m.rival === r.name);
    // a code red older than a month still counts, but as a weakened claim: the pressure must match the threat today
    const worst = Math.max(10, ...mine.filter((m) => ago(m.day, now) <= 90).map((m) => Math.min(WEIGHT[m.label ?? ""] ?? 10, ago(m.day, now) <= 30 ? 100 : 55)));
    const month = mine.filter((m) => ago(m.day, now) <= 30).length;
    const url = r.url || mine.find(realLink)?.url || `https://nubble.me/dashboard/${w.site}`;
    return { name: r.name, short: r.name.split(/[ .]/)[0].toUpperCase(), score: Math.min(100, worst + 4 * month), url };
  });
}

/** The story to lead with: the newest code red or weakened claim of the last 14 days, else the newest explained move. */
function lead(w: Watch, now: number) {
  const done = w.moves.filter((m) => m.so_what && m.summary && realLink(m));
  const hot = done.filter((m) => (m.label === "code-red" || m.label === "weakened") && ago(m.day, now) <= 14);
  hot.sort((a, b) => (WEIGHT[b.label!] - WEIGHT[a.label!]) || b.day.localeCompare(a.day));
  return hot[0] ?? done[0] ?? w.moves[0];
}

async function rivalsFor(args: any) {
  const site = siteOf(args?.site);
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(site)) return { text: "Which company? Give me its web address, for example pokpok.ai.", error: true };
  const w: Watch | null = await rpc("nubble_read", { p_site: site });
  if (w && (w as any).active && !w.moves?.length) {
    return {
      text:
        `Quiet week for ${site}: none of its rivals (${w.rivals.map((r) => r.name).join(", ")}) did anything this week that Nubble could find. ` +
        `Nubble reads again every morning at 7:00 Warsaw time. Dashboard: https://nubble.me/dashboard/${site}`,
    };
  }
  if (!w || !w.moves?.length) {
    return {
      text:
        `Nubble does not watch ${site} yet, so there is no rival news to show. ` +
        `Fresh reads of any company (three free, then 9.99 dollars a month) are coming with sign-in. ` +
        `Until then: try it on pokpok.ai to see what a read looks like, or start at https://nubble.me`,
    };
  }
  const now = Date.now();
  const s = lead(w, now);
  let quote = s.quote ?? null;
  if (!quote && process.env.FIRECRAWL_API_KEY) {
    // the daily read saves quotes from now on; older stories get theirs once, on first show, and keep it
    quote = await firstQuote(s.url, `${s.title} ${s.summary ?? ""}`).catch(() => null);
    const key = process.env.CRON_SECRET;
    if (quote && key) await rpc("nubble_job", { p_secret: key, p_action: "quote", p_site: site, p_rows: [{ url: s.url, quote }] }).catch(() => 0);
  }
  const rivals = radar(w, now);
  const pressure = Math.max(0, ...rivals.map((r) => r.score));
  const hits = w.moves.filter((m) => (m.label === "code-red" || m.label === "weakened") && ago(m.day, now) <= 30).length;
  const by = `${hostOf(s.url) || "source"}, ${fmt(s.day)}`;
  const card = {
    site: w.site,
    moves: w.moves.length,
    pressure,
    hits,
    rivals,
    story: {
      rival: s.rival,
      day: s.day,
      label: s.label ?? "worth-knowing",
      title: s.title,
      original: { quote: quote ?? "The source could not be quoted. Open the link to read it.", by, url: s.url },
      summary: s.summary ?? "",
      so_what: s.so_what ?? "No change needed.",
    },
  };
  const week = w.moves.filter((m) => ago(m.day, now) <= 7 && m !== s && realLink(m)).slice(0, 5);
  const text = [
    `Nubble read ${w.moves.length} rival moves for ${w.site}. Pressure ${pressure} of 100.`,
    ``,
    `Top story: ${s.title} (${s.rival}, ${fmt(s.day)})${s.label ? ` — ${NAME[s.label] ?? s.label}` : ""}`,
    `So what: ${card.story.so_what}`,
    `Executive summary: ${card.story.summary}`,
    `Original: "${card.story.original.quote}" — ${by}. Full post: ${s.url}`,
    ``,
    `Rivals (closer = more danger):`,
    ...rivals.map((r) => `- ${r.name}: ${r.score}. Source: ${r.url}`),
    ...(week.length ? [``, `Also this week:`, ...week.map((m) => `- ${m.title} (${fmt(m.day)}): ${m.so_what ?? "No change needed."} ${m.url}`)] : []),
    ``,
    `The card above has the full view: press OPEN WAR ROOM on it, or FIRE BACK to answer this move.`,
  ].join("\n");
  return { text, card };
}

async function handle(msg: any, owner: boolean): Promise<any> {
  const { id, method, params } = msg ?? {};
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (id === undefined || id === null) return null; // a notification: nothing to answer
  switch (method) {
    case "initialize":
      return ok({
        protocolVersion: params?.protocolVersion ?? PROTOCOL,
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
        serverInfo: { name: "nubble", title: "Nubble", version: "0.1.0", websiteUrl: "https://nubble.me" },
        instructions:
          "Nubble reads a startup's rivals every day and says what each move means for that startup. " +
          "Call nubble_rivals with the company's web address. Answer in plain words. Lead with So what. Never invent news. " +
          "\"Open war room\" or \"war room\" always means Nubble's rival view: call nubble_rivals again for the same company, never another project or workspace." +
          (owner ? " To add a company Nubble does not watch yet, call nubble_add_site, let the person confirm or correct the three lists, then call nubble_watch_site." : ""),
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: owner ? [TOOL, ADD_TOOL, WATCH_TOOL] : [TOOL] });
    case "resources/list":
      return ok({
        resources: [
          { uri: CARD_URI, name: "nubble-rival-card", title: "Nubble rival card", mimeType: "text/html;profile=mcp-app", _meta: CARD_META },
          ...(owner ? [{ uri: SETUP_URI, name: "nubble-setup-card", title: "Nubble: confirm your lists", mimeType: "text/html;profile=mcp-app", _meta: SETUP_META }] : []),
        ],
      });
    case "resources/templates/list":
      return ok({ resourceTemplates: [] });
    case "prompts/list":
      return ok({ prompts: [] });
    case "resources/read":
      if (params?.uri === SETUP_URI) return ok({ contents: [{ uri: SETUP_URI, mimeType: "text/html;profile=mcp-app", text: await cardHtml(SETUP_SRC), _meta: SETUP_META }] });
      if (params?.uri !== CARD_URI) return fail(-32602, "Unknown resource");
      return ok({ contents: [{ uri: CARD_URI, mimeType: "text/html;profile=mcp-app", text: await cardHtml(), _meta: CARD_META }] });
    case "tools/call": {
      const run = params?.name === TOOL.name ? rivalsFor : owner && params?.name === ADD_TOOL.name ? addSite : owner && params?.name === WATCH_TOOL.name ? watchSite : null;
      if (!run) return fail(-32602, "Unknown tool");
      try {
        const r: any = await run(params?.arguments ?? {});
        return ok({
          content: [{ type: "text", text: r.text }],
          ...(r.card ? { structuredContent: r.card } : {}),
          ...(r.error ? { isError: true } : {}),
        });
      } catch (e: any) {
        return ok({ content: [{ type: "text", text: `Nubble could not finish this right now (${String(e?.message ?? e)}). Try again in a minute.` }], isError: true });
      }
    }
    default:
      return fail(-32601, `Method not found: ${method}`);
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type, mcp-protocol-version, mcp-session-id, authorization");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    // stateless server: no event stream to open
    return res.status(405).setHeader("Allow", "POST").json({ error: "Nubble connector: add https://nubble.me/api/mcp to Claude or ChatGPT as a custom connector." });
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); }
  }
  const batch = Array.isArray(body);
  const owner = await isOwner(typeof req.query?.key === "string" ? req.query.key : undefined);
  const answers = (await Promise.all((batch ? body : [body]).map((m: any) => handle(m, owner)))).filter(Boolean);
  if (!answers.length) return res.status(202).end();
  return res.status(200).json(batch ? answers : answers[0]);
}
