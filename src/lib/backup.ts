import { initialState, toEntry } from '../data/defaults';
import type { AppState, BodyEntry, Exercise, Genre, WorkoutRecord } from '../types';
import { parseCsv } from './csv';
import { isKey } from './date';
import { GENRES, uid } from './format';

export interface Backup {
  app: 'tresupo';
  version: 1;
  exportedAt: string;
  state: AppState;
  photos: Record<string, string>;
}

export const makeBackup = (state: AppState, photos: Record<string, string>): Backup => ({
  app: 'tresupo', version: 1, exportedAt: new Date().toISOString(), state: { ...state, drafts: {} }, photos,
});

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v));
const isGenre = (v: unknown) => GENRES.some((g) => g.key === v);
const every = (v: unknown, f: (x: Record<string, unknown>) => boolean) => Array.isArray(v) && v.every((x) => isObj(x) && f(x));
const isEntries = (v: unknown) =>
  every(v, (e) => isStr(e.exerciseId) && isStr(e.name) && isStr(e.icon) && every(e.sets, (s) => isNum(s.weight) && isNum(s.reps)));

/** 壊れたファイルで既存データを失わないよう、書き込む前に全体を検証する */
export function readBackup(text: string): Backup {
  let b: unknown;
  try {
    b = JSON.parse(text);
  } catch {
    throw new Error('バックアップファイルを読み取れませんでした。');
  }
  if (!isObj(b) || b.app !== 'tresupo' || !isObj(b.state)) throw new Error('トレサポのバックアップファイルではありません。');
  if (b.version !== 1) throw new Error('新しいバージョンで作成されたファイルです。アプリを更新してください。');
  const s = { ...initialState(), ...b.state, drafts: {} } as Record<string, unknown>;
  const g = s.goal;
  const ok =
    isObj(s.profile) && isStr(s.profile.name) && isStr(s.profile.avatar) && isNum(s.profile.age) && isNum(s.profile.height) &&
    isObj(g) && isKey(g.startDate) && typeof g.months === 'number' &&
    [g.startWeight, g.startFat, g.targetWeight, g.targetFat].every(isNum) &&
    every(g.weekly, (w) => isKey(w.from) && typeof w.days === 'number' && w.days >= 1 && w.days <= 7) &&
    every(s.exercises, (e) => isStr(e.id) && isStr(e.name) && isStr(e.icon) && isGenre(e.genre) && Array.isArray(e.fields) && Array.isArray(e.customFields)) &&
    every(s.templates, (t) => isStr(t.id) && isStr(t.name) && isGenre(t.genre) && isNum(t.durationMin) && isNum(t.distanceKm) && isEntries(t.entries)) &&
    every(
      s.records,
      (r) =>
        isStr(r.id) && isKey(r.date) && isStr(r.startTime) && isStr(r.title) && isStr(r.memo) && isStr(r.sessionType) && isGenre(r.genre) &&
        isEntries(r.entries) && [r.durationSec, r.distanceKm, r.heartRate, r.calories].every(isNum) &&
        every(r.custom, (c) => isStr(c.label) && isStr(c.unit) && isStr(c.value)) && Array.isArray(r.photoIds) && r.photoIds.every(isStr),
    ) &&
    every(s.bodies, (x) => isStr(x.id) && isKey(x.date) && isNum(x.weight) && isNum(x.bodyFat) && isStr(x.memo)) &&
    every(s.plans, (p) => isStr(p.id) && isKey(p.date) && isGenre(p.genre) && isStr(p.title) && isStr(p.startTime) && isStr(p.endTime)) &&
    Array.isArray(s.restDays) && s.restDays.every(isKey) && isObj(s.achieved) && isStr(s.noticeSeen);
  const photos = isObj(b.photos) ? b.photos : {};
  if (!ok || !Object.values(photos).every((p) => isStr(p) && p.startsWith('data:image/')))
    throw new Error('ファイルの内容が壊れているため復元できません。');
  return { ...(b as unknown as Backup), state: s as unknown as AppState, photos: photos as Record<string, string> };
}

export const BODY_HEADER = ['日付', '体重', '体脂肪率', 'メモ'];
export const RECORD_HEADER = ['日付', 'ジャンル', '種目', '時間(分)', '距離(km)', '消費カロリー', '重量(kg)', '回数', 'セット数', 'メモ'];

export function recordRows(records: WorkoutRecord[]): (string | number | null)[][] {
  const out: (string | number | null)[][] = [];
  for (const r of [...records].sort((a, b) => a.date.localeCompare(b.date))) {
    const genre = GENRES.find((g) => g.key === r.genre)!.label;
    // 時間などは記録全体の値なので、複数行に分かれる場合は先頭行だけに入れる
    let head = true;
    const push = (name: string, w: number | null, reps: number | null, n: number | null) => {
      const min = r.durationSec == null ? null : Math.round((r.durationSec / 60) * 100) / 100;
      out.push([r.date, genre, name, ...(head ? [min, r.distanceKm, r.calories] : [null, null, null]), w, reps, n, head ? r.memo : '']);
      head = false;
    };
    for (const e of r.entries) {
      if (!e.sets.length) push(e.name, null, null, null);
      const groups: { weight: number | null; reps: number | null; n: number }[] = [];
      for (const s of e.sets) {
        const g = groups[groups.length - 1];
        if (g && g.weight === s.weight && g.reps === s.reps) g.n++;
        else groups.push({ ...s, n: 1 });
      }
      groups.forEach((g) => push(e.name, g.weight, g.reps, g.n));
    }
  }
  return out;
}

const half = (s: string) => s.replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
const toNum = (s: string | undefined) => {
  const n = parseFloat(half(s ?? '').replace(/,/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const toDate = (s: string | undefined) => {
  const m = half(s ?? '').trim().match(/^(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})/);
  const k = m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : '';
  return isKey(k) ? k : null;
};

export interface ImportResult {
  kind: 'body' | 'record';
  bodies: BodyEntry[];
  records: WorkoutRecord[];
  exercises: Exercise[];
  added: number;
  skipped: number;
}

/** CSV を既存データに追記する。取り込み済みの行・読めない行は skipped に数える */
export function importCsv(text: string, s: AppState, now: string): ImportResult {
  const [head = [], ...rows] = parseCsv(text);
  const col = (...names: string[]) => head.findIndex((h) => names.some((n) => h.trim().startsWith(n)));
  const at = (r: string[], i: number) => (i < 0 ? '' : (r[i] ?? '').trim());
  const cDate = col('日付', 'date');
  const cName = col('種目', '運動');
  const cWeight = col('体重');
  const cFat = col('体脂肪');
  const cMemo = col('メモ');
  if (cDate < 0 || (cName < 0 && cWeight < 0 && cFat < 0))
    throw new Error('1行目に「日付」と「種目」または「体重」の見出しが必要です。');
  let added = 0;
  let skipped = 0;

  if (cName < 0) {
    const map = new Map(s.bodies.map((b) => [b.date, b]));
    for (const r of rows) {
      const date = toDate(at(r, cDate));
      const weight = toNum(at(r, cWeight));
      const bodyFat = toNum(at(r, cFat));
      const old = date ? map.get(date) : undefined;
      if (!date || date > now || (weight == null && bodyFat == null) || (weight ?? 50) > 300 || (bodyFat ?? 20) > 70) {
        skipped++;
        continue;
      }
      const next = { id: old && old.id !== 'initial' ? old.id : uid(), date, weight: weight ?? old?.weight ?? null, bodyFat: bodyFat ?? old?.bodyFat ?? null, memo: at(r, cMemo) || old?.memo || '' };
      if (old && old.weight === next.weight && old.bodyFat === next.bodyFat && old.memo === next.memo) {
        skipped++;
        continue;
      }
      map.set(date, next);
      added++;
    }
    return { kind: 'body', bodies: [...map.values()], records: s.records, exercises: s.exercises, added, skipped };
  }

  const c = { genre: col('ジャンル'), min: col('時間'), km: col('距離'), kcal: col('消費カロリー', 'カロリー'), w: col('重量'), reps: col('回数'), n: col('セット') };
  const exercises = [...s.exercises];
  const fresh: WorkoutRecord[] = [];
  const known = new Set(recordRows(s.records).map((r) => [r[0], r[2], r[6], r[7], r[8]].join('|')));
  for (const r of rows) {
    const date = toDate(at(r, cDate));
    const name = at(r, cName);
    if (!date || date > now || !name) {
      skipped++;
      continue;
    }
    const weight = toNum(at(r, c.w));
    const reps = toNum(at(r, c.reps));
    const n = reps == null ? null : Math.max(1, Math.min(50, Math.round(toNum(at(r, c.n)) ?? 1)));
    if (known.has([date, name, weight, reps, n].join('|').replace(/null/g, ''))) {
      skipped++;
      continue;
    }
    let ex = exercises.find((e) => e.name === name);
    const g = GENRES.find((x) => at(r, c.genre).startsWith(x.label))?.key;
    const genre: Genre = g ?? ex?.genre ?? (reps != null ? 'strength' : 'other');
    if (!ex) {
      ex = {
        id: uid(), name, genre, icon: genre === 'strength' ? 'dumbbell' : genre === 'cardio' ? 'run' : genre === 'sport' ? 'soccer' : 'star',
        fields: reps != null ? ['sets', 'duration', 'calories'] : ['duration', 'distance', 'calories'], customFields: [], repUnit: '回', favorite: false, builtin: false,
      };
      exercises.push(ex);
    }
    const sets = n == null ? [] : Array.from({ length: n }, () => ({ weight, reps }));
    const min = toNum(at(r, c.min));
    const same = genre === 'strength' && fresh.find((x) => x.date === date && x.genre === 'strength');
    if (same) {
      const e = same.entries.find((x) => x.exerciseId === ex.id);
      if (e) e.sets.push(...sets);
      else same.entries.push(toEntry(ex, sets));
      if (min != null) same.durationSec = (same.durationSec ?? 0) + Math.round(min * 60);
    } else
      fresh.push({
        id: uid(), date, startTime: '', genre, title: '', entries: [toEntry(ex, sets)], durationSec: min == null ? null : Math.round(min * 60),
        distanceKm: toNum(at(r, c.km)), heartRate: null, calories: toNum(at(r, c.kcal)), sessionType: '', custom: [], memo: at(r, cMemo),
        photoIds: [], planId: '', createdAt: Date.now(),
      });
    added++;
  }
  return { kind: 'record', bodies: s.bodies, records: [...s.records, ...fresh], exercises, added, skipped };
}
