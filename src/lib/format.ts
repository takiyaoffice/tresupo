import type { Genre, Plan, Template, WorkoutRecord } from '../types';
import { addTime } from './date';

export const GENRES: { key: Genre; label: string; long: string }[] = [
  { key: 'strength', label: '筋トレ', long: '筋トレ' },
  { key: 'cardio', label: '有酸素', long: '有酸素運動' },
  { key: 'sport', label: 'スポーツ', long: 'スポーツ' },
  { key: 'other', label: 'その他', long: 'その他' },
];
export const genreLabel = (g: Genre) => GENRES.find((x) => x.key === g)?.label ?? 'その他';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const num = (n: number) => n.toLocaleString('ja-JP');
/** 浮動小数の誤差を落とす */
export const round = (n: number, digits = 1) => Math.round(n * 10 ** digits) / 10 ** digits;
export const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '-' : '±') + Math.abs(n).toFixed(1);

/** 30:20 / 1:05:00 */
export function clock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = String(Math.round(sec % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
/** 秒が無ければ「60分」、あれば「30:20」 */
export const duration = (sec: number) => (sec % 60 === 0 ? `${sec / 60}分` : clock(sec));
/** 1km あたりのペース 6'02" */
export function pace(sec: number | null, km: number | null): string {
  if (!sec || !km) return '';
  const p = Math.floor(sec / km);
  return `${Math.floor(p / 60)}'${String(p % 60).padStart(2, '0')}"`;
}
export const timeRange = (start: string, end: string) => (start ? (end ? `${start} ~ ${end}` : `${start} ~`) : '');

export const setCount = (r: { entries: WorkoutRecord['entries'] }) => r.entries.reduce((n, e) => n + e.sets.length, 0);
export const volume = (r: { entries: WorkoutRecord['entries'] }) =>
  round(r.entries.reduce((n, e) => n + (e.repUnit === '回' ? e.sets.reduce((a, s) => a + (s.weight ?? 0) * (s.reps ?? 0), 0) : 0), 0));

export function recordLabel(r: WorkoutRecord): string {
  const first = r.entries[0]?.name ?? '';
  if (r.genre !== 'strength') return r.title || first || genreLabel(r.genre);
  if (r.title) return `筋トレ（${r.title}）`;
  return r.entries.length > 1 ? `筋トレ（${first} ほか）` : first || '筋トレ';
}

export function recordDetail(r: WorkoutRecord): string {
  if (r.genre === 'strength') {
    const sets = `${r.entries.length}種目・${setCount(r)}セット`;
    if (r.startTime && r.durationSec) return timeRange(r.startTime, addTime(r.startTime, r.durationSec));
    return r.durationSec ? `${duration(r.durationSec)} / ${sets}` : sets;
  }
  const parts = [
    r.distanceKm != null && `${r.distanceKm} km`,
    r.durationSec != null && duration(r.durationSec),
    r.sessionType,
    setCount(r) > 0 && `${setCount(r)}セット`,
    ...r.custom.map((c) => `${c.label} ${c.value}${c.unit}`),
  ].filter(Boolean);
  return parts.slice(0, 3).join(' / ') || (r.calories != null ? `${r.calories} kcal` : '');
}

export const shortTitle = (t: Template) => (t.genre === 'strength' ? t.name.replace(/トレーニング$/, '') : '');
export const planLabel = (p: Plan) => (p.genre === 'strength' && p.title && p.title !== '筋トレ' ? `筋トレ（${p.title}）` : p.title || genreLabel(p.genre));

export function templateNote(t: Template): string {
  if (t.genre === 'strength') return t.entries.map((e) => e.name).slice(0, 3).join('、') + (t.entries.length > 2 ? ' など' : '');
  // テンプレート名から分かる情報は繰り返さない
  const name = t.entries[0]?.name;
  const parts = [
    name && !t.name.includes(name.replace(/（.*/, '')) && name,
    t.distanceKm && !t.name.includes(`${t.distanceKm}km`) && `${t.distanceKm}km`,
    t.durationMin && `目安：${t.durationMin}分前後`,
  ];
  return parts.filter(Boolean).join(' / ');
}
