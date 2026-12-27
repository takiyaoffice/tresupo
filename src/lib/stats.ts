import type { AppState, BodyEntry, Genre, Goal, SetRow, WorkoutRecord } from '../types';
import { addDays, addMonths, daysInMonth, range, weekStart } from './date';
import { genreLabel, round } from './format';

export const exerciseDays = (records: WorkoutRecord[]) => new Set(records.map((r) => r.date));

export function weeklyGoalAt(goal: Goal, week: string): number {
  let days = goal.weekly[0]?.days ?? 5;
  for (const h of goal.weekly) if (h.from <= week) days = h.days;
  return days;
}

export function weekProgress(s: Pick<AppState, 'records' | 'goal'>, date: string) {
  const start = weekStart(date);
  const set = exerciseDays(s.records);
  const days = range(start, 7).map((d) => ({ date: d, done: set.has(d) }));
  const count = days.filter((d) => d.done).length;
  const goal = weeklyGoalAt(s.goal, start);
  return { days, count, goal, rate: Math.min(100, Math.round((count / goal) * 100)) };
}

export const byDateDesc = (a: WorkoutRecord, b: WorkoutRecord) =>
  b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime) || b.createdAt - a.createdAt;

export type Metric = 'weight' | 'bodyFat';
export function series(bodies: BodyEntry[], key: Metric) {
  return bodies
    .filter((b) => b[key] != null)
    .map((b) => ({ date: b.date, value: b[key] as number }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function latest(bodies: BodyEntry[], key: Metric) {
  const s = series(bodies, key);
  const last = s[s.length - 1];
  const prev = s[s.length - 2];
  return { date: last?.date, value: last?.value ?? null, diff: last && prev ? round(last.value - prev.value) : null };
}

/** 開始値から目標値までの到達率（増量・減量どちらの目標でも使える） */
export function goalRate(start: number | null, now: number | null, target: number | null): number {
  if (now == null || target == null) return 0;
  if (start == null || start === target) return Math.abs(now - target) < 0.05 ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round(((start - now) / (start - target)) * 100)));
}
export function goalReached(start: number | null, now: number | null, target: number | null): boolean {
  if (now == null || target == null) return false;
  return start != null && start < target ? now >= target : now <= target;
}

/** その種目を最後に行ったときのセット内容 */
export function lastSets(records: WorkoutRecord[], exerciseId: string, excludeId = ''): { date: string; sets: SetRow[] } | null {
  for (const r of [...records].sort(byDateDesc)) {
    if (r.id === excludeId) continue;
    const e = r.entries.find((x) => x.exerciseId === exerciseId && x.sets.length > 0);
    if (e) return { date: r.date, sets: e.sets };
  }
  return null;
}
export const maxWeight = (sets: SetRow[]) => Math.max(0, ...sets.map((s) => s.weight ?? 0));

/** 種目別の最大重量の推移（1日1点） */
export function strengthSeries(records: WorkoutRecord[], exerciseId: string) {
  const m = new Map<string, number>();
  for (const r of records)
    for (const e of r.entries)
      if (e.exerciseId === exerciseId) {
        const w = maxWeight(e.sets);
        if (w > 0) m.set(r.date, Math.max(m.get(r.date) ?? 0, w));
      }
  return [...m].map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date));
}

/** この記録で最大重量を更新した種目（初めての種目は除く） */
export function personalBests(records: WorkoutRecord[], rec: WorkoutRecord): string[] {
  return rec.entries
    .filter((e) => {
      const before = strengthSeries(records.filter((r) => r.id !== rec.id), e.exerciseId);
      return before.length > 0 && maxWeight(e.sets) > Math.max(...before.map((b) => b.value));
    })
    .map((e) => `${e.name} ${maxWeight(e.sets)}kg`);
}

export type Period = 'week' | 'month' | 'year';
export interface Bar {
  key: string;
  label: string;
  value: number;
  /** 運動はしたが時間が未入力 */
  faint: boolean;
}

export function periodBounds(p: Period, anchor: string): { from: string; to: string; days: number } {
  const y = Number(anchor.slice(0, 4));
  if (p === 'week') {
    const from = weekStart(anchor);
    return { from, to: addDays(from, 6), days: 7 };
  }
  if (p === 'month') {
    const days = daysInMonth(y, Number(anchor.slice(5, 7)));
    return { from: anchor.slice(0, 8) + '01', to: anchor.slice(0, 8) + String(days).padStart(2, '0'), days };
  }
  return { from: `${y}-01-01`, to: `${y}-12-31`, days: daysInMonth(y, 2) + 337 };
}
export const shiftPeriod = (p: Period, anchor: string, n: number) => {
  const from = periodBounds(p, anchor).from;
  return p === 'week' ? addDays(from, 7 * n) : addMonths(from, p === 'month' ? n : 12 * n);
};
export const minutesOf = (rs: WorkoutRecord[]) => Math.round(rs.reduce((n, r) => n + (r.durationSec ?? 0), 0) / 60);

export function periodStats(s: Pick<AppState, 'records' | 'goal'>, p: Period, anchor: string) {
  const { from, to, days } = periodBounds(p, anchor);
  const inPeriod = s.records.filter((r) => r.date >= from && r.date <= to);
  const count = exerciseDays(inPeriod).size;
  const weekly = weeklyGoalAt(s.goal, weekStart(to));
  const target = Math.round((weekly * days) / 7);

  const bars: Bar[] =
    p === 'year'
      ? Array.from({ length: 12 }, (_, i) => {
          const key = `${from.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`;
          return { key, label: `${i + 1}月`, value: exerciseDays(inPeriod.filter((r) => r.date.startsWith(key))).size, faint: false };
        })
      : range(from, days).map((d) => {
          const rs = inPeriod.filter((r) => r.date === d);
          return { key: d, label: `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`, value: minutesOf(rs), faint: rs.length > 0 && !minutesOf(rs) };
        });

  const genres = new Map<Genre, number>();
  const names = new Map<string, { name: string; genre: Genre; count: number }>();
  for (const r of inPeriod) {
    genres.set(r.genre, (genres.get(r.genre) ?? 0) + 1);
    const name = r.genre === 'strength' ? genreLabel(r.genre) : (r.entries[0]?.name ?? genreLabel(r.genre));
    const key = `${r.genre}:${name}`;
    const cur = names.get(key) ?? { name, genre: r.genre, count: 0 };
    names.set(key, { ...cur, count: cur.count + 1 });
  }
  const top = [...names.values()].sort((a, b) => b.count - a.count).slice(0, 3);

  const trend: Bar[] = Array.from({ length: p === 'year' ? 3 : 6 }, (_, i, ) => {
    const b = periodBounds(p, shiftPeriod(p, anchor, i - (p === 'year' ? 2 : 5)));
    const rs = s.records.filter((r) => r.date >= b.from && r.date <= b.to);
    const label = p === 'week' ? `${Number(b.from.slice(5, 7))}/${Number(b.from.slice(8))}~` : p === 'month' ? `${Number(b.from.slice(5, 7))}月` : `${b.from.slice(0, 4)}年`;
    return { key: b.from, label, value: minutesOf(rs), faint: false };
  });

  return { from, to, count, target, rate: Math.min(100, Math.round((count / target) * 100)), bars, genres, top, trend, total: inPeriod.length, minutes: minutesOf(inPeriod) };
}
