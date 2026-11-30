/* /dashboard/:site — the founder's live war room (owner, 30 Nov 2026: "for pokpok.ai i should be able to open
 * dashboard and see results"). Reads /api/moves, which the daily job (/api/daily, every morning) keeps filling
 * with dated rival moves and their So what. Same radar and switches as /founders-v24, fed by the database. */
import { useEffect, useMemo, useState } from "react";
import type { RunItem } from "./founders-data";
import { MoveList, RadarDangerCtx, WarSplit } from "./founders-fx";
import { buildMoves, LuceBoldCtx, LuceCtx, MovesCtx, type Week } from "./founders-fx-data";
import { LUCE_CSS, LUCE_CSS_2 } from "./founders-luce";
import { LucePhysCtx, RivalsCtx, useRivalsState } from "./founders-luce-ctl";
import { LUCE_3D_CSS, Luce3DCtx } from "./founders-luce-3d";
import { Luce3DLayerV17 } from "./founders-luce-3d-v17";
import { LINE, MUTE, RED } from "./founders-v3";

type Move = { rival: string; day: string; title: string; url: string; label: RunItem["kept"] | null; so_what: string | null };
type Data = { site: string; main_claim: string | null; rivals: { name: string }[]; last_run: string | null; moves: Move[] };

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
};

/** Weekly columns from 15 Sep 2026 (the first saved week) to today. */
function weeksToNow(now: Date): Week[] {
  const out: Week[] = [];
  for (let t = Date.UTC(2026, 8, 15); t <= now.getTime(); t += 7 * 864e5) out.push({ label: short(new Date(t).toISOString().slice(0, 10)), start: new Date(t) });
  return out;
}

function toItem(m: Move): RunItem {
  const first = m.rival.split(/[ .]/)[0];
  return {
    date: short(m.day),
    iso: m.day,
    title: m.title.startsWith(first) ? m.title : `${first}: ${m.title}`,
    url: m.url,
    kept: m.label ?? undefined,
    soWhat: m.so_what ?? undefined,
  };
}

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "not yet";

export default function DashboardV1({ site }: { site: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const rivals = useRivalsState();
  useEffect(() => {
    fetch(`/api/moves?site=${encodeURIComponent(site)}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Could not read the dashboard.");
        setData(j);
      })
      .catch((e) => setErr(String(e.message || e)));
  }, [site]);

  const today = new Date();
  const moves = useMemo(() => {
    if (!data) return null;
    const run = data.moves.map(toItem).sort((a, b) => (a.iso! < b.iso! ? -1 : 1));
    return buildMoves(run, { weeks: weeksToNow(today), period: `15 Sep to ${short(today.toISOString().slice(0, 10))}` });
  }, [data]);
  const feed = useMemo(() => (moves ? [...moves.run].reverse() : []), [moves]);
  const fresh = data?.moves.filter((m) => m.day >= new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)).length ?? 0;

  return (
    <div
      className="founders nb-luce fixed inset-0 overflow-y-auto overflow-x-hidden bg-[#050607] text-[#E8EAEA] antialiased"
      style={{ fontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif", colorScheme: "dark" }}
    >
      <style>{LUCE_CSS + LUCE_CSS_2 + LUCE_3D_CSS + ".founders .font-mono{font-family:'Geist Mono',ui-monospace,SFMono-Regular,Menlo,monospace}"}</style>
      <header className="sticky top-0 z-20 border-b bg-[#050607]/95 backdrop-blur" style={{ borderColor: LINE }}>
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-5 md:px-12">
          <a href="/" className="text-[18px] font-semibold tracking-[-0.03em] text-white">nubble</a>
          <span className="font-mono text-[12px]" style={{ color: MUTE }}>
            war room · {site}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-5 py-8 md:px-12 md:py-12">
        {err && <p className="text-[15px]" style={{ color: RED }}>{err}</p>}
        {!err && !data && <p className="font-mono text-[13px]" style={{ color: MUTE }}>Reading the war room…</p>}
        {data && moves && (
          <>
            <div className="mb-8 flex flex-col gap-2">
              <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-white md:text-[40px]">{data.site}: what your rivals did</h1>
              {data.main_claim && <p className="text-[15px]" style={{ color: MUTE }}>Your main claim: “{data.main_claim}”</p>}
              <p className="font-mono text-[12px]" style={{ color: MUTE }}>
                {data.moves.length} moves saved · {fresh} in the last 7 days · last read {when(data.last_run)} · Nubble reads again every morning at 07:00 Warsaw
              </p>
            </div>
            <Luce3DCtx.Provider value={Luce3DLayerV17}>
              <LucePhysCtx.Provider value>
                <RivalsCtx.Provider value={rivals}>
                  <LuceCtx.Provider value>
                    <LuceBoldCtx.Provider value>
                      <MovesCtx.Provider value={moves}>
                        <RadarDangerCtx.Provider value>
                          <WarSplit flat noSensors noOutline />
                        </RadarDangerCtx.Provider>
                        <section className="mt-12 border-t pt-8" style={{ borderColor: LINE }}>
                          <h2 className="mb-4 font-mono text-[13px] uppercase tracking-[0.12em] text-white">Every move, newest first</h2>
                          <MoveList items={feed} empty="Nothing saved yet. The first morning read fills this." />
                        </section>
                      </MovesCtx.Provider>
                    </LuceBoldCtx.Provider>
                  </LuceCtx.Provider>
                </RivalsCtx.Provider>
              </LucePhysCtx.Provider>
            </Luce3DCtx.Provider>
          </>
        )}
      </main>
    </div>
  );
}
