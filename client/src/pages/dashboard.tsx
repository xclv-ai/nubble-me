/* /dashboard/:site — the founder's live war room.
 * Owner, 30 Nov 2026: "for pokpok.ai i should be able to open dashboard and see results"; "where are news? where is
 * button to refresh? where is so what version of news? why you deleted the most valuable sections?"; "why you
 * dedicated so small space for news"; "where are switches and pressure gauge?"; "who is more dangerous should be
 * presented closer to us"; "you took my ready page and provided me zero extra ideas".
 * Everything from /founders-v24 stays (radar, Luce switches, brief, gauge, heat map, investor answers, sendables).
 * New in this version, each tied to Nubble's value:
 *   A. Threat level bar (CODE RED / ELEVATED / CALM) with a siren when a rival copied your claim.
 *   B. News is the main screen: big So what cards; three Luce levers set every card's depth; each card swipes.
 *   C. News and radar are linked: lock a card on the radar; tap a target and the news shows only that rival.
 *   D. Time scrubber: drag or play the weeks; threat, news, radar, gauge and heat map replay that week.
 *   E. Every So what ends in an action that drops a dated line into the Send it tray. */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { RunItem } from "./founders-data";
import { HeatFxCtx, Heatmap, RadarDangerCtx, WarSplit } from "./founders-fx";
import { buildMoves, FX_RIVALS, LuceBoldCtx, LuceCtx, MovesCtx, type FxRival, type Week } from "./founders-fx-data";
import { LUCE_CSS, LUCE_CSS_2 } from "./founders-luce";
import { LeverToggle, LucePhysCtx, RivalsCtx, useRivalsState } from "./founders-luce-ctl";
import { LUCE_3D_CSS, Luce3DCtx } from "./founders-luce-3d";
import { Luce3DLayerV17 } from "./founders-luce-3d-v17";
import { IntelFolder, Sendables } from "./founders-v5-parts";
import { InvestorAnswers, LINE, MUTE, RED } from "./founders-v3";
import Cockpit from "./cockpit";
import { LiveBrief, LiveInvestor } from "./cockpit-live";

const PressureGauge = lazy(() => import("./founders-gauge").then((m) => ({ default: () => <m.PressureV2Ctx.Provider value><m.PressureGauge /></m.PressureV2Ctx.Provider> })));

type Label = RunItem["kept"];
type Move = { rival: string; day: string; title: string; url: string; label: Label | null; summary: string | null; so_what: string | null };
type Data = { site: string; main_claim: string | null; rivals: { name: string }[]; last_run: string | null; moves: Move[] };

const ORANGE = "#FF8B3E";
const GOLD = "#E9D27A";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
};
const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10);
/** Market links arrive as Google redirects; show and open the real page. */
const real = (u: string) => {
  try {
    const x = new URL(u);
    return (x.hostname.endsWith("google.com") && (x.searchParams.get("url") || x.searchParams.get("q"))) || u;
  } catch {
    return u;
  }
};
const host = (u: string) => {
  try {
    return new URL(real(u)).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
const DAY = 864e5;

/** Weekly columns from 15 Sep 2026 (the first saved week) to today. */
function weeksToNow(now: Date): Week[] {
  const out: Week[] = [];
  for (let t = Date.UTC(2026, 8, 15); t <= now.getTime(); t += 7 * DAY) out.push({ label: short(isoOf(t)), start: new Date(t) });
  return out;
}

function toItem(m: Move): RunItem {
  const first = m.rival.split(/[ .]/)[0];
  return { date: short(m.day), iso: m.day, title: m.title.startsWith(first) ? m.title : `${first}: ${m.title}`, url: real(m.url), kept: m.label ?? undefined, soWhat: m.so_what ?? undefined };
}

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" }) : "not yet");

const DEPTHS = ["Original", "Executive summary", "So what"] as const;
const LABEL: Record<string, { t: string; c: string }> = {
  "code-red": { t: "CODE RED", c: RED },
  weakened: { t: "WEAKENED A CLAIM", c: ORANGE },
  "worth-knowing": { t: "worth knowing", c: GOLD },
};

/* A. The threat level: a code red in the last 7 days, a weakened claim in the last 14, or calm. */
function threatOf(moves: Move[], end: number) {
  const since = (d: number) => moves.filter((m) => m.day >= isoOf(end - d * DAY));
  const red = since(7).filter((m) => m.label === "code-red");
  const weak = since(14).filter((m) => m.label === "weakened");
  const lastRed = moves.find((m) => m.label === "code-red");
  if (red.length) return { t: "CODE RED", c: RED, why: `${red[0].rival} copied your main claim on ${short(red[0].day)}. Answer today.`, lastRed };
  if (weak.length) return { t: "ELEVATED", c: ORANGE, why: `${weak[0].rival} weakened one of your claims on ${short(weak[0].day)}.`, lastRed };
  return { t: "CALM", c: "#7CFF9B", why: lastRed ? `Nobody copied your claim this week. Last code red: ${lastRed.rival}, ${short(lastRed.day)}.` : "Nobody copied your claim yet.", lastRed };
}

function ThreatBar({ moves, end, week, scrubbed }: { moves: Move[]; end: number; week: number; scrubbed: boolean }) {
  const reduce = useReducedMotion();
  const th = threatOf(moves, end);
  const red = th.t === "CODE RED";
  return (
    <div data-l="bezel" className="relative overflow-hidden p-0">
      {red && !reduce && <div className="nb-siren pointer-events-none absolute inset-0" aria-hidden />}
      <div className="relative grid grid-cols-1 items-center gap-6 p-6 md:grid-cols-[auto_1fr_auto] md:p-8">
        <div className="flex items-center gap-4">
          <span className="relative flex h-5 w-5">
            {!reduce && <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ background: th.c }} />}
            <span className="relative inline-flex h-5 w-5 rounded-full" style={{ background: th.c, boxShadow: `0 0 18px ${th.c}` }} />
          </span>
          <div>
            <div className="font-mono text-[12px] uppercase tracking-[0.18em]" style={{ color: MUTE }}>
              Threat level {scrubbed ? "· replay" : "· now"}
            </div>
            <div className="font-mono text-[44px] font-bold leading-none tracking-[-0.02em] md:text-[64px]" style={{ color: th.c, textShadow: `0 0 24px ${th.c}55` }}>
              {th.t}
            </div>
          </div>
        </div>
        <p className="text-[18px] leading-[1.4] text-white md:text-[22px]">{th.why}</p>
        <div className="font-mono text-[13px] leading-[1.6] md:text-right" style={{ color: "#C9CFD2" }}>
          <div>
            <b className="text-[28px] text-white">{week}</b> moves this week
          </div>
          <div>{moves.length} on record</div>
        </div>
      </div>
    </div>
  );
}

/* D. The time scrubber: drag or play the weeks; everything on the page replays that week. */
function Scrubber({ weeks, at, setAt, counts }: { weeks: Week[]; at: number; setAt: (n: number) => void; counts: { n: number; red: boolean; weak: boolean }[] }) {
  const [play, setPlay] = useState(false);
  const atRef = useRef(at);
  atRef.current = at;
  useEffect(() => {
    if (!play) return;
    if (atRef.current >= weeks.length - 1) setAt(0);
    const id = window.setInterval(() => {
      const n = atRef.current + 1;
      if (n >= weeks.length) {
        setPlay(false);
        return;
      }
      setAt(n);
    }, 850);
    return () => window.clearInterval(id);
  }, [play, weeks.length, setAt]);
  const max = Math.max(1, ...counts.map((c) => c.n));
  return (
    <div data-l="bezel" className="p-5 md:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setPlay((p) => !p)}
          className="rounded-full px-4 py-2 font-mono text-[13px] font-semibold"
          style={{ background: play ? RED : "#E8EAEA", color: play ? "#fff" : "#050607" }}
        >
          {play ? "■ Stop" : "▶ Replay the weeks"}
        </button>
        <span className="font-mono text-[13px] text-white">Week of {weeks[at].label}</span>
        <span className="font-mono text-[12px]" style={{ color: MUTE }}>
          Drag the timeline: threat, news, radar, gauge and heat map show that week.
        </span>
        {at !== weeks.length - 1 && (
          <button type="button" onClick={() => setAt(weeks.length - 1)} className="ml-auto font-mono text-[12px] underline" style={{ color: "#9FD8FF" }}>
            back to now
          </button>
        )}
      </div>
      <div className="relative">
        <div className="flex h-[56px] items-end gap-[3px]" aria-hidden>
          {counts.map((c, i) => (
            <div key={i} className="flex flex-1 flex-col items-center justify-end">
              <div
                className="w-full rounded-t-[3px] transition-all"
                style={{
                  height: `${Math.max(4, (c.n / max) * 50)}px`,
                  background: c.red ? RED : c.weak ? ORANGE : c.n ? "#C98A1C" : "#1A1F22",
                  opacity: i <= at ? 1 : 0.25,
                  boxShadow: c.red && i <= at ? `0 0 12px ${RED}` : undefined,
                }}
              />
            </div>
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={weeks.length - 1}
          value={at}
          onChange={(e) => {
            setPlay(false);
            setAt(Number(e.target.value));
          }}
          aria-label="Week"
          className="nb-scrub mt-2 w-full"
        />
        <div className="mt-1 flex justify-between font-mono text-[11px]" style={{ color: MUTE }}>
          {weeks.map((w, i) => (
            <span key={i} style={{ color: i === at ? "#fff" : undefined }}>
              {i % 2 === 0 || i === weeks.length - 1 ? w.label : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* B, C, E. One news card: opens on So what, swipes through the three depths, locks the radar, feeds the tray. */
function NewsCard({ m, depth, onDepth, fresh, onLock, onTray, inTray }: { m: Move; depth: number; onDepth: (d: number) => void; fresh: boolean; onLock?: () => void; onTray: (kind: "update" | "slide") => void; inTray: (kind: "update" | "slide") => boolean }) {
  const l = m.label ? LABEL[m.label] : null;
  const red = m.label === "code-red";
  return (
    <article
      className="flex min-w-0 flex-col gap-5 rounded-[22px] border bg-[#0A0D0E] p-8 md:p-10"
      style={{ borderColor: red ? RED : m.label === "weakened" ? `${ORANGE}88` : LINE, boxShadow: red ? `0 0 0 1px ${RED}55, 0 0 36px ${RED}30` : "inset 0 1px 0 rgba(255,255,255,.04)" }}
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px]">
        {fresh && <span className="rounded px-1.5 py-0.5 font-semibold" style={{ background: "#E8EAEA", color: "#050607" }}>NEW</span>}
        <span style={{ color: MUTE }}>{short(m.day)}</span>
        <span className="text-white">{m.rival}</span>
        {l && (
          <span className="rounded px-1.5 py-0.5" style={{ color: l.c, border: `1px solid ${l.c}` }}>
            {l.t}
          </span>
        )}
        {onLock && (
          <button type="button" onClick={onLock} className="ml-auto rounded-full px-2.5 py-1 text-[11px]" style={{ color: "#9CFFB3", border: "1px solid #1E5A2E" }} title="Lock this rival on the radar">
            ⌖ lock on radar
          </button>
        )}
      </header>
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.25}
        onDragEnd={(_, i) => {
          if (i.offset.x < -50) onDepth(Math.min(2, depth + 1));
          if (i.offset.x > 50) onDepth(Math.max(0, depth - 1));
        }}
        className="min-h-[120px] cursor-grab touch-pan-y select-none active:cursor-grabbing"
      >
        <motion.div key={depth} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}>
          {depth === 2 && (
            <>
              <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: GOLD }}>So what for you</div>
              <p className="text-[24px] font-semibold leading-[1.3] tracking-[-0.02em] text-white md:text-[30px]">{m.so_what ?? "Nubble is writing this one. Press Read now."}</p>
              <p className="mt-3 text-[14px]" style={{ color: MUTE }}>{m.title}</p>
            </>
          )}
          {depth === 1 && (
            <>
              <h3 className="text-[19px] font-semibold leading-[1.25] text-white">{m.title}</h3>
              <p className="mt-2 text-[16px] leading-[1.55] text-[#C9CFD2]">{m.summary ?? "Nubble is writing this one. Press Read now."}</p>
            </>
          )}
          {depth === 0 && (
            <>
              <h3 className="text-[22px] font-semibold leading-[1.2] text-white">{m.title}</h3>
              <a href={real(m.url)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block font-mono text-[14px] underline" style={{ color: "#9FD8FF" }}>
                Read the original on {host(m.url)} ↗
              </a>
            </>
          )}
        </motion.div>
      </motion.div>
      <div className="flex flex-wrap items-center gap-1.5 border-t pt-3" style={{ borderColor: LINE }}>
        {DEPTHS.map((d, i) => (
          <button
            key={d}
            type="button"
            aria-pressed={depth === i}
            onClick={() => onDepth(i)}
            className="rounded-full px-2.5 py-1 font-mono text-[11px]"
            style={depth === i ? { background: "#E8EAEA", color: "#050607" } : { color: MUTE, border: `1px solid ${LINE}` }}
          >
            {d}
          </button>
        ))}
        <span className="mx-1 font-mono text-[11px]" style={{ color: MUTE }}>⇆</span>
        <span className="ml-auto flex gap-1.5">
          {(["update", "slide"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onTray(k)}
              disabled={inTray(k)}
              className="rounded-full px-2.5 py-1 font-mono text-[11px]"
              style={inTray(k) ? { color: "#7CFF9B", border: "1px solid #1E5A2E" } : { color: GOLD, border: `1px solid ${GOLD}66` }}
            >
              {inTray(k) ? "✓ in tray" : k === "update" ? "+ investor update" : "+ deck: why now"}
            </button>
          ))}
        </span>
      </div>
    </article>
  );
}

function Section({ id, title, sub, children }: { id?: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-32 scroll-mt-20">
      <h2 className="text-[34px] font-semibold tracking-[-0.035em] text-white md:text-[52px]">{title}</h2>
      {sub ? <p className="mb-12 mt-3 max-w-[720px] text-[17px] leading-[1.5]" style={{ color: MUTE }}>{sub}</p> : <div className="mb-12" />}
      {children}
    </section>
  );
}

type TrayLine = { key: string; kind: "update" | "slide"; text: string };

export default function Dashboard({ site, cockpit = false }: { site: string; cockpit?: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [global, setGlobal] = useState(2);
  const [depths, setDepths] = useState<Record<string, number>>({});
  const [focus, setFocus] = useState<FxRival | "Market" | null>(null);
  const [lock, setLock] = useState<FxRival>("Peec AI");
  const [at, setAt] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const [tray, setTray] = useState<TrayLine[]>([]);
  const [copied, setCopied] = useState(false);
  const rivals = useRivalsState();
  const radarRef = useRef<HTMLDivElement>(null);
  const newsRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    (fresh = false) =>
      fetch(`/api/moves?site=${encodeURIComponent(site)}${fresh ? `&t=${Date.now()}` : ""}`)
        .then(async (r) => {
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || "Could not read the dashboard.");
          setData(j);
        })
        .catch((e) => setErr(String(e.message || e))),
    [site],
  );
  useEffect(() => {
    load();
  }, [load]);

  const readNow = async () => {
    setBusy(true);
    setNote("Reading your rivals and the market now. About a minute.");
    try {
      const r = await fetch(`/api/refresh?site=${encodeURIComponent(site)}`, { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not read now.");
      setNote(`${j.added} new ${j.added === 1 ? "move" : "moves"} found${j.read ? "" : " (the news was read less than 15 minutes ago)"}, ${j.explained} explained.`);
      await load(true);
    } catch (e: any) {
      setNote(String(e.message || e));
    } finally {
      setBusy(false);
    }
  };

  const weeks = useMemo(() => weeksToNow(new Date()), []);
  const wi = at ?? weeks.length - 1;
  const scrubbed = wi !== weeks.length - 1;
  // the end of the chosen week (today for the current week)
  const end = scrubbed ? weeks[wi].start.getTime() + 7 * DAY - 1 : Date.now();
  const sorted = useMemo(() => (data ? [...data.moves].sort((a, b) => (a.day < b.day ? 1 : -1)) : []), [data]);
  const upto = useMemo(() => sorted.filter((m) => m.day <= isoOf(end)), [sorted, end]);
  const weekStart = isoOf(end - 7 * DAY);
  const thisWeek = upto.filter((m) => m.day > weekStart);
  const counts = useMemo(
    () =>
      weeks.map((w) => {
        const a = isoOf(w.start.getTime());
        const b = isoOf(w.start.getTime() + 7 * DAY);
        const ms = sorted.filter((m) => m.day >= a && m.day < b);
        return { n: ms.length, red: ms.some((m) => m.label === "code-red"), weak: ms.some((m) => m.label === "weakened") };
      }),
    [sorted, weeks],
  );
  const moves = useMemo(() => {
    const run = upto.filter((m) => m.rival !== "Market").map(toItem).reverse();
    return buildMoves(run, { weeks: weeks.slice(0, wi + 1), period: `15 Sep to ${short(isoOf(end))}` });
  }, [upto, weeks, wi, end]);

  const shown = upto.filter((m) => !rivals.off.has(m.rival) && (!focus || m.rival === focus));
  const list = all ? shown : shown.slice(0, 5);

  const addTray = (m: Move, kind: "update" | "slide") =>
    setTray((t) =>
      t.some((x) => x.key === m.url + kind)
        ? t
        : [
            ...t,
            {
              key: m.url + kind,
              kind,
              text:
                kind === "update"
                  ? `${short(m.day)}: ${m.rival}: ${m.title}. What it means for us: ${m.so_what ?? ""} (source: ${real(m.url)})`
                  : `Why now, ${short(m.day)}: ${m.title} (${host(m.url)})`,
            },
          ],
    );
  const copyTray = () => {
    const ups = tray.filter((x) => x.kind === "update").map((x) => `- ${x.text}`);
    const sl = tray.filter((x) => x.kind === "slide").map((x) => `- ${x.text}`);
    const txt = [ups.length ? `Investor update, market moves:\n${ups.join("\n")}` : "", sl.length ? `Deck slide, why now:\n${sl.join("\n")}` : ""].filter(Boolean).join("\n\n");
    navigator.clipboard?.writeText(txt).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };
  const lockOn = (r: string) => {
    if (!(FX_RIVALS as readonly string[]).includes(r)) return;
    setLock(r as FxRival);
    radarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const fromRadar = (r: FxRival) => {
    setLock(r);
    setFocus(r);
    setAll(false);
  };

  return (
    <div
      className="founders nb-luce fixed inset-0 overflow-y-auto overflow-x-hidden bg-[#050607] text-[#E8EAEA] antialiased"
      style={{ fontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif", colorScheme: "dark" }}
    >
      <style>
        {LUCE_CSS +
          LUCE_CSS_2 +
          LUCE_3D_CSS +
          ".founders .font-mono{font-family:'Geist Mono',ui-monospace,SFMono-Regular,Menlo,monospace}" +
          "@keyframes nb-siren{0%,100%{opacity:.05}50%{opacity:.32}}.nb-siren{background:radial-gradient(ellipse at 10% 50%,#FF3B3B 0%,transparent 60%);animation:nb-siren 1.4s ease-in-out infinite}" +
          ".nb-scrub{-webkit-appearance:none;appearance:none;height:6px;border-radius:3px;background:linear-gradient(180deg,#050505,#1A1C1F);box-shadow:inset 0 1px 3px #000,0 0 0 1px #2A2C30}" +
          ".nb-scrub::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:30px;border-radius:7px;background:linear-gradient(180deg,#F2F3F3,#9EA4A8);box-shadow:0 2px 6px #000,inset 0 1px 0 #fff;cursor:grab}" +
          ".nb-scrub::-moz-range-thumb{width:22px;height:30px;border-radius:7px;background:linear-gradient(180deg,#F2F3F3,#9EA4A8);border:0;cursor:grab}"}
      </style>
      <header className={`${cockpit ? "hidden" : "sticky"} top-0 z-20 border-b bg-[#050607]/95 backdrop-blur`} style={{ borderColor: LINE }}>
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-5 md:px-10">
          <a href="/" className="text-[18px] font-semibold tracking-[-0.03em] text-white">nubble</a>
          <span className="font-mono text-[12px]" style={{ color: MUTE }}>
            war room · {site} · last read {data ? when(data.last_run) : "…"} Warsaw · next 07:00
          </span>
          <a href="#send" className="ml-auto rounded-full px-3 py-1.5 font-mono text-[12px]" style={{ color: tray.length ? GOLD : MUTE, border: `1px solid ${tray.length ? GOLD : LINE}` }}>
            Send it tray · {tray.length}
          </a>
          <button
            type="button"
            onClick={readNow}
            disabled={busy}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-mono text-[13px] font-semibold"
            style={{ background: busy ? "#2A2F33" : "#E8EAEA", color: busy ? "#E8EAEA" : "#050607" }}
          >
            <span className={`inline-block h-2 w-2 rounded-full ${busy ? "animate-ping" : ""}`} style={{ background: RED }} />
            {busy ? "Reading…" : "Read now"}
          </button>
        </div>
      </header>
      <main className={cockpit ? "mx-auto max-w-[1600px] px-4 pb-40 pt-4 md:px-6" : "mx-auto max-w-[1600px] px-5 pb-40 pt-10 md:px-16 md:pt-16"}>
        {err && <p className="text-[15px]" style={{ color: RED }}>{err}</p>}
        {!err && !data && <p className="font-mono text-[13px]" style={{ color: MUTE }}>Reading the war room…</p>}
        {data && (
          <Luce3DCtx.Provider value={Luce3DLayerV17}>
            <LucePhysCtx.Provider value>
              <RivalsCtx.Provider value={rivals}>
                <LuceCtx.Provider value>
                  <LuceBoldCtx.Provider value>
                    <MovesCtx.Provider value={moves}>
                        {cockpit ? (
                          <>
                            <Cockpit
                              site={site}
                              claim={data.main_claim}
                              lastRead={data.last_run ? new Date(data.last_run).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" }) : "--:--"}
                              moves={upto}
                              busy={busy}
                              note={note}
                              readNow={readNow}
                              depth={global}
                              setDepth={setGlobal}
                              lock={lock}
                              setLock={(r) => setLock(r as FxRival)}
                              addTray={addTray}
                              inTray={(m, k) => tray.some((x) => x.key === m.url + k)}
                              trayCount={tray.length}
                              threat={threatOf(upto, end)}
                              weekCount={thisWeek.length}
                              gaugeKey={wi}
                            />
                            <div className="mx-auto mt-10 max-w-[1520px]">
                              <Scrubber weeks={weeks} at={wi} setAt={setAt} counts={counts} />
                            </div>
                          </>
                        ) : (
                        <>
                        <div className="flex flex-col gap-6">
                          {note && <p className="font-mono text-[13px] text-white">{note}</p>}
                          <ThreatBar moves={upto} end={end} week={thisWeek.length} scrubbed={scrubbed} />
                          <Scrubber weeks={weeks} at={wi} setAt={setAt} counts={counts} />
                        </div>

                        <div ref={newsRef} className="scroll-mt-20">
                          <Section title={scrubbed ? `News up to the week of ${weeks[wi].label}` : "News for you"} sub={data.main_claim ? `Each move read against your main claim: “${data.main_claim}”` : undefined}>
                            <Luce3DLayerV17>
                            <div data-l="bezel" className="mx-auto mb-14 flex max-w-[960px] flex-wrap items-end gap-8 p-6 md:p-8">
                              <div className="flex items-end gap-3" role="radiogroup" aria-label="Depth of every card">
                                {DEPTHS.map((d, i) => (
                                  <LeverToggle
                                    key={d}
                                    on={global === i}
                                    label={d === "Executive summary" ? "Summary" : d}
                                    color={i === 2 ? GOLD : "#FFFFFF"}
                                    onChange={() => {
                                      setGlobal(i);
                                      setDepths({});
                                    }}
                                  />
                                ))}
                              </div>
                              <p className="max-w-[360px] text-[14px] leading-[1.5]" style={{ color: "#C9CFD2" }}>
                                One lever sets every card. Swipe any card to change only that one.
                              </p>
                              <div className="flex w-full flex-wrap items-center gap-2 border-t pt-5 font-mono text-[12px]" style={{ borderColor: LINE }}>
                                <span style={{ color: MUTE }}>Show:</span>
                                {[null, ...FX_RIVALS, "Market" as const].map((r) => (
                                  <button
                                    key={r ?? "all"}
                                    type="button"
                                    onClick={() => {
                                      setFocus(r);
                                      if (r && r !== "Market") setLock(r);
                                    }}
                                    className="rounded-full px-2.5 py-1"
                                    style={focus === r ? { background: "#E8EAEA", color: "#050607" } : { color: "#C9CFD2", border: `1px solid ${LINE}` }}
                                  >
                                    {r ?? "All"}
                                  </button>
                                ))}
                              </div>
                            </div>
                            </Luce3DLayerV17>
                            {list.length === 0 && <p className="text-[16px]" style={{ color: MUTE }}>Nothing from {focus ?? "your rivals"} up to this week.</p>}
                            <div className="mx-auto flex max-w-[960px] flex-col gap-8">
                              {list.map((m) => (
                                <NewsCard
                                  key={m.url + m.day}
                                  m={m}
                                  fresh={m.day > weekStart}
                                  depth={depths[m.url] ?? global}
                                  onDepth={(d) => setDepths((x) => ({ ...x, [m.url]: d }))}
                                  onLock={m.rival === "Market" ? undefined : () => lockOn(m.rival)}
                                  onTray={(k) => addTray(m, k)}
                                  inTray={(k) => tray.some((x) => x.key === m.url + k)}
                                />
                              ))}
                            </div>
                            {shown.length > 5 && (
                              <button type="button" onClick={() => setAll((a) => !a)} className="mx-auto mt-10 block rounded-full px-5 py-2.5 font-mono text-[13px] font-semibold" style={{ background: "#E8EAEA", color: "#050607" }}>
                                {all ? "Show fewer" : `Show all ${shown.length} moves`}
                              </button>
                            )}
                          </Section>
                        </div>

                        <div ref={radarRef} className="scroll-mt-20">
                          <Section title="Radar" sub={`Closer to you and bigger = more dangerous. Locked on ${lock}: tap a target and the news above shows only that rival. Flip a switch and the rival goes dark here and in the news.`}>
                            <RadarDangerCtx.Provider value>
                              <WarSplit flat noSensors noOutline selected={lock} onSelect={fromRadar} />
                            </RadarDangerCtx.Provider>
                            {focus && focus !== "Market" && (
                              <button
                                type="button"
                                onClick={() => newsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                                className="mt-4 rounded-full px-4 py-2 font-mono text-[13px]"
                                style={{ color: GOLD, border: `1px solid ${GOLD}` }}
                              >
                                ↑ See {focus}'s {shown.length} moves in the news
                              </button>
                            )}
                          </Section>
                        </div>

                        </>
                        )}

                        <Section title="Pressure" sub={`How hard your rivals pushed, week by week, ${moves.period}. The replay above moves the needle.`}>
                          <Luce3DLayerV17>
                          <div data-l="bezel" className={`grid grid-cols-1 items-start gap-8 p-5 md:p-8 lg:gap-10 ${cockpit ? "" : "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"}`}>
                            {!cockpit && (
                            <Suspense fallback={<div className="mx-auto aspect-square w-full max-w-[380px] rounded-xl bg-[#050505]" />}>
                              <PressureGauge key={wi} />
                            </Suspense>
                            )}
                            <HeatFxCtx.Provider value>
                              <Heatmap key={wi} />
                            </HeatFxCtx.Provider>
                          </div>
                          </Luce3DLayerV17>
                        </Section>

                        <Section title="The brief" sub="Top secret, for you only: the moves that changed your position.">
                          {cockpit ? (
                            <LiveBrief site={site} moves={upto} />
                          ) : (
                          <div data-l="bezel" className="p-4 md:p-6">
                            <IntelFolder />
                          </div>
                          )}
                        </Section>

                        <Section title="When an investor asks" sub="Protection, moat, where the market is going: answered from your dated record.">
                          {cockpit ? <LiveInvestor site={site} claim={data.main_claim} moves={upto} weekCount={thisWeek.length} /> : <InvestorAnswers />}
                        </Section>

                        <Section id="send" title="Send it" sub="Lines you added from the news, dated and sourced, ready to paste. Below, the full pieces.">
                          <div data-l="bezel" className="mb-8 p-5 md:p-6">
                            {tray.length === 0 ? (
                              <p className="text-[15px]" style={{ color: MUTE }}>
                                Empty. Press “+ investor update” or “+ deck: why now” on any news card and the line lands here.
                              </p>
                            ) : (
                              <>
                                <ul className="flex flex-col gap-2">
                                  {tray.map((x) => (
                                    <li key={x.key} className="flex items-start gap-3 text-[15px] leading-[1.5] text-white">
                                      <span className="mt-0.5 shrink-0 rounded px-1.5 font-mono text-[11px]" style={{ color: GOLD, border: `1px solid ${GOLD}66` }}>
                                        {x.kind === "update" ? "UPDATE" : "SLIDE"}
                                      </span>
                                      <span className="min-w-0 flex-1">{x.text}</span>
                                      <button type="button" onClick={() => setTray((t) => t.filter((y) => y.key !== x.key))} className="font-mono text-[12px]" style={{ color: MUTE }} aria-label="Remove">
                                        ✕
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                                <button type="button" onClick={copyTray} className="mt-4 rounded-full px-5 py-2.5 font-mono text-[13px] font-semibold" style={{ background: GOLD, color: "#050607" }}>
                                  {copied ? "Copied" : `Copy ${tray.length} ${tray.length === 1 ? "line" : "lines"}`}
                                </button>
                              </>
                            )}
                          </div>
                          <Sendables />
                        </Section>
                    </MovesCtx.Provider>
                  </LuceBoldCtx.Provider>
                </LuceCtx.Provider>
              </RivalsCtx.Provider>
            </LucePhysCtx.Provider>
          </Luce3DCtx.Provider>
        )}
      </main>
    </div>
  );
}
