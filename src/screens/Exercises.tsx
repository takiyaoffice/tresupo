import { useState } from 'react';
import { ExIcon, EXERCISE_ICONS, Icon } from '../components/Icon';
import { ask, GenreTabs, Header, toast } from '../components/ui';
import { uid } from '../lib/format';
import { FIELDS_BY_GENRE, toEntry } from '../data/defaults';
import { back, navigate, useRoute } from '../router';
import { blankDraft, deleteExercise, getState, saveExercise, setDraft, setTemplateDraft, useApp, withExercise } from '../store';
import type { Exercise, FieldKey, Genre } from '../types';

const isGenre = (g: string | null): g is Genre => g === 'strength' || g === 'cardio' || g === 'sport' || g === 'other';

/** 選んだ種目を、呼び出し元（新規記録・編集・テンプレート）の下書きに反映する */
function applyPick(pick: string, ex: Exercise) {
  const { drafts } = getState();
  if (pick === 'template') {
    const t = drafts.template;
    if (!t) return;
    const same = t.genre === ex.genre;
    const entry = toEntry(ex, ex.fields.includes('sets') ? [1, 2, 3].map(() => ({ weight: null, reps: ex.repUnit === '秒' ? 30 : 10 })) : []);
    setTemplateDraft({ ...t, genre: ex.genre, entries: ex.genre === 'strength' && same ? [...t.entries, entry] : [entry] });
    return;
  }
  const slot = pick === 'edit' ? 'edit' : 'new';
  const d = drafts[slot] ?? blankDraft(ex.genre);
  const base = d.genre === ex.genre ? d : { ...d, genre: ex.genre, entries: [], title: '', custom: [], sessionType: '' };
  setDraft(slot, { ...withExercise(base, ex), touched: true });
}

export function Exercises() {
  const s = useApp();
  const { query } = useRoute();
  const pick = query.get('pick');
  const g = query.get('genre');
  const genre: Genre = isGenre(g) ? g : 'strength';
  const [q, setQ] = useState('');
  const url = (next: Genre) => `/exercises?${pick ? `pick=${pick}&` : ''}genre=${next}`;

  const norm = (x: string) => x.normalize('NFKC').toLowerCase().replace(/[ぁ-ん]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const uses = new Map<string, number>();
  s.records.forEach((r) => r.entries.forEach((e) => uses.set(e.exerciseId, (uses.get(e.exerciseId) ?? 0) + 1)));
  const list = q.trim() ? s.exercises.filter((e) => norm(e.name).includes(norm(q.trim()))) : s.exercises.filter((e) => e.genre === genre);
  // よく使う種目 = お気に入り ＋ 3回以上記録した種目（回数の多い順）
  const often = list.filter((e) => e.favorite || (uses.get(e.id) ?? 0) >= 3).sort((a, b) => (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0));
  const rest = list.filter((e) => !often.includes(e));

  const item = (e: Exercise) => (
    <div className="card ex" key={e.id}>
      <button className="ex-main" onClick={() => {
        if (!pick) return navigate(`/exercise/${e.id}`);
        applyPick(pick, e);
        back('/record');
      }}><ExIcon name={e.icon} size={26} /><b>{e.name}</b></button>
      <button className={`star${e.favorite ? ' on' : ''}`} aria-pressed={e.favorite} aria-label={`${e.name}をお気に入りに登録`} onClick={() => saveExercise({ ...e, favorite: !e.favorite })}><Icon name="star" size={21} /></button>
    </div>
  );
  return (
    <main className="page">
      <Header title={pick ? '種目を選択' : '種目一覧'} />
      <label className="search"><Icon name="search" size={18} color="#8a98a4" /><input type="search" value={q} placeholder="種目を検索" aria-label="種目を検索" onChange={(e) => setQ(e.target.value)} /></label>
      <GenreTabs all value={genre} onChange={(x) => { setQ(''); navigate(url(x), true); }} />
      {q.trim() ? (
        <><h2 className="label sm">検索結果</h2><div className="stack tight">{list.map(item)}</div>{!list.length && <p className="empty small">見つかりませんでした。下のボタンから登録できます。</p>}</>
      ) : (
        <>
          {often.length > 0 && <><h2 className="label sm">よく使う種目</h2><div className="stack tight">{often.map(item)}</div></>}
          <h2 className="label sm">すべての種目</h2><div className="stack tight">{rest.map(item)}</div>
        </>
      )}
      <button className="btn soft block" onClick={() => navigate(`/exercise/new?genre=${genre}${pick ? `&pick=${pick}` : ''}${q.trim() ? `&name=${encodeURIComponent(q.trim())}` : ''}`)}><Icon name="plus" size={18} /> 新しい種目を登録</button>
    </main>
  );
}

const FIELD_LABELS: [FieldKey, string, string][] = [
  ['sets', '重量・回数・セット', 'セットごとに入力'],
  ['duration', '時間', ''],
  ['distance', '距離', '時間があればペースも自動計算'],
  ['heartRate', '平均心拍数', ''],
  ['calories', '消費カロリー', ''],
  ['sessionType', '試合・練習の区別', ''],
];

export function ExerciseEdit({ id }: { id: string }) {
  const s = useApp();
  const { query } = useRoute();
  const pick = query.get('pick');
  const old = s.exercises.find((e) => e.id === id);
  const [e, setE] = useState<Exercise>(() => {
    const g = query.get('genre');
    const genre: Genre = isGenre(g) ? g : 'other';
    return old ?? { id: uid(), name: query.get('name') ?? '', genre, icon: genre === 'strength' ? 'dumbbell' : genre === 'cardio' ? 'run' : genre === 'sport' ? 'soccer' : 'star', fields: FIELDS_BY_GENRE[genre], customFields: [], repUnit: '回', favorite: false, builtin: false };
  });
  const set = (p: Partial<Exercise>) => setE({ ...e, ...p });
  if (id !== 'new' && !old) return <main className="page"><Header title="種目" /><p className="empty">この種目は見つかりませんでした</p></main>;

  const save = () => {
    const name = e.name.trim();
    if (!name) return toast('種目名を入力してください');
    if (s.exercises.some((x) => x.id !== e.id && x.name === name)) return toast('同じ名前の種目があります');
    const customFields = e.customFields.filter((c) => c.label.trim());
    if (e.genre !== 'strength' && !e.fields.length && !customFields.length) return toast('記録する項目を1つ以上選んでください');
    const next = { ...e, name, customFields };
    saveExercise(next);
    if (pick) {
      applyPick(pick, next);
      // 種目一覧を飛ばして入力画面まで戻る
      history.go(-2);
    } else {
      toast('種目を保存しました');
      back('/exercises');
    }
  };
  return (
    <main className="page form">
      <Header title={old ? '種目を編集' : '新しい種目'} />
      {!old && <GenreTabs value={e.genre} onChange={(genre) => set({ genre, fields: FIELDS_BY_GENRE[genre] })} />}
      <div className="card fields"><label><span>種目名</span><input value={e.name} maxLength={30} placeholder="例：ボルダリング" onChange={(x) => set({ name: x.target.value })} /></label></div>
      <h2 className="label">アイコン</h2>
      <div className="card icons">{EXERCISE_ICONS.map((i) => <button key={i} aria-label={i} aria-pressed={e.icon === i} onClick={() => set({ icon: i })}><ExIcon name={i} size={26} /></button>)}</div>
      <h2 className="label">記録する項目</h2>
      <div className="card fields">
        {e.genre === 'strength' ? (
          <label><span>回数の単位</span><select value={e.repUnit} onChange={(x) => set({ repUnit: x.target.value as '回' | '秒' })}><option value="回">回</option><option value="秒">秒（プランクなど）</option></select></label>
        ) : (
          FIELD_LABELS.map(([k, l, sub]) => (
            <label key={k}><span>{l}{sub && <small>{sub}</small>}</span><input type="checkbox" className="switch" checked={e.fields.includes(k)} onChange={(x) => set({ fields: x.target.checked ? [...e.fields, k] : e.fields.filter((f) => f !== k) })} /></label>
          ))
        )}
      </div>
      {e.genre !== 'strength' && (
        <>
          <h2 className="label">自由項目</h2>
          {e.customFields.map((c, i) => (
            <div className="card custom" key={c.id}>
              <input aria-label="項目名" placeholder="項目名（例：得点）" value={c.label} maxLength={12} onChange={(x) => set({ customFields: e.customFields.map((f, j) => (j === i ? { ...f, label: x.target.value } : f)) })} />
              <input aria-label="単位" placeholder="単位" value={c.unit} maxLength={6} onChange={(x) => set({ customFields: e.customFields.map((f, j) => (j === i ? { ...f, unit: x.target.value } : f)) })} />
              <button className="icon-btn" aria-label="項目を削除" onClick={() => set({ customFields: e.customFields.filter((_, j) => j !== i) })}><Icon name="trash" size={18} color="#8a98a4" /></button>
            </div>
          ))}
          {e.customFields.length < 6 && <button className="btn soft block" onClick={() => set({ customFields: [...e.customFields, { id: uid(), label: '', unit: '' }] })}><Icon name="plus" size={16} /> 項目を追加</button>}
        </>
      )}
      <button className="btn block big-btn" onClick={save}>保存する</button>
      {old && !old.builtin && <button className="btn text-danger block" onClick={async () => {
        if (!(await ask(`「${old.name}」を削除しますか？\n過去の記録は残ります。`))) return;
        deleteExercise(old.id);
        toast('種目を削除しました');
        back('/exercises');
      }}>この種目を削除</button>}
    </main>
  );
}
