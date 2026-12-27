import { describe, expect, it } from 'vitest';
import { initialState, toEntry } from '../src/data/defaults';
import { importCsv, makeBackup, readBackup, recordRows, RECORD_HEADER } from '../src/lib/backup';
import { parseCsv, toCsv } from '../src/lib/csv';
import { addDays, addMonths, isHoliday, isKey, weekStart } from '../src/lib/date';
import { clock, duration, pace } from '../src/lib/format';
import { gameOf, levelOf, streakOf } from '../src/lib/game';
import { goalRate, goalReached, periodStats, personalBests, weeklyGoalAt } from '../src/lib/stats';
import type { SetRow, WorkoutRecord } from '../src/types';

const base = initialState();
const rec = (date: string, over: Partial<WorkoutRecord> = {}): WorkoutRecord => ({
  id: date + Math.random(), date, startTime: '', genre: 'cardio', title: '', entries: [toEntry(base.exercises.find((e) => e.id === 'run')!)],
  durationSec: 1800, distanceKm: 5, heartRate: null, calories: 300, sessionType: '', custom: [], memo: '', planId: '', createdAt: 0, ...over,
});
const lift = (date: string, sets: SetRow[]) => rec(date, { genre: 'strength', entries: [toEntry(base.exercises[0], sets)], distanceKm: null });

describe('日付', () => {
  it('週は月曜始まり・月末は丸める', () => {
    expect(weekStart('2025-05-25')).toBe('2025-05-19');
    expect(addMonths('2025-01-31', 1)).toBe('2025-02-28');
    expect(isKey('2025-02-30')).toBe(false);
  });
  it('祝日と振替休日', () => {
    expect(['2025-05-05', '2025-05-06', '2025-03-20', '2025-09-23', '2026-09-22', '2025-01-13'].map(isHoliday)).toEqual(Array(6).fill(true));
    expect(['2025-05-07', '2025-09-22', '2025-05-20'].map(isHoliday)).toEqual([false, false, false]);
  });
});

describe('表示', () => {
  it('時間とペース', () => {
    expect(clock(1820)).toBe('30:20');
    expect(clock(3900)).toBe('1:05:00');
    expect(duration(3600)).toBe('60分');
    expect(pace(1820, 5.02)).toBe(`6'02"`);
    expect(pace(1820, null)).toBe('');
  });
});

describe('経験値・連続記録', () => {
  it('同じ日に何回運動しても1日分', () => {
    const one = gameOf({ ...base, records: [rec('2025-05-20')] }, '2025-05-20');
    const two = gameOf({ ...base, records: [rec('2025-05-20'), rec('2025-05-20', { durationSec: 9000 })] }, '2025-05-20');
    expect(one.total).toBe(100);
    expect(two.total).toBe(one.total);
  });
  it('休んでも経験値は減らない', () => {
    const s = { ...base, records: [rec('2025-05-20')] };
    expect(gameOf(s, '2025-12-31').total).toBe(gameOf(s, '2025-05-20').total);
  });
  it('休息日と未入力の今日では連続が途切れない', () => {
    const d = new Set(['2025-05-17', '2025-05-18', '2025-05-20']);
    expect(streakOf(d, ['2025-05-19'], '2025-05-21')).toEqual({ current: 3, best: 3 });
    expect(streakOf(d, [], '2025-05-20')).toEqual({ current: 1, best: 2 });
    expect(streakOf(d, ['2025-05-19'], '2025-05-23').current).toBe(0);
  });
  it('レベル計算', () => {
    expect(levelOf(199)).toEqual({ level: 1, exp: 199, need: 200 });
    expect(levelOf(500)).toEqual({ level: 3, exp: 0, need: 400 });
  });
  it('週間目標を変えても過去の週は当時の目標で判定', () => {
    const goal = { ...base.goal, weekly: [{ from: '2025-05-12', days: 3 }, { from: '2025-05-19', days: 6 }] };
    expect([weeklyGoalAt(goal, '2025-05-05'), weeklyGoalAt(goal, '2025-05-12'), weeklyGoalAt(goal, '2025-05-26')]).toEqual([3, 3, 6]);
  });
});

describe('目標・統計', () => {
  it('到達率は減量・増量の両方に対応', () => {
    expect(goalRate(69, 67, 65)).toBe(50);
    expect(goalRate(69, 71, 65)).toBe(0);
    expect(goalRate(60, 63, 66)).toBe(50);
    expect(goalReached(69, 65, 65)).toBe(true);
    expect(goalReached(60, 63, 66)).toBe(false);
  });
  it('自己ベストは2回目以降の更新だけ', () => {
    const a = lift('2025-05-01', [{ weight: 50, reps: 10 }]);
    const b = lift('2025-05-08', [{ weight: 52.5, reps: 8 }]);
    expect(personalBests([a], a)).toEqual([]);
    expect(personalBests([a, b], b)).toEqual(['ベンチプレス 52.5kg']);
  });
  it('月間統計', () => {
    const s = { ...base, records: [rec('2025-05-01'), rec('2025-05-01'), rec('2025-05-31'), rec('2025-06-01'), lift('2025-05-02', [{ weight: 40, reps: 10 }])] };
    const st = periodStats(s, 'month', '2025-05-20');
    expect([st.count, st.total, st.target, st.bars.length, st.bars[0].value]).toEqual([3, 4, 22, 31, 60]);
    expect(st.top[0]).toMatchObject({ name: 'ランニング（屋外）', count: 3 });
    expect(st.trend[5].value).toBe(st.minutes);
  });
});

describe('データの入出力', () => {
  it('CSV の引用符・改行', () => {
    const rows = [['a', 'x,"y"\nz'], ['1', '']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
  it('書き出した記録を取り込み直しても重複しない', () => {
    const s = { ...base, records: [rec('2025-05-19'), lift('2025-05-20', [{ weight: 60, reps: 10 }, { weight: 60, reps: 10 }, { weight: 60, reps: 8 }])] };
    const csv = toCsv([RECORD_HEADER, ...recordRows(s.records)]);
    expect(importCsv(csv, s, '2025-06-01')).toMatchObject({ added: 0, skipped: 3 });
    const r = importCsv(csv, base, '2025-06-01');
    expect(r.records).toHaveLength(2);
    expect(r.records.find((x) => x.genre === 'strength')!.entries[0].sets).toHaveLength(3);
  });
  it('同じ日の体重CSVは上書き、未来と不正な行は除外', () => {
    const r = importCsv('日付,体重,体脂肪率\n2025/5/20,68.2,15.8\n2099-01-01,60,\nabc,60,', { ...base, bodies: [] }, '2025-06-01');
    expect(r).toMatchObject({ added: 1, skipped: 2 });
    expect(r.bodies[0]).toMatchObject({ date: '2025-05-20', weight: 68.2, bodyFat: 15.8 });
  });
  it('バックアップの往復と破損検出', () => {
    const s = { ...base, records: [rec(addDays('2025-05-20', 0))] };
    const b = makeBackup(s);
    expect(readBackup(JSON.stringify(b)).state).toEqual(s);
    // 写真機能があった頃のバックアップも復元できる
    expect(readBackup(JSON.stringify({ ...b, photos: { p: 'data:image/jpeg;base64,AA' } })).state).toEqual(s);
    expect(() => readBackup('{')).toThrow();
    expect(() => readBackup('{"app":"x"}')).toThrow();
    expect(() => readBackup(JSON.stringify({ ...b, state: { ...s, records: [{ id: 1 }] } }))).toThrow('壊れている');
  });
});
