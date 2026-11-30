import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { RunItem } from "./founders-data";
import { FX_RIVALS } from "./founders-fx-data";
import { LeverToggle, RotaryKey, SosCapsule, glassKey, useRivals } from "./founders-luce-ctl";
import { Luce3DLayerV17 } from "./founders-luce-3d-v17";
import WarScene, { toneOf, type SceneRival } from "./war-scene";
import { youify } from "./youify";

/*
 * The cockpit (owner, 30 Nov 2026 evening: "UI as cockpit like Ferrari Luce elements or fighter";
 * "news should be readable ... so what is a different height than the original content").
 * One Luce panel: status labels on top like the Luce cluster (MODE / POWER boxes), the 3D radar
 * screen on the left, a large reading display in the centre, the pressure dial on the right like
 * the Luce clock. The physical controls along the bottom are the owner's accepted 3D parts:
 * rival levers, the rotary key for depth, the SOS capsule for Read now, glass keys for the queue.
 */

const PressureGauge = lazy(() =>
  import("./founders-gauge").then((m) => ({
    default: () => (
      <m.PressureV2Ctx.Provider value>
        <m.PressureLastCtx.Provider value>
          <m.PressureGauge />
        </m.PressureLastCtx.Provider>
      </m.PressureV2Ctx.Provider>
    ),
  })),
);

type Label = RunItem["kept"];
export type CMove = { rival: string; day: string; title: string; url: string; label: Label | null; summary: string | null; so_what: string | null };
type Block = { t: "h" | "p" | "li"; x: string };

const RED = "#FF3346";
const ORANGE = "#FF8B3E";
const GOLD = "#E9D27A";
const MUTE = "#7C868C";
const GREEN = "#2FD36B";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
};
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
const POINTS = { "code-red": 80, weakened: 20, "worth-knowing": 5 } as const;
const LABEL: Record<string, { t: string; c: string }> = {
  "code-red": { t: "CODE RED", c: RED },
  weakened: { t: "WEAKENED A CLAIM", c: ORANGE },
  "worth-knowing": { t: "WORTH KNOWING", c: GOLD },
};
const colorOf = (l: Label | null) => (l === "code-red" ? RED : l === "weakened" ? ORANGE : l === "worth-knowing" ? GOLD : null);
const DEPTH = ["Original", "Summary", "So what"] as const;

/** A Luce status box: a thin coloured frame with mono caps, like MODE: DRY on the Luce cluster. */
function StatusBox({ k, v, c }: { k: string; v: string; c: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-[4px] px-2.5 py-1 font-mono text-[13px] tracking-[0.06em]" style={{ border: `1.5px solid ${c}`, color: c }}>
      <span style={{ opacity: 0.75 }}>{k}:</span>
      <span className="font-semibold">{v}</span>
    </span>
  );
}

/** The Original depth: the source page itself, fetched once and kept. */
const cache = new Map<string, { title: string; blocks: Block[] } | "error">();
function Original({ site, m }: { site: string; m: CMove }) {
  const [doc, setDoc] = useState(cache.get(m.url) ?? null);
  useEffect(() => {
    if (cache.has(m.url)) return setDoc(cache.get(m.url)!);
    setDoc(null);
    let live = true;
    fetch(`/api/original?site=${encodeURIComponent(site)}&url=${encodeURIComponent(m.url)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => {
        const v = j.blocks?.length ? { title: j.title, blocks: j.blocks } : "error";
        cache.set(m.url, v);
        if (live) setDoc(v);
      })
      .catch(() => {
        cache.set(m.url, "error");
        if (live) setDoc("error");
      });
    return () => {
      live = false;
    };
  }, [site, m.url]);
  return (
    <div>
      <a href={real(m.url)} target="_blank" rel="noopener noreferrer" className="mb-5 inline-flex items-center gap-2 font-mono text-[13px] underline underline-offset-4" style={{ color: "#9FD8FF" }}>
        {host(m.url)} · open the page ↗
      </a>
      {doc === null && <p className="font-mono text-[14px]" style={{ color: MUTE }}>Reading the original page…</p>}
      {doc === "error" && (
        <p className="text-[18px] leading-[1.65] text-[#D5DADC]">
          {m.summary} <span style={{ color: MUTE }}>The source does not let Nubble read the full page here; open it with the link above.</span>
        </p>
      )}
      {doc && doc !== "error" && (
        <div className="flex flex-col gap-4">
          {doc.blocks.map((b, i) =>
            b.t === "h" ? (
              <h4 key={i} className="mt-3 text-[21px] font-semibold leading-[1.3] tracking-[-0.01em] text-white">
                {b.x}
              </h4>
            ) : (
              <p key={i} className={`text-[18px] leading-[1.65] text-[#D5DADC] ${b.t === "li" ? "border-l-2 pl-4" : ""}`} style={b.t === "li" ? { borderColor: "#2A3035" } : undefined}>
                {b.x}
              </p>
            ),
          )}
        </div>
      )}
    </div>
  );
}

export default function Cockpit({
  site,
  claim,
  lastRead,
  moves,
  busy,
  note,
  readNow,
  depth,
  setDepth,
  lock,
  setLock,
  addTray,
  inTray,
  trayCount,
  threat,
  weekCount,
  gaugeKey,
}: {
  site: string;
  claim: string | null;
  lastRead: string;
  moves: CMove[]; // up to the chosen week, newest first
  busy: boolean;
  note: string;
  readNow: () => void;
  depth: number;
  setDepth: (d: number) => void;
  lock: string;
  setLock: (r: string) => void;
  addTray: (m: CMove, k: "update" | "slide") => void;
  inTray: (m: CMove, k: "update" | "slide") => boolean;
  trayCount: number;
  threat: { t: string; c: string; why: string };
  weekCount: number;
  gaugeKey: number;
}) {
  const reduce = useReducedMotion();
  const rivals = useRivals();
  const [only, setOnly] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [taps, setTaps] = useState(1);
  const labels = useRef<Record<string, HTMLElement | null>>({});
  const you = useRef<HTMLElement | null>(null);
  const screen = useRef<HTMLDivElement>(null);

  const scene: SceneRival[] = useMemo(
    () =>
      FX_RIVALS.map((name) => {
        const ms = moves.filter((m) => m.rival === name);
        const risk = Math.min(100, ms.reduce((a, m) => a + (m.label ? POINTS[m.label as keyof typeof POINTS] ?? 0 : 0), 0));
        return { name, risk, off: rivals.off.has(name), moves: ms.length, last: ms[0]?.day ?? null };
      }),
    [moves, rivals.off],
  );
  const queue = useMemo(() => moves.filter((m) => !rivals.off.has(m.rival) && (!only || m.rival === only)), [moves, rivals.off, only]);
  // open on the most important story in view: a code red, then a weakened claim, then the newest
  useEffect(() => {
    const i = queue.findIndex((m) => m.label === "code-red");
    const j = queue.findIndex((m) => m.label === "weakened");
    setIdx(i >= 0 ? i : j >= 0 ? j : 0);
  }, [queue]);
  const m = queue[Math.min(idx, queue.length - 1)] ?? null;
  const l = m?.label ? LABEL[m.label] : null;
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [m?.url, depth]);

  const lockRival = (r: string) => {
    setLock(r);
    setOnly((o) => (o === r ? null : r));
  };
  const locked = scene.find((r) => r.name === lock);
  const leftLevers = FX_RIVALS.slice(0, 3);
  const rightLevers = FX_RIVALS.slice(3);
  const rank = (x: CMove) => (x.label === "code-red" ? 0 : x.label === "weakened" ? 1 : 2);
  const qKeys = [...queue.map((q, i) => ({ q, i }))].sort((a, b) => rank(a.q) - rank(b.q) || a.i - b.i).slice(0, 8);

  return (
    <div className="relative mx-auto w-full max-w-[1520px]">
      {/* cabin light: a soft top light falls on the panel, the room around it stays dark */}
      <div aria-hidden className="pointer-events-none absolute -inset-x-40 -top-40 h-[700px]" style={{ background: "radial-gradient(ellipse 50% 60% at 50% 0%, rgba(140,200,220,.10), transparent 70%)" }} />
      {/* the Luce panel: graphite body, black glass face */}
      <Luce3DLayerV17 className="p-4">
        <div
          data-l="bezel"
          data-3d="console"
          data-radius="38"
          className="relative flex flex-col gap-5 px-8 pb-7 pt-6"
          style={{ height: "max(800px, calc(100vh - 64px))", boxShadow: "0 0 0 1px #2C2F33, 0 0 0 9px #0E0F11, 0 0 0 10px #3A3D42, 0 40px 80px rgba(0,0,0,.8)" }}
        >
          <style>{"@keyframes nb-lockpulse{0%,100%{opacity:1}50%{opacity:.35}}.nb-lockpulse{animation:nb-lockpulse 1.1s ease-in-out infinite}@keyframes nb-boot{0%{opacity:0}30%{opacity:.9}40%{opacity:.2}55%{opacity:1}70%{opacity:.6}100%{opacity:1}}.nb-boot{animation:nb-boot .7s both}"}</style>
          {/* 1. status line, Luce cluster style */}
          <div className="nb-boot flex flex-wrap items-center gap-3" style={{ animationDelay: ".1s" }}>
            <span className="mr-2 text-[20px] font-semibold tracking-[-0.03em] text-white">nubble</span>
            <StatusBox k="THREAT" v={threat.t} c={threat.c} />
            <StatusBox k="THIS WEEK" v={`${weekCount} MOVES`} c={GOLD} />
            <StatusBox k="WATCHING" v={site.toUpperCase()} c="#9FD8FF" />
            <span className="ml-auto text-right font-mono text-[12px] leading-[1.4]" style={{ color: MUTE }}>
              <span className="block text-[20px] font-medium tracking-[0.04em] text-white">{lastRead}</span>
              last read · next 07:00 Warsaw
            </span>
            <a href="#send" className="rounded-[4px] px-2.5 py-1 font-mono text-[13px]" style={{ color: trayCount ? GOLD : MUTE, border: `1.5px solid ${trayCount ? GOLD : "#2C3135"}` }}>
              SEND IT TRAY · {trayCount}
            </a>
          </div>

          {/* 2. instruments: radar screen | reading display | pressure dial */}
          <div className="nb-boot grid min-h-0 flex-1 grid-cols-[minmax(0,400px)_minmax(0,1fr)_250px] grid-rows-[minmax(0,1fr)] gap-8" style={{ animationDelay: ".45s" }}>
            {/* radar screen */}
            <div className="flex min-w-0 flex-col gap-3">
              <div ref={screen} data-3d="screen" data-radius="26" className="relative aspect-square w-full overflow-hidden rounded-[26px]" style={{ background: "#020406", boxShadow: "inset 0 0 0 1px #1E2428, inset 0 0 40px rgba(0,0,0,.9)" }}>
                <WarScene rivals={scene} locked={lock} onLock={lockRival} labels={labels} you={you} />
                {/* sharp labels, projected from 3D */}
                <div className="pointer-events-none absolute inset-0">
                  {scene.map((r) => (
                    <div key={r.name} ref={(e) => (labels.current[r.name] = e)} className="absolute left-0 top-0 will-change-transform">
                      <button
                        type="button"
                        onClick={() => lockRival(r.name)}
                        className="pointer-events-auto relative -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-[4px] px-1.5 py-0.5 font-mono text-[11px] leading-tight"
                        style={{
                          color: r.off ? "#56606A" : r.name === lock ? "#FFFFFF" : toneOf(r.risk),
                          background: "rgba(3,5,7,.94)",
                          border: `${r.name === lock ? 2 : 1}px solid ${r.off ? "#2A3036" : toneOf(r.risk)}`,
                          boxShadow: r.name === lock && !r.off ? `0 0 14px ${toneOf(r.risk)}aa, 0 4px 10px rgba(0,0,0,.9)` : "0 4px 10px rgba(0,0,0,.8)",
                          fontWeight: r.name === lock ? 700 : 500,
                        }}
                      >
                        {r.name.split(/[ .]/)[0].toUpperCase()} · {r.off ? "OFF" : r.risk}
                        {r.name === lock && !r.off && (
                          <motion.span layoutId="ck-lock" aria-hidden className="pointer-events-none absolute -inset-[7px] block" transition={{ type: "spring", stiffness: 420, damping: 30 }}>
                            {(["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "left-0 bottom-0 border-l-2 border-b-2", "right-0 bottom-0 border-r-2 border-b-2"] as const).map((c) => (
                              <i key={c} className={`nb-lockpulse absolute block h-[9px] w-[9px] ${c}`} style={{ borderColor: toneOf(r.risk), filter: `drop-shadow(0 0 4px ${toneOf(r.risk)})` }} />
                            ))}
                          </motion.span>
                        )}
                      </button>
                    </div>
                  ))}
                  <div ref={(e) => (you.current = e)} className="absolute left-0 top-0">
                    <span className="block -translate-x-1/2 whitespace-nowrap font-mono text-[11px] font-semibold tracking-[0.12em] text-white" style={{ textShadow: "0 0 10px #7ff6ff" }}>
                      YOU
                    </span>
                  </div>
                </div>
                <div className="pointer-events-none absolute left-4 top-3 font-mono text-[11px] tracking-[0.14em]" style={{ color: "#6FE3FF" }}>
                  RADAR · CLOSER = MORE DANGEROUS
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between px-4 pb-3 pt-6 font-mono text-[10.5px] tracking-[0.08em]" style={{ color: "#A9B1B5", background: "linear-gradient(180deg,transparent,rgba(2,4,6,.92) 55%)" }}>
                  <span><span style={{ color: RED }}>━</span> copied you 80</span>
                  <span><span style={{ color: ORANGE }}>━</span> weakened 20</span>
                  <span><span style={{ color: "#7FE7FF" }}>━</span> worth knowing 5</span>
                </div>
              </div>
              {locked && (
                <div className="flex items-baseline justify-between gap-3 font-mono text-[12px]" style={{ color: MUTE }}>
                  <span>
                    LOCKED <span className="text-[14px] font-semibold" style={{ color: toneOf(locked.risk) }}>{locked.name}</span> · risk {locked.risk} · {locked.moves} moves
                  </span>
                  <button type="button" onClick={() => setOnly((o) => (o === lock ? null : lock))} className="rounded-[4px] px-2 py-0.5" style={{ color: only ? "#050607" : "#C9CFD2", background: only ? "#E8EAEA" : "transparent", border: "1px solid #2C3135" }}>
                    {only ? `only ${only.replace(" AI", "")} ✕` : "show only them"}
                  </button>
                </div>
              )}
            </div>

            {/* reading display: large type, scrolls inside for a full original */}
            <div data-3d="screen" data-radius="26" data-color={l?.c === RED ? RED : undefined} className="relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[26px]" style={{ background: "linear-gradient(180deg,#0A0D0F,#070809)", boxShadow: `inset 0 0 0 1px ${l?.c === RED ? RED + "88" : "#1E2428"}, inset 0 1px 0 rgba(255,255,255,.05)` }}>
              {m ? (
                <>
                  <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-9 pt-7 font-mono text-[13px]">
                    <span style={{ color: MUTE }}>{short(m.day)}</span>
                    <span className="text-white">{m.rival}</span>
                    {l && (
                      <span className="rounded-[4px] px-2 py-0.5 font-semibold" style={{ color: l.c, border: `1.5px solid ${l.c}`, boxShadow: l.c === RED ? `0 0 16px ${RED}55` : "none" }}>
                        {l.t}
                      </span>
                    )}
                    <span className="ml-auto flex items-center gap-3" role="tablist" aria-label="Depth">
                      {DEPTH.map((d, i) => (
                        <button
                          key={d}
                          type="button"
                          role="tab"
                          aria-selected={depth === i}
                          onClick={() => setDepth(i)}
                          data-3d="glass"
                          data-on={depth === i ? "1" : "0"}
                          data-color={i === 2 ? GOLD : "#FFFFFF"}
                          className="rounded-full px-4 py-2 text-[12px]"
                          style={depth === i ? { color: i === 2 ? GOLD : "#FFFFFF", fontWeight: 700, border: `1px solid ${i === 2 ? GOLD : "#FFFFFF"}`, textShadow: `0 0 10px ${i === 2 ? GOLD : "#FFFFFF"}88` } : { color: "#A9B1B5", border: "1px solid #2C3135" }}
                        >
                          {d}
                        </button>
                      ))}
                    </span>
                  </header>
                  <motion.div
                    ref={body}
                    drag={reduce ? false : "x"}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.2}
                    onDragEnd={(_, i) => {
                      if (i.offset.x < -60) setDepth(Math.min(2, depth + 1));
                      if (i.offset.x > 60) setDepth(Math.max(0, depth - 1));
                    }}
                    className="nb-read min-h-0 flex-1 overflow-y-auto px-9 pb-12 pt-6"
                    style={{ WebkitMaskImage: "linear-gradient(180deg,transparent 0,#000 26px,#000 calc(100% - 48px),transparent)", maskImage: "linear-gradient(180deg,transparent 0,#000 26px,#000 calc(100% - 48px),transparent)" }}
                  >
                    <motion.div key={m.url + depth} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="mx-auto max-w-[680px]">
                      {depth === 2 && (
                        <div className="flex min-h-[340px] flex-col justify-center">
                          <div className="mb-4 font-mono text-[12px] uppercase tracking-[0.18em]" style={{ color: GOLD }}>
                            So what for {site}
                          </div>
                          <p className="text-[34px] font-semibold leading-[1.22] tracking-[-0.025em] text-white">
                            {(m.so_what ? youify(m.so_what, site) : "Nubble is writing this one. Press Read now.").split(" ").map((w, wi) => (
                              <motion.span key={wi} initial={reduce ? false : { opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: 0.15 + wi * 0.028, duration: 0.3 }}>
                                {w}{" "}
                              </motion.span>
                            ))}
                          </p>
                          <p className="mt-6 text-[16px] leading-[1.5]" style={{ color: MUTE }}>
                            {m.title}
                          </p>
                        </div>
                      )}
                      {depth === 1 && (
                        <div className="flex min-h-[340px] flex-col justify-center">
                          <h3 className="text-[28px] font-semibold leading-[1.22] tracking-[-0.02em] text-white">{m.title}</h3>
                          <p className="mt-5 text-[21px] leading-[1.55] text-[#D5DADC]">{m.summary ?? "Nubble is writing this one. Press Read now."}</p>
                        </div>
                      )}
                      {depth === 0 && (
                        <>
                          <h3 className="mb-3 text-[28px] font-semibold leading-[1.22] tracking-[-0.02em] text-white">{m.title}</h3>
                          <Original site={site} m={m} />
                        </>
                      )}
                    </motion.div>
                  </motion.div>
                  <footer className="flex items-center gap-2 border-t px-9 py-4 font-mono text-[12px]" style={{ borderColor: "#1A1F23" }}>
                    <button type="button" aria-label="Newer story" onClick={() => setIdx((i) => Math.max(0, i - 1))} data-3d="glass" data-on="0" className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ border: "1px solid #2C3135" }}>
                      ◀
                    </button>
                    <span style={{ color: MUTE }}>
                      {Math.min(idx, queue.length - 1) + 1} of {queue.length}
                    </span>
                    <button type="button" aria-label="Older story" onClick={() => setIdx((i) => Math.min(queue.length - 1, i + 1))} data-3d="glass" data-on="0" className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ border: "1px solid #2C3135" }}>
                      ▶
                    </button>
                    <span className="ml-2 hidden 2xl:inline" style={{ color: "#4E575D" }}>
                      swipe the text: Original ⇆ Summary ⇆ So what
                    </span>
                    <span className="ml-auto flex gap-4">
                      {(["update", "slide"] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => addTray(m, k)}
                          disabled={inTray(m, k)}
                          data-3d="glass"
                          data-on={inTray(m, k) ? "1" : "0"}
                          data-color={GREEN}
                          className="whitespace-nowrap rounded-full px-4 py-2"
                          style={inTray(m, k) ? { color: GREEN, border: "1px solid #1E5A2E" } : { color: GOLD, border: `1px solid ${GOLD}77` }}
                        >
                          {inTray(m, k) ? "✓ in tray" : k === "update" ? "+ investor update" : "+ deck: why now"}
                        </button>
                      ))}
                    </span>
                  </footer>
                </>
              ) : (
                <p className="m-auto font-mono text-[14px]" style={{ color: MUTE }}>
                  No moves from the rivals you are watching.
                </p>
              )}
            </div>

            {/* pressure dial, where the Luce clock sits */}
            <div className="flex min-w-0 flex-col gap-4">
              <div data-3d="screen" data-radius="14" className="rounded-[14px]">
                <Suspense fallback={<div className="aspect-square w-full rounded-full bg-[#050505]" />}>
                  <PressureGauge key={gaugeKey} />
                </Suspense>
              </div>
              <p className="text-center font-mono text-[11.5px] leading-[1.5]" style={{ color: MUTE }}>
                PRESSURE THIS WEEK
                <br />
                copied you 80 · weakened 20 · worth knowing 5
              </p>
              <div className="mt-auto rounded-[14px] px-4 py-3 text-[13.5px] leading-[1.45]" style={{ border: `1px solid ${threat.c}55`, color: "#C9CFD2" }}>
                <span className="font-mono text-[11px] tracking-[0.12em]" style={{ color: threat.c }}>
                  {threat.t}
                </span>
                <br />
                {threat.why}
              </div>
              {claim && (
                <p className="text-[12.5px] leading-[1.45]" style={{ color: MUTE }}>
                  Every move is read against your claim: <span className="text-[#C9CFD2]">“{claim}”</span>
                </p>
              )}
            </div>
          </div>

          {/* 3. the physical controls: rival levers | story keys | depth key | Read now | rival levers */}
          <div className="nb-boot grid grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] items-end gap-8 pt-3" style={{ animationDelay: ".8s" }}>
            <div className="flex items-end gap-2">
              {leftLevers.map((r) => (
                <LeverToggle key={r} on={!rivals.off.has(r)} label={r.split(/[ .]/)[0]} color={toneOf(scene.find((s) => s.name === r)?.risk ?? 0)} onChange={() => rivals.toggle(r)} />
              ))}
            </div>
            <div className="min-w-0">
              <div className="mb-2 font-mono text-[11px] tracking-[0.14em]" style={{ color: MUTE }}>
                STORIES · most urgent first
              </div>
              <div className="flex flex-nowrap gap-3">
                {qKeys.map(({ q, i }) => (
                  <button key={q.url + q.day} type="button" onClick={() => { setIdx(i); setTaps((t) => t + 1); }} title={`${short(q.day)} · ${q.rival}: ${q.title}`} className="flex flex-col items-center gap-2">
                    <span data-3d="key" data-color={colorOf(q.label) ?? ""} data-on={i === idx ? "1" : "0"} data-dim={i === idx ? undefined : "1"} data-tap={i === idx ? String(taps) : undefined} className="block h-[40px] w-[40px]" style={glassKey(colorOf(q.label), i === idx)} />
                    <span className="font-mono text-[10px] leading-none" style={{ color: i === idx ? "#FFFFFF" : MUTE }}>{short(q.day)}</span>
                  </button>
                ))}
                {queue.length > qKeys.length && (
                  <span className="self-start whitespace-nowrap pt-3 font-mono text-[11px]" style={{ color: MUTE }}>
                    +{queue.length - qKeys.length} more
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col items-center">
              <RotaryKey value={depth} options={DEPTH} onChange={setDepth} colors={["#FFFFFF", "#FFFFFF", GOLD]} />
            </div>
            <div className="flex flex-col items-center gap-2 pb-8">
              <SosCapsule onPress={readNow} label="Read your rivals and the market now">
                {busy ? "READING…" : "READ NOW"}
              </SosCapsule>
              {note && <p className="max-w-[200px] text-center font-mono text-[11px]" style={{ color: "#C9CFD2" }}>{note}</p>}
            </div>
            <div className="flex items-end gap-2">
              {rightLevers.map((r) => (
                <LeverToggle key={r} on={!rivals.off.has(r)} label={r.split(/[ .]/)[0]} color={toneOf(scene.find((s) => s.name === r)?.risk ?? 0)} onChange={() => rivals.toggle(r)} />
              ))}
            </div>
          </div>
        </div>
      </Luce3DLayerV17>
    </div>
  );
}
