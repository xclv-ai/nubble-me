/* Who may spend the maker's money, and how often.
 * /api/scan and /api/refresh answer anybody on the open web. Each scan costs searches and model calls,
 * so each door gets two locks before the first paid call:
 *   1. one person (one connection address), a few times a day;
 *   2. all strangers together, a fixed number a day.
 * The counts live in this server's memory. A serverless host keeps that memory only while the instance is
 * warm, so these locks slow abuse down; they do not end it. The lasting count belongs in the database
 * (a new action in nubble_job). That is a change to the shared production database and needs the owner's word. */

type Count = { day: string; n: number };
const perPerson = new Map<string, Count>();
const perDoor = new Map<string, Count>();
const today = () => new Date().toISOString().slice(0, 10);

/** The visitor's address as the host wrote it. On Vercel x-real-ip is set by the platform, not by the visitor. */
export function personOf(req: any): string {
  const real = String(req?.headers?.["x-real-ip"] ?? "").trim();
  if (real) return real;
  const chain = String(req?.headers?.["x-forwarded-for"] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return chain[chain.length - 1] || String(req?.socket?.remoteAddress ?? "unknown");
}

function bump(map: Map<string, Count>, key: string, max: number): boolean {
  const day = today();
  const c = map.get(key);
  if (!c || c.day !== day) { map.set(key, { day, n: 1 }); return true; }
  if (c.n >= max) return false;
  c.n += 1;
  return true;
}

const num = (v: string | undefined, d: number) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);

/** Returns null when the call may go on, or the plain sentence to answer with (HTTP 429). */
export function refuse(req: any, door: "scan" | "refresh"): string | null {
  const perDay = num(process.env[`NUBBLE_${door.toUpperCase()}_PER_PERSON`], door === "scan" ? 1 : 6);
  const allDay = num(process.env[`NUBBLE_${door.toUpperCase()}_PER_DAY`], door === "scan" ? 100 : 300);
  if (perPerson.size > 50000) perPerson.clear();
  // the day's total is looked at first, so a person turned away by it keeps their own look
  const d = perDoor.get(door);
  if (d && d.day === today() && d.n >= allDay) return "Nubble reached its free limit for today. Come back tomorrow.";
  if (!bump(perPerson, `${door}:${personOf(req)}`, perDay))
    return door === "scan" ? "You already had your free look today. Come back tomorrow." : "That is enough fresh reads for today. Come back tomorrow.";
  bump(perDoor, door, allDay);
  return null;
}
