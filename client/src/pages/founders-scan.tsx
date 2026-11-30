/* v22 parts (owner, 30 Nov 2026: "dramatise, make it appealing for founders of AI startups").
 * 1. ScanWar: the radar opens empty with YOU in the middle. Paste your site and the scan runs.
 *    The live scan for any site is not wired yet, so the scan plays pokpok.ai's real one and says so.
 * 2. InvestorClock: "An investor asks: what is your moat? You have ten seconds." Then Nubble's dated answer.
 * 3. PlansV22 / FormNoteV22: free open source plugin for Claude and ChatGPT, Nubble Cloud $9.99 a month. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { Ext } from "./founders";
import { AMBER, MUTE, RED } from "./founders-v3";
import { BRIEF, PROFILE } from "./founders-data";
import { useContext } from "react";
import { MovesCtx } from "./founders-fx-data";
import { LeverToggle } from "./founders-luce-ctl";
import { Maybe3D } from "./founders-luce-3d";

const GREEN = "#7CE0A3";

/* blip positions on the empty radar, one per rival found (angle in degrees, distance 0..1) */
const SPOTS = [
  { a: -70, d: 0.62 },
  { a: 25, d: 0.5 },
  { a: 150, d: 0.72 },
  { a: 205, d: 0.45 },
  { a: 95, d: 0.8 },
  { a: -140, d: 0.78 },
];

type Blip = { name: string; foundAt: string; url: string };

function EmptyRadar({ found, scanning, list = PROFILE.competitors, off, hot }: { found: number; scanning: boolean; list?: Blip[]; off?: Set<string>; hot?: Set<string> }) {
  const reduce = useReducedMotion();
  const R = 200;
  return (
    <svg viewBox="-270 -230 540 460" className="h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="nbScanBg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0E1D16" />
          <stop offset="100%" stopColor="#060808" />
        </radialGradient>
        <linearGradient id="nbSweep" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={GREEN} stopOpacity="0" />
          <stop offset="100%" stopColor={GREEN} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <circle r={R} fill="url(#nbScanBg)" />
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <circle key={k} r={R * k} fill="none" stroke="#1E2A24" strokeWidth="1" />
      ))}
      <line x1={-R} y1="0" x2={R} y2="0" stroke="#16201B" />
      <line x1="0" y1={-R} x2="0" y2={R} stroke="#16201B" />
      <g style={reduce ? undefined : { animation: `nbspin ${scanning ? 1.4 : 4}s linear infinite`, transformOrigin: "0 0" }}>
        <path d={`M0 0 L${R} 0 A${R} ${R} 0 0 0 ${R * Math.cos(-0.6)} ${R * Math.sin(-0.6)} Z`} fill="url(#nbSweep)" />
        <line x1="0" y1="0" x2={R} y2="0" stroke={GREEN} strokeOpacity="0.8" strokeWidth="1.5" />
      </g>
      {list.slice(0, found).map((c, i) => {
        const s = SPOTS[i % SPOTS.length];
        const x = Math.cos((s.a * Math.PI) / 180) * R * s.d;
        const y = Math.sin((s.a * Math.PI) / 180) * R * s.d;
        const right = x > -40;
        return (
          <g key={c.name} opacity={off?.has(c.name) ? 0.25 : 1}>
            <circle cx={x} cy={y} r="5" fill={off?.has(c.name) ? "#3A3F42" : hot ? (hot.has(c.name) ? RED : AMBER) : i === 0 ? RED : AMBER}>
              {!reduce && <animate attributeName="r" values="14;5" dur="0.6s" fill="freeze" />}
            </circle>
            <text x={right ? x + 10 : x - 10} y={y - 4} textAnchor={right ? "start" : "end"} className="font-mono" fontSize="11" fill="#E6E9EA">
              {c.name}
            </text>
            <text x={right ? x + 10 : x - 10} y={y + 10} textAnchor={right ? "start" : "end"} className="font-mono" fontSize="9" fill={MUTE}>
              found at {c.foundAt}
            </text>
          </g>
        );
      })}
      <rect x="-5" y="-5" width="10" height="10" fill="#fff" transform="rotate(45)" />
      <text y="22" textAnchor="middle" className="font-mono" fontSize="11" fill="#fff">
        YOU
      </text>
    </svg>
  );
}

type Phase = "idle" | "scan" | "live" | "done";
type Result = {
  site: string;
  profile: { sells: string; whoBuys: string; market: string; mainClaim: string };
  rivals: Blip[];
  sowhats: { headline: string; soWhat: string; label: string; url: string; source: string }[];
};
const KEY = "nubble-scan-v1";
const LABEL_C: Record<string, string> = { "code red": RED, weakened: "#FF8B3E", "worth knowing": AMBER };

export function ScanWar({ children, switches = false, livePokpok = false }: { children: ReactNode; switches?: boolean; livePokpok?: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [off, setOff] = useState<Set<string>>(new Set());
  const { period } = useContext(MovesCtx);
  const [site, setSite] = useState("");
  const [found, setFound] = useState(0);
  const [asked, setAsked] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const runRef = useRef<(s: string) => void>(() => {});
  useEffect(() => {
    const on = (e: Event) => {
      const v = String((e as CustomEvent).detail || "");
      setSite(v);
      document.getElementById("nb-scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
      runRef.current(v);
    };
    window.addEventListener("nubble-scan", on);
    return () => window.removeEventListener("nubble-scan", on);
  }, []);

  const example = (typed: string, why = "") => {
    setAsked(typed);
    setNote(why);
    setResult(null);
    setPhase("scan");
    setFound(0);
    const n = PROFILE.competitors.length;
    for (let i = 1; i <= n; i++) timers.current.push(window.setTimeout(() => setFound(i), 500 + i * 550));
    timers.current.push(window.setTimeout(() => setPhase("done"), 900 + n * 550 + 900));
  };
  const reveal = (r: Result) => {
    setResult(r);
    setPhase("scan");
    setFound(0);
    r.rivals.forEach((_, i) => timers.current.push(window.setTimeout(() => setFound(i + 1), 300 + i * 450)));
    timers.current.push(window.setTimeout(() => setPhase("live"), 600 + r.rivals.length * 450 + 700));
  };
  const run = async (typed: string) => {
    const h = typed.replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    if (!h || (h === "pokpok.ai" && !livePokpok)) return example("pokpok.ai");
    let prev: Result | null = null;
    try {
      prev = JSON.parse(localStorage.getItem(KEY) || "null");
    } catch {}
    if (prev) {
      if (prev.site !== h) setNote(`Your free scan was used on ${prev.site}. Nubble Cloud scans every day.`);
      return reveal(prev);
    }
    setAsked(h);
    setNote("");
    setResult(null);
    setFound(0);
    setPhase("scan");
    try {
      const r = await fetch("/api/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: h }) });
      const j = await r.json();
      if (!r.ok || !j.rivals?.length) return example(h, j.error ? `${j.error} Meanwhile, this is the real scan we ran on our own company, pokpok.ai.` : "We found no rivals we could prove with a link. Meanwhile, this is our own scan of pokpok.ai.");
      try {
        localStorage.setItem(KEY, JSON.stringify(j));
      } catch {}
      reveal(j);
    } catch {
      example(h, "The scan did not answer. Meanwhile, this is the real scan we ran on our own company, pokpok.ai.");
    }
  };
  runRef.current = run;
  const host = asked;
  const list: Blip[] = result ? result.rivals : PROFILE.competitors;
  // v23: a rival named in a code red or weakened So what is the one that needs a move: its switch label turns red
  const hot = new Set(
    (result?.rivals ?? [])
      .filter((r) => (result?.sowhats ?? []).some((s) => s.label !== "worth knowing" && `${s.headline} ${s.soWhat}`.toLowerCase().includes(short(r.name).toLowerCase())))
      .map((r) => r.name),
  );
  // short switch name: first word, or two words when the first is tiny ("SE Visible", not "SE")
  function short(n: string) {
    const w = n.split(" ");
    return (w[0].length < 4 && w[1] ? `${w[0]} ${w[1]}` : w[0]).replace(/\.ai$/i, "");
  }
  const flip = (n: string) => setOff((o) => { const x = new Set(o); x.has(n) ? x.delete(n) : x.add(n); return x; });

  if (phase === "done")
    return (
      <div id="nb-scan" className="scroll-mt-[90px] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[12.5px]">
          <span style={{ color: AMBER }}>THIS HAPPENED TO US: pokpok.ai, {period} 2026. Every move is real and linked.</span>
          <button type="button" onClick={() => { setPhase("idle"); setSite(""); }} className="underline underline-offset-4" style={{ color: MUTE }}>
            back to my radar
          </button>
        </div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          {children}
        </motion.div>
      </div>
    );

  return (
    <div id="nb-scan" data-l="bezel" className="scroll-mt-[90px] grid grid-cols-1 items-center gap-6 p-5 md:p-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-10">
      <style>{`@keyframes nbspin{to{transform:rotate(360deg)}}`}</style>
      <div className="mx-auto aspect-square w-full max-w-[440px]">
        <EmptyRadar found={found} scanning={phase === "scan"} list={list} off={switches ? off : undefined} hot={switches && result ? hot : undefined} />
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <AnimatePresence mode="wait">
          {phase === "idle" && (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-5">
              <p className="font-mono text-[12.5px]" style={{ color: GREEN }}>RADAR EMPTY. NOTHING WATCHED.</p>
              <h2 className="text-[30px] font-semibold leading-[1.05] tracking-[-0.04em] text-white md:text-[44px]">
                Right now your rivals are moving. You see none of it.
              </h2>
              <p className="text-[17px] leading-[1.5] text-[#C9CFD2]">Paste your site. Your rivals land on this radar, each with the link where we found them.</p>
              <form
                className="flex w-full flex-col gap-2 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(site.trim());
                }}
              >
                <input
                  value={site}
                  onChange={(e) => setSite(e.target.value)}
                  placeholder="yourstartup.com"
                  aria-label="Your website"
                  className="min-w-0 flex-1 rounded-full border bg-[#0B0E0F] px-5 py-3 font-mono text-[15px] text-white outline-none focus:border-[#7CE0A3]"
                  style={{ borderColor: "#2A3338" }}
                />
                <button type="submit" className="rounded-full px-6 py-3 font-mono text-[15px] font-semibold text-black" style={{ background: GREEN }}>
                  Scan my rivals
                </button>
              </form>
              <button type="button" onClick={() => example("pokpok.ai")} className="self-start font-mono text-[13px] underline underline-offset-4" style={{ color: MUTE }}>
                Or watch what happened to us at pokpok.ai
              </button>
            </motion.div>
          )}
          {phase === "scan" && (
            <motion.div key="scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-3 font-mono text-[13px]">
              <p style={{ color: GREEN }}>SCANNING {(result?.site || host || "pokpok.ai").toUpperCase()}…</p>
              {!result && found === 0 && host !== "pokpok.ai" && !note && (
                <p className="text-[14px] leading-[1.5]" style={{ color: MUTE }}>Reading your homepage. Searching the web for who sells what you sell. About a minute.</p>
              )}
              {note && <p className="text-[14px] leading-[1.5]" style={{ color: AMBER }}>{note}</p>}
              <ul className="flex flex-col gap-1.5">
                {list.slice(0, found).map((c, i) => (
                  <motion.li key={c.name} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="flex flex-wrap gap-x-2 text-[#E6E9EA]">
                    <span style={{ color: i === 0 ? RED : AMBER }}>+ {c.name}</span>
                    <span style={{ color: MUTE }}>
                      found at <Ext href={c.url}>{c.foundAt}</Ext>
                    </span>
                  </motion.li>
                ))}
              </ul>
              {!result && found === PROFILE.competitors.length && <p style={{ color: RED }}>1 CODE RED. Opening the war room…</p>}
            </motion.div>
          )}
          {phase === "live" && result && (
            <motion.div key="live" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
              <p className="font-mono text-[12.5px]" style={{ color: GREEN }}>{result.site.toUpperCase()}: {result.rivals.length} RIVALS ON YOUR RADAR</p>
              {note && <p className="font-mono text-[13px]" style={{ color: AMBER }}>{note}</p>}
              <p className="text-[15px] leading-[1.5] text-[#C9CFD2]">
                <span className="font-mono text-[12px]" style={{ color: MUTE }}>YOUR MAIN CLAIM </span>
                {result.profile.mainClaim}
              </p>
              {result.sowhats.length ? (
                <ul className="flex flex-col gap-3">
                  {result.sowhats.map((s) => (
                    <li key={s.url} className="flex flex-col gap-1 border-l-2 pl-3" style={{ borderColor: LABEL_C[s.label] ?? AMBER }}>
                      <span className="font-mono text-[11.5px] uppercase" style={{ color: LABEL_C[s.label] ?? AMBER }}>{s.label}</span>
                      <Ext href={s.url}>{s.headline}</Ext>
                      <span className="text-[15px] leading-[1.45] text-white">So what: {s.soWhat}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="font-mono text-[13px]" style={{ color: AMBER }}>This was one scan. Nubble Cloud does it every morning, remembers every move, and sends code red to your phone. $9.99 a month.</p>
              <button type="button" onClick={() => example("pokpok.ai")} className="self-start font-mono text-[13px] underline underline-offset-4" style={{ color: MUTE }}>
                See a full war room: what happened to us at pokpok.ai
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {switches && phase === "live" && result && (
        <div className="flex flex-col gap-2 lg:col-span-2">
          <p className="text-center font-mono text-[12px]" style={{ color: "#8A9095" }}>
            Rivals you watch. Flip one off and it goes dark on the radar.{hot.size ? " Red = it needs your move." : ""}
          </p>
          <Maybe3D>
            <div data-3d="panel" className="grid grid-cols-3 justify-items-center gap-y-4 rounded-[22px] px-2 py-4 sm:grid-cols-6">
              {result.rivals.map((r) => (
                <LeverToggle key={r.name} on={!off.has(r.name)} onChange={() => flip(r.name)} label={short(r.name)} sub={r.foundAt} color={hot.has(r.name) ? RED : "#FFFFFF"} />
              ))}
            </div>
          </Maybe3D>
        </div>
      )}
    </div>
  );
}

/* ─── The investor's ten seconds ─── */

const PEEC = BRIEF[0];
const AGENT = BRIEF[1];
const PROFOUND = BRIEF[2];

export function InvestorClock() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-120px" });
  const [left, setLeft] = useState(10);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!seen || open) return;
    if (left <= 0) {
      setOpen(true);
      return;
    }
    const t = window.setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => window.clearTimeout(t);
  }, [seen, left, open]);
  const lines = [
    { d: "15 Sep", t: "Profound raises $180M at a $1.8B valuation", u: PROFOUND.url, c: AMBER },
    { d: "16 Sep", t: "Peec starts selling “brand perception”, our main term", u: PEEC.url, c: RED },
    { d: "22 Oct", t: "Peec ships Actions: what a brand should fix first", u: AGENT.url, c: "#FF8B3E" },
  ];
  return (
    <div ref={ref} data-l="bezel" className="mt-6 grid grid-cols-1 gap-6 p-5 md:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
      <div className="flex flex-col gap-3">
        <p className="font-mono text-[12.5px]" style={{ color: MUTE }}>AN INVESTOR ASKS</p>
        <p className="text-[30px] font-semibold leading-[1.05] tracking-[-0.04em] text-white md:text-[40px]">What is your moat?</p>
        <p className="font-mono text-[64px] leading-none md:text-[88px]" style={{ color: open ? GREEN : left <= 3 ? RED : "#fff" }} aria-live="polite">
          {open ? "✓" : `0:${String(left).padStart(2, "0")}`}
        </p>
        <p className="text-[15px] text-[#C9CFD2]">{open ? "Answered with dates and links. Not from memory." : "You have ten seconds. Most founders answer from memory."}</p>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="self-start rounded-full border px-5 py-2.5 font-mono text-[14px] text-white" style={{ borderColor: GREEN }}>
            Answer with Nubble
          </button>
        )}
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-3">
        {open ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
            <p className="font-mono text-[12.5px]" style={{ color: GREEN }}>NUBBLE'S ANSWER FOR POKPOK.AI</p>
            <ul className="flex flex-col gap-2">
              {lines.map((l) => (
                <li key={l.d} className="flex items-baseline gap-3 text-[15px] leading-[1.45] text-[#E6E9EA]">
                  <span className="w-[56px] shrink-0 font-mono" style={{ color: l.c }}>{l.d}</span>
                  <Ext href={l.u}>{l.t}</Ext>
                </li>
              ))}
            </ul>
            <p className="text-[18px] leading-[1.5] text-white md:text-[20px]">
              Still only ours: we read a brand twice, the way people do and the way AI does, on the same 17 markers. No tracker on our comparison table does that yet.
            </p>
          </motion.div>
        ) : (
          <p className="font-mono text-[14px]" style={{ color: "#3A4448" }}>
            answer locked…
          </p>
        )}
      </div>
    </div>
  );
}

/* ─── Two ways in, 30 Nov plan ─── */

const PLANS_V22 = [
  {
    name: "Nubble plugin",
    price: "Free",
    tag: "Open source, for Claude and ChatGPT",
    status: "Code coming",
    body: "Type “nubble my site”. Get your rivals, this week's stories and the So what. Runs on your own Claude or ChatGPT and your own Firecrawl key. Once, when you ask.",
  },
  {
    name: "Nubble Cloud",
    price: "$9.99 a month",
    tag: "Every morning, while you sleep",
    status: "Early access",
    body: "We read your rivals every day, keep every move with its date, and send code red to your phone the hour a rival copies you. Mac app, web app, Telegram, Slack.",
  },
];

export function FormNoteV22() {
  return (
    <p className="text-[14px]" style={{ color: MUTE }}>
      Nubble Cloud: $9.99 a month. Or the free open source plugin for Claude and ChatGPT.
    </p>
  );
}

export function PlansV22() {
  return (
    <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
      {PLANS_V22.map((p, i) => (
        <div key={p.name} data-l="glasscard" className="flex min-w-0 flex-col gap-2 rounded-lg border p-4" style={{ borderColor: i ? AMBER : "#2A3338", background: i ? "#1A150B" : "#0B0E0F" }}>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-[13px] text-white">{p.name}</p>
            <p className="font-mono text-[11.5px]" style={{ color: i ? AMBER : MUTE }}>
              {p.status}
            </p>
          </div>
          <p className="text-[28px] font-semibold leading-none tracking-[-0.03em] text-white">{p.price}</p>
          <p className="font-mono text-[12px]" style={{ color: i ? AMBER : "#A9B1B5" }}>
            {p.tag}
          </p>
          <p className="text-[14px] leading-[1.5] text-[#C9CFD2]">{p.body}</p>
        </div>
      ))}
    </div>
  );
}

/* The hero's website field starts the same scan as the radar (one field, one action). */
export function HeroScanForm() {
  const [v, setV] = useState("");
  return (
    <form
      className="flex w-full flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("nubble-scan", { detail: v.trim() }));
      }}
    >
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder="yourstartup.com"
        aria-label="Your website"
        className="min-w-0 flex-1 rounded-full border bg-[#0B0E0F] px-5 py-3 font-mono text-[15px] text-white outline-none focus:border-[#7CE0A3]"
        style={{ borderColor: "#2A3338" }}
      />
      <button type="submit" className="rounded-full px-6 py-3 font-mono text-[15px] font-semibold text-black" style={{ background: GREEN }}>
        Scan my rivals
      </button>
    </form>
  );
}
