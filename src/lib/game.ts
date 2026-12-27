import type { AppState } from '../types';
import { addDays, today, weekStart } from './date';
import { exerciseDays, strengthSeries, weeklyGoalAt } from './stats';

export const EXP_PER_DAY = 100;
export const EXP_PER_WEEK_GOAL = 200;
export const EXP_PER_BODY_LOG = 10;

/** レベル n から n+1 に必要な経験値 */
export const needExp = (level: number) => 200 + (level - 1) * 100;

export function levelOf(total: number) {
  let level = 1;
  let exp = total;
  while (exp >= needExp(level)) exp -= needExp(level++);
  return { level, exp, need: needExp(level) };
}

const TITLES: [number, string][] = [
  [50, 'レジェンド'], [40, 'マスターアスリート'], [30, 'トップアスリート'], [20, 'アスリート'], [15, 'ハードワーカー'],
  [10, '習慣マスター'], [7, '継続の達人'], [5, 'トレーニー'], [3, 'チャレンジャー'], [1, 'ルーキー'],
];
export const titleOf = (level: number) => TITLES.find(([l]) => level >= l)![1];
export const nextTitle = (level: number) => {
  const t = [...TITLES].reverse().find(([l]) => l > level);
  return t ? { level: t[0], title: t[1] } : null;
};

/** 連続運動日数。登録した休息日と、まだ終わっていない今日は連続を途切れさせない */
export function streakOf(days: Set<string>, rest: string[], now = today()) {
  const restSet = new Set(rest);
  const first = [...days].sort()[0];
  let current = 0;
  let best = 0;
  if (first)
    for (let d = first; d <= now; d = addDays(d, 1)) {
      if (days.has(d)) best = Math.max(best, ++current);
      else if (!restSet.has(d) && d !== now) current = 0;
    }
  return { current, best };
}

export interface Badge {
  id: string;
  label: string;
  desc: string;
  shape: 'hex' | 'trophy';
  color: 'blue' | 'teal' | 'gold' | 'red';
  value: number;
  goal: number;
  got: boolean;
}

export function gameOf(s: AppState, now = today()) {
  const days = exerciseDays(s.records);
  const perWeek = new Map<string, number>();
  for (const d of days) perWeek.set(weekStart(d), (perWeek.get(weekStart(d)) ?? 0) + 1);
  const weeks = [...perWeek].filter(([w, n]) => n >= weeklyGoalAt(s.goal, w)).length;
  const bodyDays = new Set(s.bodies.filter((b) => b.id !== 'initial').map((b) => b.date)).size;
  const total = days.size * EXP_PER_DAY + weeks * EXP_PER_WEEK_GOAL + bodyDays * EXP_PER_BODY_LOG;
  const streak = streakOf(days, s.restDays, now);
  const genres = new Set(s.records.map((r) => r.genre)).size;
  const ids = new Set(s.records.flatMap((r) => r.entries.map((e) => e.exerciseId)));
  let bests = 0;
  for (const id of ids) {
    let max = 0;
    strengthSeries(s.records, id).forEach((p, i) => {
      if (p.value > max) {
        if (i > 0) bests++;
        max = p.value;
      }
    });
  }

  const b = (id: string, label: string, desc: string, shape: Badge['shape'], color: Badge['color'], value: number, goal: number): Badge => ({
    id, label, desc, shape, color, value: Math.min(value, goal), goal, got: value >= goal,
  });
  const n = days.size;
  const badges: Badge[] = [
    b('first', '初回記録', 'はじめて運動を記録', 'hex', 'blue', n, 1),
    b('d5', '5回達成', '累計5日運動', 'trophy', 'teal', n, 5),
    b('d7', '7回達成', '累計7日運動', 'trophy', 'gold', n, 7),
    b('d30', '30回達成', '累計30日運動', 'trophy', 'red', n, 30),
    b('w1', '週間目標', '週間目標をはじめて達成', 'hex', 'teal', weeks, 1),
    b('w4', '目標4週', '週間目標を4週達成', 'trophy', 'teal', weeks, 4),
    b('w12', '目標12週', '週間目標を12週達成', 'trophy', 'gold', weeks, 12),
    b('d100', '100回達成', '累計100日運動', 'trophy', 'red', n, 100),
    b('s3', '3日連続', '連続3日（休息日をはさんでもOK）', 'hex', 'blue', streak.best, 3),
    b('s7', '7日連続', '連続7日（休息日をはさんでもOK）', 'trophy', 'teal', streak.best, 7),
    b('s30', '30日連続', '連続30日（休息日をはさんでもOK）', 'trophy', 'gold', streak.best, 30),
    b('d365', '365回達成', '累計365日運動', 'trophy', 'red', n, 365),
    b('pb', '自己ベスト', '筋トレの最大重量を更新', 'hex', 'teal', bests, 1),
    b('g3', 'マルチ', '3つのジャンルの運動を記録', 'hex', 'gold', genres, 3),
    b('gw', '目標体重', '目標体重を達成', 'trophy', 'teal', s.achieved.weight ? 1 : 0, 1),
    b('gf', '目標体脂肪', '目標体脂肪率を達成', 'trophy', 'gold', s.achieved.bodyFat ? 1 : 0, 1),
  ];
  const lv = levelOf(total);
  return { ...lv, total, title: titleOf(lv.level), days: n, weeks, streak, badges };
}
