export type Genre = 'strength' | 'cardio' | 'sport' | 'other';
/** 種目ごとに ON/OFF できる記録項目（ペースは時間と距離から自動計算） */
export type FieldKey = 'sets' | 'duration' | 'distance' | 'heartRate' | 'calories' | 'sessionType';

export interface CustomField {
  id: string;
  label: string;
  unit: string;
}

export interface Exercise {
  id: string;
  name: string;
  genre: Genre;
  icon: string;
  fields: FieldKey[];
  customFields: CustomField[];
  repUnit: '回' | '秒';
  favorite: boolean;
  builtin: boolean;
}

export interface SetRow {
  weight: number | null;
  reps: number | null;
}

export interface Entry {
  exerciseId: string;
  /** 種目が後から改名・削除されても記録が読めるように名前とアイコンを控える */
  name: string;
  icon: string;
  repUnit: '回' | '秒';
  sets: SetRow[];
}

export interface WorkoutRecord {
  id: string;
  /** YYYY-MM-DD（端末のローカル日付） */
  date: string;
  startTime: string;
  genre: Genre;
  title: string;
  entries: Entry[];
  durationSec: number | null;
  distanceKm: number | null;
  heartRate: number | null;
  calories: number | null;
  sessionType: string;
  custom: { id: string; label: string; unit: string; value: string }[];
  memo: string;
  photoIds: string[];
  planId: string;
  createdAt: number;
}

export interface Draft extends WorkoutRecord {
  touched: boolean;
}

export interface Template {
  id: string;
  name: string;
  genre: Genre;
  durationMin: number | null;
  distanceKm: number | null;
  entries: Entry[];
}

export interface BodyEntry {
  id: string;
  date: string;
  weight: number | null;
  bodyFat: number | null;
  memo: string;
}

export interface Plan {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  genre: Genre;
  title: string;
  templateId: string;
  exerciseId: string;
  /** 毎週の繰り返しで同時に作られた予定の共通 ID */
  groupId: string;
}

export interface Profile {
  name: string;
  age: number | null;
  height: number | null;
  avatar: string;
}

export interface Goal {
  months: number;
  startDate: string;
  startWeight: number | null;
  startFat: number | null;
  targetWeight: number | null;
  targetFat: number | null;
  /** 週間目標の変更履歴。過去の週は当時の目標で判定する */
  weekly: { from: string; days: number }[];
}

export interface AppState {
  profile: Profile;
  goal: Goal;
  exercises: Exercise[];
  templates: Template[];
  records: WorkoutRecord[];
  bodies: BodyEntry[];
  plans: Plan[];
  restDays: string[];
  /** 体重・体脂肪率の目標達成日（目標を変更しても取り消さない） */
  achieved: Record<string, string>;
  noticeSeen: string;
  drafts: { new?: Draft; edit?: Draft; template?: Template };
}
