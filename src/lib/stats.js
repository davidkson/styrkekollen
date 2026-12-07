import { workingSets } from "./warmup";

// Weekly goals for the rings on Home. Constants for now (#78).
export const WEEKLY_SESSION_GOAL = 3;
export const WEEKLY_SET_GOAL = 40;

// Same rules as History: a working set counts once it has been checked off
// or has a weight or reps entered; volume needs both weight and reps.
function countsAsSet(s) {
  return !!(s.done || s.weight || s.reps);
}

export function logSetCount(log) {
  return (log.exercises ?? []).reduce(
    (n, ex) => n + workingSets(ex.sets).filter(countsAsSet).length,
    0
  );
}

export function logVolume(log) {
  return (log.exercises ?? []).reduce(
    (sum, ex) =>
      sum +
      workingSets(ex.sets)
        .filter((s) => s.weight && s.reps)
        .reduce((v, s) => v + parseFloat(s.weight) * parseInt(s.reps), 0),
    0
  );
}

// Monday 00:00 local time of the week that contains `date`
export function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  return d;
}

function inRange(log, from, to) {
  const t = new Date(log.date);
  return t >= from && t < to;
}

// Sessions, working sets and volume for the current week (Mon–Sun, local
// time) plus last week's volume for the percentage ring.
export function weeklyStats(logs, now = new Date()) {
  const thisWeek = startOfWeek(now);
  const nextWeek = new Date(thisWeek);
  nextWeek.setDate(nextWeek.getDate() + 7);
  const lastWeek = new Date(thisWeek);
  lastWeek.setDate(lastWeek.getDate() - 7);

  const current = logs.filter((l) => inRange(l, thisWeek, nextWeek));
  const previous = logs.filter((l) => inRange(l, lastWeek, thisWeek));

  const volume = current.reduce((v, l) => v + logVolume(l), 0);
  const lastVolume = previous.reduce((v, l) => v + logVolume(l), 0);

  return {
    sessions: current.length,
    sets: current.reduce((n, l) => n + logSetCount(l), 0),
    volume,
    lastVolume,
    volumePct: lastVolume > 0 ? Math.round((volume / lastVolume) * 100) : null,
  };
}

// The most recent log of the same template before `log`, for "last time"
// comparisons. `logs` may be in any order.
export function previousLogOf(log, logs) {
  const before = new Date(log.date);
  let best = null;
  for (const l of logs) {
    if (l.id === log.id || l.templateId !== log.templateId) continue;
    const t = new Date(l.date);
    if (t >= before) continue;
    if (!best || t > new Date(best.date)) best = l;
  }
  return best;
}

export function formatKg(n) {
  return Math.round(n).toLocaleString("sv-SE");
}
