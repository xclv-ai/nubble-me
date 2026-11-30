import { Component, createContext, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { Count, Ext } from "./founders";
import { LGREEN, LTag, LTrace, LYELLOW } from "./founders-luce";
import { Maybe3D } from "./founders-luce-3d";
import { LeverToggle, LucePhysCtx, SosCapsule, glassKey, useRivals } from "./founders-luce-ctl";
import { AMBER, CompetitorMap, LINE, MUTE, RED } from "./founders-v3";
import { BRIEF, PROFILE, type RunItem } from "./founders-data";
import { FX_RIVALS, LuceBoldCtx, LuceCtx, MovesCtx, WEEKS, rivalOf, weekOf, type FxRival } from "./founders-fx-data";
import type { Sensor } from "./founders-war-table";

/*
 * Interactive pieces for /founders-v4: the 3D war table, the x-ray hunt, and the heat map.
 * Every number and title comes from the hand-checked example run in founders-data.ts.
 */

const WarTable = lazy(() => import("./founders-war-table"));
const ORANGE = "#FF8B3E";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function labelOf(m: RunItem) {
  if (m.kept === "code-red") return { t: "copied you", c: RED };
  if (m.kept === "weakened") return { t: "weakened a claim", c: ORANGE };
  if (m.kept === "worth-knowing") return { t: "worth knowing", c: AMBER };
  return null;
}

export function MoveList({ items, empty }: { items: RunItem[]; empty: string }) {
  const luce = useContext(LuceCtx);
  if (!items.length) return <p className="text-[14px]" style={{ color: MUTE }}>{empty}</p>;
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((m) => {
        const l = labelOf(m);
        return (
          <li key={m.url + m.title} className="grid grid-cols-[52px_minmax(0,1fr)] gap-2 text-[14px] leading-[1.4]">
            <span className={`font-mono text-[12px] leading-[1.6] ${luce ? "pt-[8px]" : ""}`} style={{ color: MUTE }}>
              {m.date}
            </span>
            <span className="min-w-0">
              <Ext href={m.url} className={luce ? "-my-[8px] inline-block py-[16px] text-[#E8EAEA]" : "inline-block py-1 text-[#E8EAEA]"}>
                {m.title}
              </Ext>
              {l && (
                <span className="ml-2 font-mono text-[12px]" style={{ color: l.c }}>
                  {l.t}
                </span>
              )}
              {m.soWhat && <span className="block text-[13px] leading-[1.45] text-[#A9B1B5]">So what: {m.soWhat}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ─── 1. The war table (3D) ─── */

export function WarRoom({ rivalsBelow = false }: { rivalsBelow?: boolean } = {}) {
  const moves = useContext(MovesCtx);
  const luce = useContext(LuceCtx);
  const bold = useContext(LuceBoldCtx);
  const phys = useContext(LucePhysCtx);
  const rivals = useRivals();
  const MOVES_BY_RIVAL = moves.byRival;
  const [gl, setGl] = useState<boolean | null>(null);
  const [sel, setSel] = useState<FxRival>("Peec AI");
  const [sensor, setSensor] = useState<Sensor>("normal");
  const [clock, setClock] = useState("");
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    const t = () => setClock(new Date().toISOString().slice(11, 19) + " UTC");
    t();
    const id = window.setInterval(t, 1000);
    return () => window.clearInterval(id);
  }, []);
  const SENSORS: { k: Sensor; t: string }[] = [
    { k: "normal", t: "Normal" },
    { k: "night", t: "Night vision" },
    { k: "thermal", t: "Thermal" },
  ];
  const hud = sensor === "night" ? "#9CFFB3" : sensor === "thermal" ? "#FFD166" : "#C9CFD2";
  useEffect(() => setGl(hasWebGL()), []);
  const sources = Array.from(new Map(PROFILE.competitors.map((c) => [c.foundAt, c.url])).entries());
  if (gl === false) return <CompetitorMap />;
  // the rival toggles; v15 shows them under the READ / FOR YOU / ACT strip (owner, 2 Nov)
  const rivalsBlock = phys ? (
        <div className="border-t px-3 py-4" style={{ borderColor: "#17181A" }}>
          <p className="mb-3 text-center font-mono text-[12px]" style={{ color: "#8A9095" }}>
            Rivals you watch. Flip one off and its tower goes dark.
          </p>
          <div data-3d="panel" className="mx-auto grid max-w-[520px] grid-cols-3 justify-items-center gap-y-4 rounded-[22px] px-2 py-4 sm:grid-cols-6">
            {FX_RIVALS.map((r) => {
              const n = MOVES_BY_RIVAL[r].length;
              return (
                <LeverToggle
                  key={r}
                  on={!rivals.off.has(r)}
                  onChange={() => rivals.toggle(r)}
                  label={r.split(" ")[0].replace(".AI", "")}
                  sub={`${n} move${n === 1 ? "" : "s"}`}
                  color={r === "Peec AI" ? RED : r === "Profound" ? AMBER : "#FFFFFF"}
                />
              );
            })}
          </div>
        </div>
  ) : null;
  const panel = (
    <div className={luce ? "overflow-hidden rounded-[20px] bg-[#050505]" : "overflow-hidden rounded-xl border bg-[#07090A]"} style={luce ? { boxShadow: "inset 0 0 0 1px #17181A" } : { borderColor: LINE }}>
      <div className="flex flex-col gap-0.5 border-b px-4 py-2.5 font-mono text-[12px] sm:flex-row sm:items-center sm:justify-between sm:gap-3" style={{ borderColor: LINE, color: MUTE }}>
        <span className="whitespace-nowrap">
          <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: RED }} />
          pokpok.ai and its rivals
        </span>
        <span>15 Sep to 31 Oct 2026</span>
      </div>
      {bold ? null : luce ? (
        <div className="flex justify-center border-b px-3 py-3" style={{ borderColor: "#17181A" }}>
          <div role="group" aria-label="Sensor" className="grid w-full max-w-[420px] grid-cols-3 rounded-full p-1 font-mono text-[12.5px]" style={{ background: "#141517", boxShadow: "inset 0 0 0 1px #24262A" }}>
            {SENSORS.map((x) => (
              <button
                key={x.k}
                type="button"
                aria-pressed={sensor === x.k}
                onClick={() => setSensor(x.k)}
                className="min-h-11 whitespace-nowrap rounded-full px-1 text-[12px] transition-colors"
                style={{
                  color: sensor === x.k ? (x.k === "night" ? "#9CFFB3" : x.k === "thermal" ? "#FFD166" : "#FFFFFF") : "#7A8085",
                  background: sensor === x.k ? "linear-gradient(180deg,#34363A,#232528)" : "transparent",
                  boxShadow: sensor === x.k ? "0 2px 6px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.08)" : "none",
                }}
              >
                {x.t}
              </button>
            ))}
          </div>
        </div>
      ) : (
      <div role="group" aria-label="Sensor" className="grid grid-cols-3 border-b font-mono text-[12.5px]" style={{ borderColor: LINE }}>
        {SENSORS.map((x, i) => (
          <button
            key={x.k}
            type="button"
            aria-pressed={sensor === x.k}
            onClick={() => setSensor(x.k)}
            className={`min-h-11 px-2 transition-colors ${i ? "border-l" : ""}`}
            style={{
              borderColor: LINE,
              color: sensor === x.k ? "#050607" : "#C9CFD2",
              background: sensor === x.k ? (x.k === "night" ? "#7CFF9B" : x.k === "thermal" ? "#FFB224" : "#E8EAEA") : "transparent",
            }}
          >
            {x.t}
          </button>
        ))}
      </div>
      )}
      <div
        className="nb-war relative h-[330px] md:h-[400px]"
        style={{
          background:
            sensor === "night"
              ? "radial-gradient(ellipse at 50% 60%, #06240F 0%, #010A04 70%)"
              : sensor === "thermal"
                ? "radial-gradient(ellipse at 50% 60%, #0B0B4A 0%, #020214 70%)"
                : "radial-gradient(ellipse at 50% 60%, #0D1A14 0%, #07090A 65%)",
        }}
      >
        {gl && (
          <Guard fallback={<CompetitorMap />}>
            <Suspense fallback={<div className="grid h-full place-items-center font-mono text-[12px]" style={{ color: MUTE }}>loading the map…</div>}>
              <WarTable selected={sel} tracking onSelect={setSel} sensor={sensor} byRival={MOVES_BY_RIVAL} big={luce} off={phys ? rivals.off : undefined} />
            </Suspense>
          </Guard>
        )}
        {bold && flash > 0 && (
          <motion.div
            key={flash}
            aria-hidden
            className="pointer-events-none absolute inset-0 z-10"
            initial={{ boxShadow: "inset 0 0 0 3px rgba(255,77,79,1), inset 0 0 80px rgba(255,77,79,.45)" }}
            animate={{ boxShadow: "inset 0 0 0 0px rgba(255,77,79,0), inset 0 0 0px rgba(255,77,79,0)" }}
            transition={{ duration: 1.6, ease: "easeOut" }}
          />
        )}
        {sensor !== "normal" && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px), radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)",
            }}
          />
        )}
        <div className={`pointer-events-none absolute left-3 right-3 top-2 flex justify-between font-mono ${luce ? "text-[12px]" : "text-[11px]"}`} style={{ color: hud }}>
          <span>sensor: {SENSORS.find((x) => x.k === sensor)!.t.toLowerCase()}</span>
          <span>{clock}</span>
        </div>
        <div className={`pointer-events-none absolute bottom-2 left-3 right-3 flex flex-col gap-0.5 font-mono leading-snug ${luce ? "text-[12px]" : "text-[11px]"}`} style={{ color: hud }}>
          <span>tracking: {sel}</span>
          <span style={{ opacity: 0.75 }}>{sensor === "thermal" ? "Hotter = more moves." : "Tower height = moves we read."} Tap a tower.</span>
        </div>
      </div>
      {bold && (
        <div role="group" aria-label="Sensor" className="flex justify-center gap-6 border-t px-3 py-4 sm:gap-10" style={{ borderColor: "#17181A" }}>
          {SENSORS.map((x) => {
            const on = sensor === x.k;
            const c = x.k === "night" ? "#7CFF9B" : x.k === "thermal" ? "#FFB224" : "#FFFFFF";
            return (
              <button key={x.k} type="button" aria-pressed={on} onClick={() => setSensor(x.k)} className="flex flex-col items-center gap-2 font-mono text-[12px]">
                <span data-l="glass" data-3d="glass" data-on={on ? "1" : "0"} data-color={c} className="grid h-[60px] w-[60px] place-items-center" style={on ? { outline: `2px solid ${c}`, outlineOffset: "3px" } : undefined}>
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke={on || phys ? c : "#8A9095"} strokeWidth="1.8" opacity={on || !phys ? 1 : 0.6} aria-hidden>
                    {x.k === "normal" && (<><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>)}
                    {x.k === "night" && <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />}
                    {x.k === "thermal" && <path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z" />}
                  </svg>
                </span>
                <span style={{ color: on ? c : "#8A9095" }}>{x.t}</span>
              </button>
            );
          })}
        </div>
      )}
      {!rivalsBelow && rivalsBlock}
      {bold && (
        <div className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:gap-4 md:px-5" style={{ borderColor: "#17181A" }}>
          {phys ? (
            <SosCapsule label="Code red: show Peec AI on the radar" onPress={() => {
                if (rivals.off.has("Peec AI")) rivals.toggle("Peec AI");
                setSel("Peec AI");
                setSensor("normal");
                setFlash((n) => n + 1);
              }}>
              CODE RED
            </SosCapsule>
          ) : (
          <button
            type="button"
            onClick={() => {
              setSel("Peec AI");
              setSensor("normal");
              setFlash((n) => n + 1);
            }}
            aria-label="Code red: show Peec AI on the radar"
            className="nb-sos relative inline-flex min-h-[52px] shrink-0 items-center gap-3 self-start rounded-full px-5 font-mono text-[13px] font-semibold tracking-[0.08em] text-white"
            style={{ background: "radial-gradient(circle at 50% 30%,#FF6B6D 0%,#D11F24 55%,#7A0B0E 100%)", boxShadow: "0 0 0 1px #3A0A0C,0 0 0 6px #161719,0 0 0 7px #34363A,0 0 22px rgba(255,77,79,.45),inset 0 1px 0 rgba(255,255,255,.35)" }}
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
            </span>
            CODE RED
          </button>
          )}
          <p className="min-w-0 text-[15px] leading-[1.45] text-[#E8EAEA]">
            <a href="https://peec.ai/blog/introducing-brand-perception" target="_blank" rel="noreferrer" className="-my-[14px] inline-block py-[14px] font-mono text-[12.5px] underline underline-offset-4" style={{ color: RED }}>16 Sep, Peec blog</a>{" "}
            Peec AI started selling “brand perception”, your main term.{" "}
            <a href="#nb-folder" className="-my-[14px] inline-block py-[14px] font-mono text-[12.5px] underline underline-offset-4" style={{ color: RED }}>
              Open the folder
            </a>
          </p>
        </div>
      )}
      <div className="border-t px-4 py-3" style={{ borderColor: LINE }}>
        <AnimatePresence mode="wait">
          <motion.div key={sel} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <p className="mb-2 font-mono text-[13px] font-medium" style={{ color: sel === "Peec AI" ? RED : sel === "Profound" ? AMBER : "#E8EAEA" }}>
              {sel}: {MOVES_BY_RIVAL[sel].length} move{MOVES_BY_RIVAL[sel].length === 1 ? "" : "s"}
            </p>
            <MoveList items={MOVES_BY_RIVAL[sel]} empty="Quiet. We read no moves from it between 15 Sep and 31 Oct." />
          </motion.div>
        </AnimatePresence>
      </div>
      {bold ? (
        <div className="grid grid-cols-1 gap-4 border-t px-4 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center md:px-5" style={{ borderColor: "#17181A" }}>
          <div className="grid grid-cols-3 gap-2">
            {[
              { n: moves.read, t: "rival moves read", tag: "READ", c: LGREEN },
              { n: moves.matter, t: "matter to you", tag: "FOR YOU", c: LYELLOW },
              { n: moves.act, t: "need your move", tag: "ACT", c: RED },
            ].map((x) => (
              <div key={x.t} className="flex min-w-0 flex-col items-start gap-1.5">
                <LTag color={x.c}>{x.tag}</LTag>
                <p className="text-[34px] font-light leading-none tracking-[-0.02em] md:text-[38px]" style={{ color: x.tag === "ACT" ? RED : "#FFFFFF" }}>
                  <Count from={0} to={x.n} />
                </p>
                <p className="text-[12.5px] leading-tight text-[#A9B1B5]">{x.t}</p>
              </div>
            ))}
          </div>
          <LTrace values={WEEKS.map((_, i) => moves.run.filter((m) => weekOf(m) === i).length)} color="#E8EAEA" unit="moves a week" labels={["15 Sep", "now"]} />
        </div>
      ) : luce ? (
        <div className="grid grid-cols-3 gap-2 border-t px-4 py-4" style={{ borderColor: "#17181A" }}>
          {[
            { n: moves.read, t: "rival moves read", tag: "SCANNED", c: "#86D9A9" },
            { n: moves.matter, t: "matter to you", tag: "FOR YOU", c: "#E9D27A" },
            { n: moves.act, t: "need your move", tag: "ACT", c: RED },
          ].map((x) => (
            <div key={x.t} className="flex min-w-0 flex-col items-start gap-1.5">
              <span className="rounded-[3px] border px-1.5 font-mono text-[12px] leading-[1.6] tracking-[0.06em]" style={{ color: x.c, borderColor: x.c }}>
                {x.tag}
              </span>
              <p className="text-[34px] font-light leading-none tracking-[-0.02em] md:text-[40px]" style={{ color: x.tag === "ACT" ? RED : "#FFFFFF" }}>
                <Count from={0} to={x.n} />
              </p>
              <p className="text-[13px] leading-tight text-[#A9B1B5]">{x.t}</p>
            </div>
          ))}
        </div>
      ) : (
      <div className="grid grid-cols-3 border-t font-mono" style={{ borderColor: LINE }}>
        {[
          { n: moves.read, t: "rival moves read" },
          { n: moves.matter, t: "matter to you" },
          { n: moves.act, t: "need your move", c: RED },
        ].map((x, i) => (
          <div key={x.t} className={`px-3 py-3 md:px-4 ${i ? "border-l" : ""}`} style={{ borderColor: LINE }}>
            <p className="text-[26px] font-medium leading-none tracking-[-0.02em] md:text-[30px]" style={{ color: x.c ?? "#FFFFFF" }}>
              <Count from={0} to={x.n} />
            </p>
            <p className="mt-1.5 text-[13px] leading-tight text-[#C9CFD2]">{x.t}</p>
          </div>
        ))}
      </div>
      )}
      {rivalsBelow && rivalsBlock}
      <p className={`border-t px-4 py-2.5 font-mono leading-[1.6] ${luce ? "text-[12px]" : "text-[11.5px]"}`} style={{ borderColor: luce ? "#17181A" : LINE, color: MUTE }}>
        Each rival was found by a live web search, on these public lists of AI visibility tools:{" "}
        {sources.map(([host, url], i) => (
          <span key={host}>
            <Ext href={url} className={luce ? "-my-[14px] inline-block py-[14px]" : ""}>{host}</Ext>
            {i < sources.length - 1 ? ", " : ""}
          </span>
        ))}
      </p>
    </div>
  );
  if (!luce) return panel;
  if (bold)
    return (
      <div data-l="bezel" className="overflow-hidden">
        <Maybe3D>{panel}</Maybe3D>
      </div>
    );
  return (
    <div className="rounded-[26px] p-[6px]" style={{ background: "linear-gradient(180deg,#2A2B2E,#141517 45%,#0B0B0C)", boxShadow: "0 24px 60px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.08)" }}>
      {panel}
    </div>
  );
}

/* ─── 2. The x-ray hunt ─── */

const LENS = 62;

function PostText({ xray }: { xray: boolean }) {
  const s = BRIEF[0];
  const hit = xray
    ? { color: "#FFFFFF", background: RED, boxShadow: `0 0 18px ${RED}`, borderRadius: 3, padding: "0 4px" }
    : { padding: "0 4px" };
  return (
    <div className="flex flex-col gap-3 px-5 py-5">
      <p className="font-mono text-[12px]" style={{ color: xray ? "#2F8F5C" : "#6B6B6B" }}>
        peec.ai/blog, {s.date}
      </p>
      <p data-target={xray ? undefined : ""} className="text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] md:text-[30px]" style={{ color: xray ? "#3DD68C" : "#171717" }}>
        Introducing{" "}
        <span
          className={xray ? "" : "nb-hint"}
          style={xray ? hit : { padding: "0 4px", textDecoration: `underline wavy ${RED}`, textUnderlineOffset: 6, textDecorationThickness: 2 }}
        >
          brand perception
        </span>
      </p>
      <p className="font-mono text-[12.5px] leading-[1.5]" style={{ color: xray ? RED : "transparent" }}>
        ↑ your main difference: Brand Perception Truth
      </p>
      <p className="text-[16px] leading-[1.5]" style={{ color: xray ? "#2F8F5C" : "#3D3D3D" }}>
        “{s.quote}”
      </p>
    </div>
  );
}

export function XRayHunt({ embedded = false, onFound }: { embedded?: boolean; onFound?: () => void } = {}) {
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { margin: "-80px" });
  const reduce = useReducedMotion();
  const [lens, setLens] = useState({ x: 70, y: 80 });
  const [touched, setTouched] = useState(false);
  const [found, setFound] = useState(false);
  const coarse = useMemo(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches, []);

  // Idle sweep so the lens is visible before anyone touches it.
  useEffect(() => {
    if (!inView || touched || found || reduce) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const el = box.current;
      if (el) {
        const k = (t - t0) / 1000;
        const w = el.clientWidth;
        const hh = el.clientHeight;
        setLens({ x: Math.min(w - LENS, Math.max(LENS, w * (0.5 + 0.38 * Math.sin(k * 0.9)))), y: Math.min(hh - LENS, Math.max(LENS, 70 + 55 * Math.sin(k * 1.7))) });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, touched, found, reduce]);

  // Nothing may depend on a tap: if nobody finds it, the lens finds it by itself.
  useEffect(() => {
    if (!embedded || !inView || found) return;
    const t = setTimeout(() => setFound(true), touched ? 9000 : 6000);
    return () => clearTimeout(t);
  }, [embedded, inView, found, touched]);

  useEffect(() => {
    if (found) onFound?.();
  }, [found, onFound]);

  const aim = (clientX: number, clientY: number) => {
    const el = box.current;
    if (!el || found) return;
    const r = el.getBoundingClientRect();
    const x = clientX - r.left;
    const y = clientY - r.top;
    setTouched(true);
    setLens({ x, y });
    const target = el.querySelector("[data-target]")?.getBoundingClientRect();
    if (target && clientX > target.left - 14 && clientX < target.right + 14 && clientY > target.top - 14 && clientY < target.bottom + 14) {
      setFound(true);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {!embedded && <div className="flex items-baseline justify-between gap-3">
        <p className="font-mono text-[13px] text-white">X-ray a rival's post</p>
        <p className="font-mono text-[12px]" style={{ color: found ? RED : MUTE }}>
          {found ? "threat found: 1 of 1" : "threats found: 0 of 1"}
        </p>
      </div>}
      <div
        ref={box}
        className="relative cursor-crosshair select-none overflow-hidden rounded-md"
        style={{ touchAction: "pan-y" }}
        onPointerMove={(e) => e.pointerType === "mouse" && aim(e.clientX, e.clientY)}
        onPointerDown={(e) => aim(e.clientX, e.clientY)}
      >
        <div className="bg-[#EDEAE3]">
          <PostText xray={false} />
        </div>
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: "repeating-linear-gradient(0deg, #04140C 0px, #04140C 2px, #061B11 2px, #061B11 4px)",
            clipPath: found ? "circle(150% at 50% 50%)" : `circle(${LENS}px at ${lens.x}px ${lens.y}px)`,
            transition: found ? "clip-path 0.6s ease-out" : "none",
          }}
        >
          <PostText xray />
        </div>
        {!found && (
          <div
            aria-hidden
            className="pointer-events-none absolute rounded-full border-2"
            style={{ width: LENS * 2, height: LENS * 2, left: lens.x - LENS, top: lens.y - LENS, borderColor: "#3DD68C", boxShadow: "0 0 24px rgba(61,214,140,0.45)" }}
          />
        )}
        {found && !embedded && (
          <motion.span
            initial={{ scale: 2.4, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: -8 }}
            transition={{ type: "spring", stiffness: 300, damping: 14 }}
            className="pointer-events-none absolute right-3 top-3 rounded-[3px] border-[3px] px-2 py-0.5 font-mono text-[16px] font-medium uppercase tracking-[0.14em]"
            style={{ color: RED, borderColor: RED, background: "rgba(4,20,12,0.85)" }}
          >
            Code red
          </motion.span>
        )}
      </div>
      {!embedded && <p className="text-[14px] leading-[1.5]" style={{ color: found ? "#E8EAEA" : MUTE }}>
        {found
          ? "Found it. Peec now uses your main difference. Nubble catches this the day it is published, and the folder below is what lands on your desk."
          : coarse
            ? "Tap the headline to x-ray it. Nubble reads every rival post like this."
            : "Move the lens over the headline. Nubble reads every rival post like this."}
      </p>}
    </div>
  );
}

/* ─── 3. The heat map: every move, week by week ─── */

/** v17: a tap on a square locks on like a radar target, lights its row and week, and opens the week like a folder. */
export const HeatFxCtx = createContext(false);

export function Heatmap() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const { run, byRival: MOVES_BY_RIVAL, weeks } = useContext(MovesCtx);
  const phys = useContext(LucePhysCtx);
  const rivals = useRivals();
  const [sel, setSel] = useState<{ r: FxRival; w: number }>({ r: "Peec AI", w: 0 });
  const fx = useContext(HeatFxCtx);
  const [taps, setTaps] = useState(0);
  const detail = useRef<HTMLDivElement>(null);
  const pick = (r: FxRival, w: number) => {
    setSel({ r, w });
    if (!fx) return;
    setTaps((n) => n + 1);
    try { navigator.vibrate?.(8); } catch { /* not on iPhone */ }
    // keep the opened week in sight on a phone
    requestAnimationFrame(() => {
      const el = detail.current;
      if (!el) return;
      const b = el.getBoundingClientRect();
      if (b.top > window.innerHeight - 120) window.scrollBy({ top: b.top - window.innerHeight + Math.min(b.height, 260) + 24, behavior: reduce ? "auto" : "smooth" });
    });
  };
  const grid = useMemo(() => {
    const g: Record<string, RunItem[]> = {};
    run.forEach((m) => {
      const r = rivalOf(m);
      if (!r) return;
      const k = `${r}|${weekOf(m, weeks)}`;
      (g[k] ??= []).push(m);
    });
    return g;
  }, [run, weeks]);
  const cellColor = (items: RunItem[]) => {
    if (!items.length) return { background: "#0C1113", border: `1px solid ${LINE}` };
    if (items.some((m) => m.kept === "code-red")) return { background: RED, boxShadow: `0 0 14px ${RED}88` };
    if (items.some((m) => m.kept === "weakened")) return { background: ORANGE, boxShadow: `0 0 12px ${ORANGE}66` };
    return { background: "#C98A1C" };
  };
  const ledOf = (items: RunItem[]) => (!items.length ? null : items.some((m) => m.kept === "code-red") ? RED : items.some((m) => m.kept === "weakened") ? ORANGE : "#E0A43A");
  const picked = grid[`${sel.r}|${sel.w}`] ?? [];
  const selLed = ledOf(picked) ?? "#E8EAEA";
  return (
    <div ref={ref} data-l="glasscard" className="rounded-xl border bg-[#07090A] p-3 md:p-6" style={{ borderColor: LINE }}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono text-[13px] text-white">Every move, week by week. Tap a square.</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]" style={{ color: MUTE }}>
          <span className="inline-flex items-center gap-1.5"><i className={`inline-block h-2.5 w-2.5 ${phys ? "rounded-full" : "rounded-sm"}`} style={{ background: RED, boxShadow: phys ? `0 0 8px ${RED}` : undefined }} />copied you</span>
          <span className="inline-flex items-center gap-1.5"><i className={`inline-block h-2.5 w-2.5 ${phys ? "rounded-full" : "rounded-sm"}`} style={{ background: ORANGE, boxShadow: phys ? `0 0 8px ${ORANGE}` : undefined }} />weakened a claim</span>
          <span className="inline-flex items-center gap-1.5"><i className={`inline-block h-2.5 w-2.5 ${phys ? "rounded-full" : "rounded-sm"}`} style={{ background: "#C98A1C", boxShadow: phys ? `0 0 8px ${"#C98A1C"}` : undefined }} />other</span>
        </p>
      </div>
      <div className="grid gap-[3px] md:max-w-[620px] md:gap-1.5" style={{ gridTemplateColumns: `54px repeat(${weeks.length}, minmax(0, 1fr)) 22px` }}>
        <span />
        {weeks.map((w, wi) => (
          <span key={w.label} className="text-center font-mono text-[10px] leading-tight transition-colors duration-300 md:text-[11px]" style={{ color: fx && wi === sel.w ? "#FFFFFF" : MUTE, textShadow: fx && wi === sel.w ? `0 0 10px ${selLed}` : undefined }}>
            {w.label.split(" ")[0]}
            <br />
            {w.label.split(" ")[1]}
          </span>
        ))}
        <span className="text-center font-mono text-[10px] leading-tight md:text-[11px]" style={{ color: MUTE }}>
          all
        </span>
        {FX_RIVALS.map((r, ri) => (
          <div key={r} className="contents">
            <span className="truncate self-center font-mono text-[11.5px] transition-all duration-300 md:text-[13px]" style={{ color: fx && r === sel.r ? "#FFFFFF" : r === "Peec AI" ? RED : "#C9CFD2", opacity: phys && rivals.off.has(r) ? 0.3 : 1 }} title={r}>
              {r.split(" ")[0].replace(".AI", "")}
            </span>
            {weeks.map((_, wi) => {
              const items = grid[`${r}|${wi}`] ?? [];
              const on = sel.r === r && sel.w === wi;
              return (
                <motion.button
                  key={wi}
                  type="button"
                  aria-label={`${r}, week of ${weeks[wi].label}: ${items.length} moves`}
                  onClick={() => pick(r, wi)}
                  whileTap={fx ? { scale: 0.86 } : undefined}
                  initial={false}
                  animate={inView || reduce ? { opacity: phys && rivals.off.has(r) ? 0.3 : 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
                  transition={{ delay: reduce ? 0 : (wi * 6 + ri) * 0.025, duration: 0.25 }}
                  data-3d={phys ? "key" : undefined}
                  data-color={phys ? ledOf(items) ?? "" : undefined}
                  data-on={on ? "1" : "0"}
                  data-dim={fx && !on ? "1" : undefined}
                  data-tap={fx && on ? String(taps) : undefined}
                  className="relative aspect-square min-h-[40px] w-full rounded-[4px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                  style={phys ? glassKey(ledOf(items), on) : { ...cellColor(items), outline: on ? "2px solid #FFFFFF" : undefined, outlineOffset: 1 }}
                >
                  {fx && on && (
                    <motion.span layoutId="heat-lock" aria-hidden className="pointer-events-none absolute -inset-[5px] block" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 34 }}>
                      {(["left-0 top-0 border-l-2 border-t-2 rounded-tl-[7px]", "right-0 top-0 border-r-2 border-t-2 rounded-tr-[7px]", "left-0 bottom-0 border-l-2 border-b-2 rounded-bl-[7px]", "right-0 bottom-0 border-r-2 border-b-2 rounded-br-[7px]"] as const).map((c) => (
                        <i key={c} className={`absolute block h-[11px] w-[11px] ${c}`} style={{ borderColor: selLed, filter: `drop-shadow(0 0 4px ${selLed})` }} />
                      ))}
                    </motion.span>
                  )}
                  {items.length > 1 && <span className={`font-mono text-[11px] font-medium ${phys ? "text-white" : "text-black"}`} style={phys ? { textShadow: "0 0 4px #000, 0 0 2px #000" } : undefined}>{items.length}</span>}
                </motion.button>
              );
            })}
            <span className="self-center text-center font-mono text-[12px] text-white" style={{ opacity: phys && rivals.off.has(r) ? 0.3 : 1 }}>{MOVES_BY_RIVAL[r].length}</span>
          </div>
        ))}
      </div>
      {fx ? (
        <div ref={detail} className="relative mt-4 min-h-[118px] overflow-hidden border-t pt-3" style={{ borderColor: LINE }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${sel.r}|${sel.w}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
              className="relative rounded-[6px] border-l-2 pl-3"
              style={{ borderColor: selLed }}
            >
              {!reduce && (
                <motion.i
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 block h-[2px]"
                  style={{ background: `linear-gradient(90deg, transparent, ${selLed}, transparent)`, boxShadow: `0 0 12px ${selLed}` }}
                  initial={{ top: 0, opacity: 1 }}
                  animate={{ top: "100%", opacity: 0 }}
                  transition={{ duration: 0.55, ease: "easeOut" }}
                />
              )}
              <p className="mb-2 flex items-center justify-between gap-3 font-mono text-[12px]">
                <span className="inline-flex items-center gap-2 text-white">
                  <motion.i className="inline-block h-2 w-2 rounded-full" style={{ background: selLed, boxShadow: `0 0 8px ${selLed}` }} animate={reduce ? undefined : { opacity: [1, 0.35, 1] }} transition={{ duration: 1.4, repeat: Infinity }} />
                  {sel.r}, week of {weeks[sel.w].label}
                </span>
                <span style={{ color: picked.length ? selLed : MUTE }}>{picked.length === 1 ? "1 move" : `${picked.length} moves`}</span>
              </p>
              <MoveList items={picked} empty={`No moves from ${sel.r} that week.`} />
            </motion.div>
          </AnimatePresence>
        </div>
      ) : (
      <div className="mt-4 border-t pt-3" style={{ borderColor: LINE }}>
        <p className="mb-2 font-mono text-[12px]" style={{ color: MUTE }}>
          {sel.r}, week of {weeks[sel.w].label}
        </p>
        <MoveList items={picked} empty={`No moves from ${sel.r} that week.`} />
      </div>
      )}
    </div>
  );
}

/* ─── v19: the war room as its own section, map on one half, the tapped rival's folder on the other ─── */

const SEVERITY = { "code-red": 3, weakened: 2, "worth-knowing": 1 } as const;
const STATUS = {
  "code-red": { t: "CODE RED", c: RED },
  weakened: { t: "WEAKENED A CLAIM", c: ORANGE },
  "worth-knowing": { t: "WORTH KNOWING", c: AMBER },
} as const;

/* Flat radar seen from above (owner, 2 Nov: "no pseudo 3D, from top, larger targets when larger risks").
   Risk uses the same points as the pressure gauge: copied your main claim 80, weakened a claim 20,
   worth knowing 5, capped at 100. Target size grows with risk. */
const RISK_POINTS = { "code-red": 80, weakened: 20, "worth-knowing": 5 } as const;
export function riskOf(items: RunItem[]) {
  return Math.min(100, items.reduce((a, m) => a + (m.kept ? RISK_POINTS[m.kept as keyof typeof RISK_POINTS] ?? 0 : 0), 0));
}
/* Owner, 30 Nov 2026: "who is more dangerous should be presented closer to us (to the center)".
   On: distance from YOU follows risk (risk 100 next to YOU, risk 0 on the outer ring). Off keeps the old pages as they were. */
export const RadarDangerCtx = createContext(false);
function RadarTop({ byRival, selected, onSelect, off, sensor }: { byRival: Record<FxRival, RunItem[]>; selected: FxRival; onSelect: (r: FxRival) => void; off: ReadonlySet<string>; sensor: Sensor }) {
  const reduce = useReducedMotion();
  const danger = useContext(RadarDangerCtx);
  const C = 300;
  const tone = (risk: number) => {
    if (sensor === "night") return risk >= 80 ? "#C8FFD4" : risk >= 20 ? "#7CFF9B" : risk > 0 ? "#3FBF66" : "#1F6B36";
    if (sensor === "thermal") return risk >= 80 ? "#FFF3B0" : risk >= 20 ? "#FFB224" : risk > 0 ? "#E0442B" : "#3B3BC4";
    return risk >= 80 ? RED : risk >= 20 ? "#FF8B3E" : risk > 0 ? "#E9D27A" : "#8A9095";
  };
  const grid = sensor === "night" ? "#1E5A2E" : sensor === "thermal" ? "#2A2A7A" : "#24302A";
  // long names sit on the right so their labels have room
  const ANG: Record<string, number> = { "Peec AI": -90, Profound: -30, "Ahrefs Brand Radar": 30, "Otterly.AI": 90, "Scrunch AI": 150, Semrush: 210 };
  // danger mode: the riskiest sits on top; the three riskiest are spread 120 degrees apart so big targets never touch
  const rank = [...FX_RIVALS].sort((a, b) => riskOf(byRival[b]) - riskOf(byRival[a]));
  const DANGER_ANG = [-90, 30, 150, -30, 210, 90];
  const pts = FX_RIVALS.map((r, i) => {
    const a = (((danger ? DANGER_ANG[rank.indexOf(r)] : ANG[r]) ?? i * 60) * Math.PI) / 180;
    const risk = riskOf(byRival[r]);
    const k = Math.sqrt(risk / 100);
    const R = danger ? 262 - 142 * k : 190;
    const size = risk > 0 ? (danger ? 12 + 34 * k : 16 + 54 * k) : 9;
    return { r, risk, n: byRival[r].length, x: C + Math.cos(a) * R, y: C + Math.sin(a) * R, size, right: Math.cos(a) >= -0.01 };
  });
  const sel = pts.find((p) => p.r === selected)!;
  return (
    <svg viewBox="-80 -10 760 620" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Radar of rivals seen from above">
      <defs>
        <radialGradient id="nb-sweep" cx="0" cy="0" r="1">
          <stop offset="0" stopColor={sensor === "thermal" ? "#FFB224" : "#7CFF9B"} stopOpacity="0.22" />
          <stop offset="1" stopColor={sensor === "thermal" ? "#FFB224" : "#7CFF9B"} stopOpacity="0" />
        </radialGradient>
      </defs>
      {[80, 160, 240, 290].map((r) => (
        <circle key={r} cx={C} cy={C} r={r} fill="none" stroke={grid} strokeWidth={r === 290 ? 1.5 : 1} />
      ))}
      <line x1={C - 290} y1={C} x2={C + 290} y2={C} stroke={grid} />
      <line x1={C} y1={C - 290} x2={C} y2={C + 290} stroke={grid} />
      {Array.from({ length: 72 }, (_, i) => {
        const a = (i * 5 * Math.PI) / 180;
        const l = i % 6 === 0 ? 10 : 5;
        return <line key={i} x1={C + Math.cos(a) * 290} y1={C + Math.sin(a) * 290} x2={C + Math.cos(a) * (290 - l)} y2={C + Math.sin(a) * (290 - l)} stroke={grid} />;
      })}
      {!reduce && (
        <g style={{ transformOrigin: "300px 300px", animation: "nb-radar-spin 6s linear infinite" }}>
          <path d={`M${C},${C} L${C + 290},${C} A290,290 0 0,0 ${C + 290 * Math.cos(-0.6)},${C + 290 * Math.sin(-0.6)} Z`} fill="url(#nb-sweep)" />
          <line x1={C} y1={C} x2={C + 290} y2={C} stroke={sensor === "thermal" ? "#FFB224" : "#7CFF9B"} strokeOpacity="0.5" />
        </g>
      )}
      {!off.has(selected) && (
        <line x1={C} y1={C} x2={sel.x} y2={sel.y} stroke={tone(sel.risk)} strokeWidth="1.5" strokeDasharray="5 6" opacity="0.8" />
      )}
      <rect x={C - 7} y={C - 7} width="14" height="14" transform={`rotate(45 ${C} ${C})`} fill="#FFFFFF" />
      <text x={C} y={C + 30} textAnchor="middle" className="font-mono" fontSize="18" fontWeight="600" fill="#FFFFFF">YOU</text>
      {pts.map((p) => {
        const isOff = off.has(p.r);
        const c = isOff ? "#3A3F42" : tone(p.risk);
        const on = p.r === selected;
        // a long name goes under its target so it never runs off the radar
        const below = p.r.length > 12;
        // under danger mode a long name below the centre goes above its target, clear of the rival at the bottom
        const up = below && danger && p.y > C;
        // danger mode: a target straight above or below YOU takes its label centred over or under it
        const axis = danger && Math.abs(p.x - C) < 1;
        const lx = below || axis ? p.x : p.right ? p.x + p.size + 12 : p.x - p.size - 12;
        const anchor = below || axis ? "middle" : p.right ? "start" : "end";
        const ly = axis ? (p.y < C ? p.y - p.size - 40 : p.y + p.size + 26) : up ? p.y - p.size - 38 : below ? p.y + p.size + 24 : p.y > C + 150 ? p.y - 6 : p.y - 4;
        return (
          <g key={p.r} role="button" tabIndex={0} aria-label={`${p.r}, risk ${p.risk}, ${p.n} moves`} onClick={() => onSelect(p.r)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(p.r)} style={{ cursor: "pointer", outline: "none" }} opacity={isOff ? 0.45 : 1}>
            <circle cx={p.x} cy={p.y} r={p.size + 16} fill="transparent" />
            {!isOff && p.risk >= 80 && !reduce && (
              <circle cx={p.x} cy={p.y} r={p.size} fill="none" stroke={c} strokeWidth="2" style={{ transformOrigin: `${p.x}px ${p.y}px`, animation: "nb-radar-ping 1.8s ease-out infinite" }} />
            )}
            <circle cx={p.x} cy={p.y} r={p.size} fill={c} fillOpacity={isOff ? 0.08 : 0.18} stroke={c} strokeWidth={on ? 3 : 2} />
            <circle cx={p.x} cy={p.y} r={Math.max(4, p.size * 0.45)} fill="none" stroke={c} strokeOpacity="0.7" />
            <circle cx={p.x} cy={p.y} r="3.5" fill={c} />
            {on && (
              <g stroke="#FFFFFF" strokeWidth="2.5" fill="none">
                {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => {
                  const e = p.size + 9, k = 10;
                  const x = p.x + sx * e, y = p.y + sy * e;
                  return <path key={`${sx}${sy}`} d={`M${x},${y - sy * k} L${x},${y} L${x - sx * k},${y}`} />;
                })}
              </g>
            )}
            <text x={lx} y={ly} textAnchor={anchor} className="font-mono" fontSize="21" fontWeight={on ? 700 : 500} fill={isOff ? "#5A6065" : on ? "#FFFFFF" : c}>{p.r}</text>
            <text x={lx} y={ly + 24} textAnchor={anchor} className="font-mono" fontSize="17" fill={isOff ? "#5A6065" : "#A9B1B5"}>
              {isOff ? "off" : `risk ${p.risk}, ${p.n} move${p.n === 1 ? "" : "s"}`}
            </text>
          </g>
        );
      })}
      <style>{`@keyframes nb-radar-spin{to{transform:rotate(360deg)}}@keyframes nb-radar-ping{from{transform:scale(1);opacity:.8}to{transform:scale(1.7);opacity:0}}`}</style>
    </svg>
  );
}

export function WarSplit({ flat = false, noSensors = false, noOutline = false, selected, onSelect }: { flat?: boolean; noSensors?: boolean; noOutline?: boolean; selected?: FxRival; onSelect?: (r: FxRival) => void } = {}) {
  const danger = useContext(RadarDangerCtx);
  const moves = useContext(MovesCtx);
  const weeks = moves.weeks;
  const [p0, p1] = moves.period.split(" to ");
  const phys = useContext(LucePhysCtx);
  const rivals = useRivals();
  const reduce = useReducedMotion();
  const byRival = moves.byRival;
  const [gl, setGl] = useState<boolean | null>(null);
  const [ownSel, setOwnSel] = useState<FxRival>("Peec AI");
  // the dashboard drives the lock from outside (tap a news card, the radar locks on that rival)
  const sel = selected ?? ownSel;
  const setSel = (r: FxRival) => (onSelect ? onSelect(r) : setOwnSel(r));
  // everything the old control panel had stays here (owner, 2 Nov): sensors, clock, CODE RED, READ / FOR YOU / ACT
  const [sensor, setSensor] = useState<Sensor>("normal");
  const [clock, setClock] = useState("");
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    const t = () => setClock(new Date().toISOString().slice(11, 19) + " UTC");
    t();
    const id = window.setInterval(t, 1000);
    return () => window.clearInterval(id);
  }, []);
  const SENSORS: { k: Sensor; t: string }[] = [
    { k: "normal", t: "Normal" },
    { k: "night", t: "Night vision" },
    { k: "thermal", t: "Thermal" },
  ];
  const hud = sensor === "night" ? "#9CFFB3" : sensor === "thermal" ? "#FFD166" : "#C9CFD2";
  useEffect(() => setGl(hasWebGL()), []);
  const sources = Array.from(new Map(PROFILE.competitors.map((c) => [c.foundAt, c.url])).entries());
  const top = (r: FxRival) => byRival[r].filter((m) => m.kept).sort((a, b) => SEVERITY[b.kept!] - SEVERITY[a.kept!])[0];
  const hot = (r: FxRival) => byRival[r].some((m) => m.kept === "code-red" || m.kept === "weakened");
  const live = FX_RIVALS.filter((r) => !rivals.off.has(r));
  const read = live.reduce((a, r) => a + byRival[r].length, 0);
  const act = live.reduce((a, r) => a + byRival[r].filter((m) => m.kept === "code-red" || m.kept === "weakened").length, 0);
  const lead = top(sel);
  const story = lead ? BRIEF.find((b) => b.url === lead.url) : undefined;
  const status = lead ? STATUS[lead.kept!] : { t: "QUIET", c: "#A9B1B5" };
  const latest = [...byRival[sel]].reverse().slice(0, 5);
  const pick = (r: FxRival) => {
    if (rivals.off.has(r)) rivals.toggle(r);
    setSel(r);
  };

  const map = (
    <div className="nb-war relative h-[340px] overflow-hidden rounded-[18px] sm:h-[420px] lg:h-[460px]" style={{
        boxShadow: "inset 0 0 0 1px #17181A",
        background:
          sensor === "night"
            ? "radial-gradient(ellipse at 50% 60%, #06240F 0%, #010A04 70%)"
            : sensor === "thermal"
              ? "radial-gradient(ellipse at 50% 60%, #0B0B4A 0%, #020214 70%)"
              : "radial-gradient(ellipse at 50% 60%, #0D1A14 0%, #07090A 65%)",
      }}>
      {flat ? (
        <RadarTop byRival={byRival} selected={sel} onSelect={pick} off={rivals.off} sensor={sensor} />
      ) : gl ? (
        <Guard fallback={<CompetitorMap />}>
          <Suspense fallback={<div className="grid h-full place-items-center font-mono text-[12px]" style={{ color: MUTE }}>loading the map…</div>}>
            <WarTable selected={sel} tracking onSelect={pick} sensor={sensor} byRival={byRival} big off={phys ? rivals.off : undefined} />
          </Suspense>
        </Guard>
      ) : gl === false ? (
        <CompetitorMap />
      ) : null}
      {flash > 0 && (
        <motion.div
          key={flash}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10"
          initial={{ boxShadow: "inset 0 0 0 3px rgba(255,77,79,1), inset 0 0 80px rgba(255,77,79,.45)" }}
          animate={{ boxShadow: "inset 0 0 0 0px rgba(255,77,79,0), inset 0 0 0px rgba(255,77,79,0)" }}
          transition={{ duration: 1.6, ease: "easeOut" }}
        />
      )}
      {sensor !== "normal" && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px), radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)" }}
        />
      )}
      <div className="pointer-events-none absolute left-3 right-3 top-2.5 flex flex-col gap-0.5 font-mono text-[12px]" style={{ color: hud }}>
        <div className="flex justify-between">
          <span><span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: RED }} />pokpok.ai and its rivals</span>
          <span>{moves.period} 2026</span>
        </div>
        <div className="flex justify-between" style={{ opacity: 0.8 }}>
          <span>{noSensors ? "" : `sensor: ${SENSORS.find((x) => x.k === sensor)!.t.toLowerCase()}`}</span>
          <span>{clock}</span>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex flex-col gap-0.5 font-mono text-[12px] leading-snug" style={{ color: hud }}>
        <span>tracking: {sel}</span>
        <span style={{ opacity: 0.75 }}>{flat ? (danger ? "Closer to you and bigger = more dangerous. Tap a target." : "Bigger target = bigger risk. Tap a target.") : `${sensor === "thermal" ? "Hotter = more moves." : "Tower height = moves we read."} Tap a tower.`}</span>
      </div>
    </div>
  );

  const levers = phys ? (
    <div data-3d="panel" className="grid grid-cols-3 justify-items-center gap-y-4 rounded-[22px] px-2 py-4 sm:grid-cols-6">
      {FX_RIVALS.map((r) => {
        const n = byRival[r].length;
        const glow = hot(r) && !rivals.off.has(r);
        return (
          <div key={r} className="relative rounded-[18px] px-1" style={glow && !noOutline ? { boxShadow: `0 0 0 1.5px ${RED}, 0 0 18px ${RED}88` } : undefined}>
            {glow && !noOutline && !reduce && (
              <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-[18px]" style={{ boxShadow: `0 0 26px ${RED}` }} animate={{ opacity: [0.2, 0.75, 0.2] }} transition={{ duration: 1.8, repeat: Infinity }} />
            )}
            <LeverToggle on={!rivals.off.has(r)} onChange={() => rivals.toggle(r)} label={r.split(" ")[0].replace(".AI", "")} sub={`${n} move${n === 1 ? "" : "s"}`} color={glow ? RED : r === "Profound" ? AMBER : "#FFFFFF"} />
          </div>
        );
      })}
    </div>
  ) : null;

  const sensors = (
    <div role="group" aria-label="Sensor" className="flex justify-center gap-6 py-1 sm:gap-10">
      {SENSORS.map((x) => {
        const on = sensor === x.k;
        const c = x.k === "night" ? "#7CFF9B" : x.k === "thermal" ? "#FFB224" : "#FFFFFF";
        return (
          <button key={x.k} type="button" aria-pressed={on} onClick={() => setSensor(x.k)} className="flex flex-col items-center gap-2 font-mono text-[12px]">
            <span data-l="glass" data-3d="glass" data-on={on ? "1" : "0"} data-color={c} className="grid h-[60px] w-[60px] place-items-center" style={on ? { outline: `2px solid ${c}`, outlineOffset: "3px" } : undefined}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke={on || phys ? c : "#8A9095"} strokeWidth="1.8" opacity={on || !phys ? 1 : 0.6} aria-hidden>
                {x.k === "normal" && (<><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>)}
                {x.k === "night" && <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />}
                {x.k === "thermal" && <path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z" />}
              </svg>
            </span>
            <span style={{ color: on ? c : "#8A9095" }}>{x.t}</span>
          </button>
        );
      })}
    </div>
  );

  const codeRed = (
    <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:gap-4" style={{ borderColor: "#17181A" }}>
      {phys ? (
        <SosCapsule label="Code red: show Peec AI on the radar" onPress={() => {
            if (rivals.off.has("Peec AI")) rivals.toggle("Peec AI");
            setSel("Peec AI");
            setSensor("normal");
            setFlash((n) => n + 1);
          }}>
          CODE RED
        </SosCapsule>
      ) : null}
      <p className="min-w-0 text-[15px] leading-[1.45] text-[#E8EAEA]">
        <a href="https://peec.ai/blog/introducing-brand-perception" target="_blank" rel="noreferrer" className="-my-[14px] inline-block py-[14px] font-mono text-[12.5px] underline underline-offset-4" style={{ color: RED }}>16 Sep, Peec blog</a>{" "}
        Peec AI started selling “brand perception”, your main term.{" "}
        <a href="#nb-folder" className="-my-[14px] inline-block py-[14px] font-mono text-[12.5px] underline underline-offset-4" style={{ color: RED }}>
          Open the folder
        </a>
      </p>
    </div>
  );

  const stats = (
    <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center" style={{ borderColor: "#17181A" }}>
      <div className="grid grid-cols-3 gap-2">
        {[
          { n: moves.read, t: "rival moves read", tag: "READ", c: LGREEN },
          { n: moves.matter, t: "matter to you", tag: "FOR YOU", c: LYELLOW },
          { n: moves.act, t: "need your move", tag: "ACT", c: RED },
        ].map((x) => (
          <div key={x.t} className="flex min-w-0 flex-col items-start gap-1.5">
            <LTag color={x.c}>{x.tag}</LTag>
            <p className="text-[34px] font-light leading-none tracking-[-0.02em] md:text-[38px]" style={{ color: x.tag === "ACT" ? RED : "#FFFFFF" }}>
              <Count from={0} to={x.n} />
            </p>
            <p className="text-[12.5px] leading-tight text-[#A9B1B5]">{x.t}</p>
          </div>
        ))}
      </div>
      <LTrace values={weeks.map((_, i) => moves.run.filter((m) => weekOf(m, weeks) === i).length)} color="#E8EAEA" unit="moves a week" labels={["15 Sep", "now"]} />
    </div>
  );

  // the same move list the old panel had; the folder, "so what" and send buttons stay only in their own sections below
  const folder = (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={sel} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
        <p className="mb-2 font-mono text-[13px] font-medium" style={{ color: sel === "Peec AI" ? RED : sel === "Profound" ? AMBER : "#E8EAEA" }}>
          {sel}: {byRival[sel].length} move{byRival[sel].length === 1 ? "" : "s"}
        </p>
        <MoveList items={byRival[sel]} empty={`Quiet. We read no moves from it between ${p0} and ${p1}.`} />
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div data-l="bezel" className="overflow-hidden">
      <Maybe3D>
        <div className="grid grid-cols-1 overflow-hidden rounded-[20px] bg-[#050505] lg:grid-cols-2" style={{ boxShadow: "inset 0 0 0 1px #17181A" }}>
          <div className="flex min-w-0 flex-col gap-3 p-3 md:p-5 lg:border-r" style={{ borderColor: "#17181A" }}>
            {map}
            {!noSensors && sensors}
            <p className="px-1 text-center font-mono text-[12px]" style={{ color: "#8A9095" }}>
              Rivals you watch. Flip one off and its {flat ? "target" : "tower"} goes dark.
            </p>
            {levers}
          </div>
          <div className="flex min-w-0 flex-col gap-4 border-t p-4 md:p-6 lg:border-t-0" style={{ borderColor: "#17181A" }}>
            {codeRed}
            <div className="flex min-h-0 flex-1 flex-col">{folder}</div>
            {stats}
          </div>
        </div>
      </Maybe3D>
      <p className="px-4 py-2.5 font-mono text-[12px] leading-[1.6]" style={{ color: MUTE }}>
        Each rival was found by a live web search, on these public lists of AI visibility tools:{" "}
        {sources.map(([host, url], i) => (
          <span key={host}>
            <Ext href={url} className="-my-[14px] inline-block py-[14px]">{host}</Ext>
            {i < sources.length - 1 ? ", " : ""}
          </span>
        ))}
      </p>
    </div>
  );
}
