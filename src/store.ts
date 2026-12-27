import { useSyncExternalStore } from 'react';
import { initialState, toEntry } from './data/defaults';
import { loadAll, prunePhotos, replaceAll, saveKeys } from './lib/db';
import { addMonths, today, weekStart } from './lib/date';
import { goalReached, lastSets, latest, byDateDesc } from './lib/stats';
import { shortTitle, uid } from './lib/format';
import type { AppState, BodyEntry, Draft, Exercise, Genre, Goal, Plan, Template, WorkoutRecord } from './types';

let state: AppState = initialState();
let failed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('tresupo');

export const getState = () => state;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useApp = () => useSyncExternalStore(subscribe, getState);
/** 端末への保存に失敗しているか */
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => failed);

function setFailed(v: boolean) {
  if (failed === v) return;
  failed = v;
  emit();
}

export function update(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const p = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...p };
  emit();
  saveKeys(p as Record<string, unknown>).then(
    () => {
      setFailed(false);
      if (Object.keys(p).some((k) => k !== 'drafts')) channel?.postMessage('changed');
    },
    () => setFailed(true),
  );
}

async function read() {
  const saved = (await loadAll()) as Partial<AppState>;
  const fresh = !saved.profile;
  state = { ...initialState(), ...saved };
  return fresh;
}

export async function boot() {
  try {
    // 初回だけ初期値を書き込む（目標の開始日などを固定するため）
    if (await read()) await saveKeys(state as unknown as Record<string, unknown>);
    const keep = new Set([...state.records, state.drafts.new, state.drafts.edit].flatMap((r) => r?.photoIds ?? []));
    await prunePhotos(keep);
    void navigator.storage?.persist?.();
  } catch {
    failed = true;
  }
  // 別タブでの変更を取り込む（入力途中の内容はこのタブのものを優先）
  channel?.addEventListener('message', async () => {
    const drafts = state.drafts;
    await read();
    state = { ...state, drafts };
    emit();
  });
}

export async function replaceState(next: AppState, photos: Record<string, string>) {
  await replaceAll(next as unknown as Record<string, unknown>, photos);
  state = next;
  emit();
  channel?.postMessage('changed');
}
export const resetAll = () => replaceState(initialState(), {});

/* ---------- 記録 ---------- */

export function blankDraft(genre: Genre, date = today()): Draft {
  return {
    id: uid(), date, startTime: '', genre, title: '', entries: [], durationSec: null, distanceKm: null, heartRate: null,
    calories: null, sessionType: '', custom: [], memo: '', photoIds: [], planId: '', createdAt: Date.now(), touched: false,
  };
}

const findEx = (id: string) => state.exercises.find((e) => e.id === id);

export function withExercise(d: Draft, ex: Exercise): Draft {
  const usesSets = ex.fields.includes('sets');
  const last = lastSets(state.records, ex.id, d.id);
  const sets = usesSets ? (last?.sets.map((s) => ({ ...s })) ?? [{ weight: null, reps: null }]) : [];
  const entry = toEntry(ex, sets);
  if (d.genre === 'strength') return { ...d, entries: [...d.entries, entry] };
  return {
    ...d,
    entries: [entry],
    custom: ex.customFields.map((f) => ({ ...f, value: d.custom.find((c) => c.id === f.id)?.value ?? '' })),
  };
}

/** ジャンルを選んだ直後の状態。筋トレ以外は直近に使った種目を入れておく */
export function draftFor(genre: Genre, date = today()): Draft {
  const d = blankDraft(genre, date);
  if (genre === 'strength') return d;
  const recent = [...state.records].sort(byDateDesc).find((r) => r.genre === genre && findEx(r.entries[0]?.exerciseId));
  const ex =
    findEx(recent?.entries[0].exerciseId ?? '') ??
    state.exercises.find((e) => e.genre === genre && e.favorite) ??
    state.exercises.find((e) => e.genre === genre);
  return ex ? withExercise(d, ex) : d;
}

export function draftFromTemplate(t: Template, date = today()): Draft {
  const d = blankDraft(t.genre, date);
  const first = t.entries[0] && findEx(t.entries[0].exerciseId);
  return {
    ...(t.genre !== 'strength' && first ? withExercise(d, first) : d),
    title: shortTitle(t),
    durationSec: t.durationMin ? t.durationMin * 60 : null,
    distanceKm: t.distanceKm,
    // 前回の重量・回数があればそれを、なければテンプレートの内容を初期値にする
    entries: t.entries.map((e) => {
      const last = e.sets.length ? lastSets(state.records, e.exerciseId) : null;
      return { ...e, sets: (last?.sets ?? e.sets).map((s) => ({ ...s })) };
    }),
    touched: true,
  };
}

export function draftFromPlan(p: Plan): Draft {
  const t = state.templates.find((x) => x.id === p.templateId);
  const ex = findEx(p.exerciseId);
  let d = t ? draftFromTemplate(t, p.date) : ex ? withExercise(blankDraft(p.genre, p.date), ex) : draftFor(p.genre, p.date);
  if (p.genre === 'strength' && p.title && p.title !== '筋トレ' && !ex) d = { ...d, title: p.title };
  if (p.date > today()) d = { ...d, date: today() };
  let durationSec = d.durationSec;
  if (p.startTime && p.endTime) {
    const [h1, m1] = p.startTime.split(':').map(Number);
    const [h2, m2] = p.endTime.split(':').map(Number);
    durationSec = ((h2 * 60 + m2 - h1 * 60 - m1 + 1440) % 1440) * 60 || durationSec;
  }
  return { ...d, startTime: p.startTime, durationSec, planId: p.id, touched: true };
}

export function draftFromRecord(r: WorkoutRecord): Draft {
  return {
    ...r, entries: r.entries.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s })) })),
    id: uid(), date: today(), startTime: '', memo: '', photoIds: [], planId: '', createdAt: Date.now(), touched: true,
  };
}

export const setDraft = (slot: 'new' | 'edit', d: Draft | undefined) => update((s) => ({ drafts: { ...s.drafts, [slot]: d } }));

export function saveRecord(slot: 'new' | 'edit', rec: WorkoutRecord) {
  update((s) => ({
    records: [...s.records.filter((r) => r.id !== rec.id), rec],
    restDays: s.restDays.filter((d) => d !== rec.date),
    drafts: { ...s.drafts, [slot]: undefined },
  }));
}
export const deleteRecord = (id: string) => update((s) => ({ records: s.records.filter((r) => r.id !== id) }));

/* ---------- 身体データ・目標 ---------- */

const reached = (bodies: BodyEntry[], goal: Goal, achieved: AppState['achieved']) => {
  const next = { ...achieved };
  const t = today();
  // 目標を設定する前の古い測定値では達成扱いにしない
  const since = bodies.filter((b) => b.date >= goal.startDate);
  if (!next.weight && goalReached(goal.startWeight, latest(since, 'weight').value, goal.targetWeight)) next.weight = t;
  if (!next.bodyFat && goalReached(goal.startFat, latest(since, 'bodyFat').value, goal.targetFat)) next.bodyFat = t;
  return next;
};

/** 同じ日のデータは 1 件にまとめる */
export function saveBody(entry: BodyEntry) {
  update((s) => {
    const bodies = [...s.bodies.filter((b) => b.id !== entry.id && b.date !== entry.date), entry];
    // 未測定のまま始めた場合は、最初の測定値を目標の開始値にする
    const goal = { ...s.goal, startWeight: s.goal.startWeight ?? entry.weight, startFat: s.goal.startFat ?? entry.bodyFat };
    return { bodies, goal, achieved: reached(bodies, goal, s.achieved) };
  });
}
export const deleteBody = (id: string) => update((s) => ({ bodies: s.bodies.filter((b) => b.id !== id) }));

export function saveGoal(g: { months: number; startDate: string; targetWeight: number | null; targetFat: number | null; weeklyDays: number }) {
  update((s) => {
    const restart = g.startDate !== s.goal.startDate;
    const week = weekStart(today());
    const goal: Goal = {
      months: g.months,
      startDate: g.startDate,
      targetWeight: g.targetWeight,
      targetFat: g.targetFat,
      startWeight: restart || s.goal.startWeight == null ? latest(s.bodies, 'weight').value : s.goal.startWeight,
      startFat: restart || s.goal.startFat == null ? latest(s.bodies, 'bodyFat').value : s.goal.startFat,
      weekly: [...s.goal.weekly.filter((w) => w.from < week), { from: week, days: g.weeklyDays }],
    };
    return { goal, achieved: reached(s.bodies, goal, s.achieved) };
  });
}
export interface Setup { name: string; age: number | null; height: number | null; weight: number | null; targetWeight: number | null; targetFat: number | null; weeklyDays: number }
/** 初回起動時の入力内容から始める */
export function start(f: Setup) {
  const t = today();
  update((s) => ({
    profile: { ...s.profile, name: f.name.trim(), age: f.age, height: f.height },
    goal: { ...s.goal, startDate: t, startWeight: f.weight, targetWeight: f.targetWeight, targetFat: f.targetFat, weekly: [{ from: weekStart(t), days: f.weeklyDays }] },
    bodies: f.weight == null ? [] : [{ id: 'initial', date: t, weight: f.weight, bodyFat: null, memo: '' }],
  }));
}
export const goalEnd = (g: Goal) => addMonths(g.startDate, g.months);

/* ---------- 予定・休息日 ---------- */

export const savePlans = (plans: Plan[]) =>
  update((s) => ({
    plans: [...s.plans.filter((p) => !plans.some((n) => n.id === p.id)), ...plans],
    restDays: s.restDays.filter((d) => !plans.some((p) => p.date === d)),
  }));
export const deletePlan = (p: Plan, following = false) =>
  update((s) => ({ plans: s.plans.filter((x) => (following && p.groupId ? !(x.groupId === p.groupId && x.date >= p.date) : x.id !== p.id)) }));
export const toggleRest = (date: string) =>
  update((s) => ({ restDays: s.restDays.includes(date) ? s.restDays.filter((d) => d !== date) : [...s.restDays, date] }));
export const plansOn = (s: AppState, date: string) =>
  s.plans.filter((p) => p.date === date).sort((a, b) => (a.startTime || '99').localeCompare(b.startTime || '99'));
export const planDone = (s: AppState, p: Plan) => s.records.some((r) => r.planId === p.id);

/* ---------- 種目・テンプレート ---------- */

export const saveExercise = (e: Exercise) =>
  update((s) => ({ exercises: s.exercises.some((x) => x.id === e.id) ? s.exercises.map((x) => (x.id === e.id ? e : x)) : [...s.exercises, e] }));
export const deleteExercise = (id: string) => update((s) => ({ exercises: s.exercises.filter((e) => e.id !== id) }));
export const saveTemplate = (t: Template) =>
  update((s) => ({
    templates: s.templates.some((x) => x.id === t.id) ? s.templates.map((x) => (x.id === t.id ? t : x)) : [...s.templates, t],
    drafts: { ...s.drafts, template: undefined },
  }));
export const deleteTemplate = (id: string) => update((s) => ({ templates: s.templates.filter((t) => t.id !== id) }));
export const setTemplateDraft = (t: Template | undefined) => update((s) => ({ drafts: { ...s.drafts, template: t } }));
