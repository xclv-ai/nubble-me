import { useState } from "react";
import type { CMove } from "./cockpit";
import { youify } from "./youify";

/*
 * The brief and the investor answers, built from the live record (30 Nov 2026: the hand-written
 * ones stopped at 22 Oct). Nothing here is written by a model at view time: every sentence is a
 * count of saved moves or a saved So what, each with its date and source link.
 */

const RED = "#FF3346";
const ORANGE = "#FF8B3E";
const GOLD = "#E9D27A";
const MUTE = "#7C868C";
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
const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;

function Proof({ m, site }: { m: CMove; site: string }) {
  const c = m.label === "code-red" ? RED : m.label === "weakened" ? ORANGE : GOLD;
  return (
    <li className="grid grid-cols-[64px_minmax(0,1fr)] gap-3 border-t py-4 first:border-t-0" style={{ borderColor: "#1A1F23" }}>
      <span className="font-mono text-[12px] leading-[1.6]" style={{ color: c }}>
        {short(m.day)}
      </span>
      <span className="min-w-0">
        <a href={real(m.url)} target="_blank" rel="noopener noreferrer" className="text-[15px] font-medium leading-[1.4] text-white underline decoration-[#3A4449] underline-offset-4 hover:decoration-white">
          {m.title}
        </a>
        <span className="ml-2 font-mono text-[11px]" style={{ color: MUTE }}>
          {host(m.url)}
        </span>
        {m.so_what && <span className="mt-1 block text-[15px] leading-[1.5] text-[#C9CFD2]">{youify(m.so_what, site)}</span>}
      </span>
    </li>
  );
}

function Card({ q, answer, proof, site }: { q: string; answer: string; proof: CMove[]; site: string }) {
  const [copied, setCopied] = useState(false);
  const text = `${q}\n\n${answer}\n\n${proof.map((m) => `- ${short(m.day)}: ${m.title} (${real(m.url)})`).join("\n")}`;
  return (
    <article data-l="bezel" className="flex min-w-0 flex-col gap-6 p-8 md:p-10">
      <div>
        <div className="mb-3 font-mono text-[12px] uppercase tracking-[0.16em]" style={{ color: GOLD }}>
          An investor asks
        </div>
        <h3 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-white md:text-[34px]">{q}</h3>
      </div>
      <p className="text-[20px] leading-[1.5] text-white md:text-[22px]">{answer}</p>
      <div>
        <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: MUTE }}>
          Proof from your dated record
        </div>
        <ul>
          {proof.map((m) => (
            <Proof key={m.url + m.day} m={m} site={site} />
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard?.writeText(text).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          })
        }
        className="self-start rounded-full px-5 py-2.5 font-mono text-[13px] font-semibold"
        style={{ background: GOLD, color: "#050607" }}
      >
        {copied ? "Copied" : "Copy the answer with its sources"}
      </button>
    </article>
  );
}

/** Protection, moat, where the market goes: answered from the moves saved up to the chosen week. */
export function LiveInvestor({ site, claim, moves, weekCount }: { site: string; claim: string | null; moves: CMove[]; weekCount: number }) {
  const rival = moves.filter((m) => m.rival !== "Market");
  const market = moves.filter((m) => m.rival === "Market");
  const red = rival.filter((m) => m.label === "code-red");
  const weak = rival.filter((m) => m.label === "weakened");
  const rivals = new Set(rival.map((m) => m.rival)).size;
  const first = moves.length ? short(moves[moves.length - 1].day) : "";
  const untouched = rival.length - red.length - weak.length;
  const names = (ms: CMove[]) => ms.map((m) => `${m.rival}, ${short(m.day)}`).join("; ");
  if (!moves.length) return null;

  const a1 =
    `Since ${first} Nubble has read ${n(rival.length, "move", "moves")} by your ${n(rivals, "rival", "rivals")}. ` +
    (red.length ? `${n(red.length, "move", "moves")} copied your main claim (${names(red)}). ` : "None copied your main claim. ") +
    (weak.length ? `${n(weak.length, "move", "moves")} weakened part of it. ` : "") +
    `${untouched} never touched it.`;
  const hit = [...red, ...weak].sort((a, b) => (a.day < b.day ? 1 : -1));
  const a2 = (claim ? `Your claim: “${claim}” ` : "") + (hit[0]?.so_what ? youify(hit[0].so_what, site) : "No rival has taken any part of it so far.");
  const a3 = `${n(weekCount, "move", "moves")} this week, ${n(market.length, "market signal", "market signals")} on record. ` + (market[0]?.so_what ? youify(market[0].so_what, site) : "");

  return (
    <div className="grid grid-cols-1 gap-10 xl:grid-cols-3">
      <Card site={site} q="How are you protected from competitors?" answer={a1} proof={hit.slice(0, 3)} />
      <Card site={site} q="What is your moat?" answer={a2} proof={hit.slice(1, 4).length ? hit.slice(1, 4) : hit.slice(0, 1)} />
      <Card site={site} q="Where is the market moving?" answer={a3} proof={(market.length ? market : rival).slice(0, 3)} />
    </div>
  );
}

/** The brief: only the moves that changed your position, newest first, each with what it means for you. */
export function LiveBrief({ site, moves }: { site: string; moves: CMove[] }) {
  const hit = moves.filter((m) => m.label === "code-red" || m.label === "weakened");
  if (!hit.length) return <p className="text-[17px]" style={{ color: MUTE }}>No rival has changed your position up to this week.</p>;
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      {hit.map((m) => {
        const red = m.label === "code-red";
        const c = red ? RED : ORANGE;
        return (
          <article key={m.url + m.day} className="flex min-w-0 flex-col gap-4 rounded-[10px] border p-8" style={{ borderColor: red ? RED : "#5C4C2E", background: "#1C170F", boxShadow: red ? `0 0 40px ${RED}22` : "none" }}>
            <header className="flex flex-wrap items-center justify-between gap-3 font-mono text-[12px]" style={{ color: "#BFB59F" }}>
              <span>
                For {site} only · {short(m.day)} · {m.rival}
              </span>
              <span className="rounded-[3px] border-2 px-2 py-0.5 font-medium uppercase tracking-[0.12em]" style={{ color: c, borderColor: c }}>
                {red ? "Code red" : "Weakened a claim"}
              </span>
            </header>
            <p className="text-[24px] font-semibold leading-[1.28] tracking-[-0.02em] text-white">{m.so_what ? youify(m.so_what, site) : m.title}</p>
            <p className="text-[15px] leading-[1.55]" style={{ color: "#BFB59F" }}>
              {m.summary}
            </p>
            <a href={real(m.url)} target="_blank" rel="noopener noreferrer" className="font-mono text-[13px] underline underline-offset-4" style={{ color: "#E8DCC0" }}>
              {m.title} · {host(m.url)} ↗
            </a>
          </article>
        );
      })}
    </div>
  );
}
