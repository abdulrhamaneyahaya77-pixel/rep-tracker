// Lundi 00:00 de la semaine qui contient la date (heure locale).
export function weekStart(timeMs) {
  const d = new Date(timeMs);
  const daysSinceMonday = (d.getDay() + 6) % 7; // getDay() : dimanche = 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysSinceMonday).getTime();
}

// Regroupe les séances par semaine, la plus récente d'abord.
export function groupByWeek(sessions) {
  const weeks = new Map();
  for (const session of [...sessions].sort((a, b) => b.date - a.date)) {
    const start = weekStart(session.date);
    if (!weeks.has(start)) weeks.set(start, { start, sessions: [], totals: { squat: 0, pushup: 0 }, days: Array(7).fill(0) });
    const week = weeks.get(start);
    week.sessions.push(session);
    week.totals[session.exercise] += session.reps;
    week.days[(new Date(session.date).getDay() + 6) % 7] += session.reps;
  }
  return [...weeks.values()];
}

// Erreur de comptage en % : somme des écarts / nombre réel de répétitions.
export function errorPercent(rows) {
  const real = rows.reduce((sum, r) => sum + r.real, 0);
  const gaps = rows.reduce((sum, r) => sum + Math.abs(r.counted - r.real), 0);
  return real === 0 ? null : (gaps / real) * 100;
}
