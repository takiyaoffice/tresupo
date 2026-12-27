import { addDays, today, weekStart } from '../lib/date';
import type { AppState, Entry, Exercise, FieldKey, Genre, Template } from '../types';

export const FIELDS_BY_GENRE: Record<Genre, FieldKey[]> = {
  strength: ['sets', 'duration', 'heartRate', 'calories'],
  cardio: ['duration', 'distance', 'heartRate', 'calories'],
  sport: ['duration', 'distance', 'heartRate', 'calories', 'sessionType'],
  other: ['duration', 'calories'],
};

const ex = (id: string, name: string, genre: Genre, icon: string, over: Partial<Exercise> = {}): Exercise => ({
  id, name, genre, icon, fields: FIELDS_BY_GENRE[genre], customFields: [], repUnit: '回', favorite: false, builtin: true, ...over,
});
const fav = { favorite: true };
const noDistance: Partial<Exercise> = { fields: ['duration', 'heartRate', 'calories'] };
const court: Partial<Exercise> = { fields: ['duration', 'heartRate', 'calories', 'sessionType'] };

export const EXERCISES: Exercise[] = [
  ex('bench-press', 'ベンチプレス', 'strength', 'bench', fav),
  ex('squat', 'スクワット', 'strength', 'barbell', fav),
  ex('lat-pulldown', 'ラットプルダウン', 'strength', 'dumbbell', fav),
  ex('deadlift', 'デッドリフト', 'strength', 'barbell'),
  ex('shoulder-press', 'ショルダープレス', 'strength', 'dumbbell'),
  ex('dumbbell-press', 'ダンベルプレス', 'strength', 'bench'),
  ex('seated-row', 'シーテッドロー', 'strength', 'dumbbell'),
  ex('side-raise', 'サイドレイズ', 'strength', 'dumbbell'),
  ex('arm-curl', 'アームカール', 'strength', 'dumbbell'),
  ex('triceps', 'トライセプスエクステンション', 'strength', 'dumbbell'),
  ex('leg-press', 'レッグプレス', 'strength', 'barbell'),
  ex('leg-curl', 'レッグカール', 'strength', 'barbell'),
  ex('leg-extension', 'レッグエクステンション', 'strength', 'barbell'),
  ex('calf-raise', 'カーフレイズ', 'strength', 'barbell'),
  ex('hip-thrust', 'ヒップスラスト', 'strength', 'barbell'),
  ex('lunge', 'ランジ', 'strength', 'figure'),
  ex('pull-up', '懸垂', 'strength', 'figure'),
  ex('push-up', '腕立て伏せ', 'strength', 'figure'),
  ex('crunch', 'クランチ（腹筋）', 'strength', 'figure'),
  ex('plank', 'プランク', 'strength', 'figure', { repUnit: '秒' }),
  ex('run', 'ランニング（屋外）', 'cardio', 'shoe', fav),
  ex('walk', 'ウォーキング（屋外）', 'cardio', 'walk', fav),
  ex('treadmill', 'ランニング（トレッドミル）', 'cardio', 'run'),
  ex('cycling', 'サイクリング', 'cardio', 'bike'),
  ex('aerobike', 'エアロバイク', 'cardio', 'bike'),
  ex('swim', '水泳', 'cardio', 'swim'),
  ex('jump-rope', '縄跳び', 'cardio', 'figure', noDistance),
  ex('hiit', 'HIIT', 'cardio', 'flame', noDistance),
  ex('soccer', 'サッカー', 'sport', 'soccer', fav),
  ex('futsal', 'フットサル', 'sport', 'soccer'),
  ex('basketball', 'バスケットボール', 'sport', 'basketball', court),
  ex('tennis', 'テニス', 'sport', 'tennis', court),
  ex('badminton', 'バドミントン', 'sport', 'tennis', court),
  ex('volleyball', 'バレーボール', 'sport', 'basketball', court),
  ex('baseball', '野球', 'sport', 'tennis', court),
  ex('golf', 'ゴルフ', 'sport', 'flag'),
  ex('stretch', 'ストレッチ', 'other', 'figure', fav),
  ex('yoga', 'ヨガ', 'other', 'figure'),
  ex('hiking', '登山・ハイキング', 'other', 'walk', { fields: ['duration', 'distance', 'heartRate', 'calories'] }),
];

export const toEntry = (e: Exercise, sets: Entry['sets'] = []): Entry => ({
  exerciseId: e.id, name: e.name, icon: e.icon, repUnit: e.repUnit, sets,
});
const entry = (id: string, reps = 10, sets = 3): Entry =>
  toEntry(EXERCISES.find((e) => e.id === id)!, Array.from({ length: id === 'run' ? 0 : sets }, () => ({ weight: null, reps })));
const single = (id: string): Entry[] => [{ ...entry(id), sets: [] }];
const tpl = (id: string, name: string, genre: Genre, durationMin: number, entries: Entry[], distanceKm: number | null = null): Template => ({
  id, name, genre, durationMin, distanceKm, entries,
});

export const MY_TEMPLATES: Template[] = [
  tpl('t-upper', '上半身トレーニング', 'strength', 30, [entry('bench-press'), entry('lat-pulldown'), entry('shoulder-press')]),
  tpl('t-lower', '下半身トレーニング', 'strength', 30, [entry('squat'), entry('leg-press'), entry('calf-raise', 15)]),
  tpl('t-run', 'ランニング 5km', 'cardio', 30, single('run'), 5),
];

export const RECOMMENDED: Template[] = [
  tpl('r-full', '全身トレーニング', 'strength', 45, [entry('squat'), entry('bench-press'), entry('seated-row'), entry('plank', 30)]),
  tpl('r-home', '自宅で自重トレーニング', 'strength', 20, [entry('push-up'), entry('lunge', 12), entry('crunch', 15), entry('plank', 30)]),
  tpl('r-soccer', 'サッカー', 'sport', 90, single('soccer')),
  tpl('r-walk', 'ウォーキング 30分', 'cardio', 30, single('walk'), 2.5),
  tpl('r-hiit', '脂肪燃焼 HIIT', 'cardio', 15, single('hiit')),
  tpl('r-stretch', '休息日のストレッチ', 'other', 10, single('stretch')),
];

export function initialState(): AppState {
  const t = today();
  return {
    profile: { name: '', age: null, height: null, avatar: '' },
    goal: {
      months: 3, startDate: t, startWeight: null, startFat: null, targetWeight: null, targetFat: null,
      weekly: [{ from: addDays(weekStart(t), 0), days: 5 }],
    },
    exercises: EXERCISES,
    templates: MY_TEMPLATES,
    records: [],
    bodies: [],
    plans: [],
    restDays: [],
    achieved: {},
    noticeSeen: '',
    drafts: {},
  };
}
