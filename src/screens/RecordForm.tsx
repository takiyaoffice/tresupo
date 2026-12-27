import { useEffect, useRef, useState } from 'react';
import { ExIcon, Icon } from '../components/Icon';
import { ask, Chips, GenreTabs, Header, NumInput, toast } from '../components/ui';
import { beginRecord, celebrate, DurationSheet, EntryEditor, Photo } from '../components/record';
import { putPhoto } from '../lib/db';
import { shrinkImage } from '../lib/file';
import { isKey, mdw, today } from '../lib/date';
import { clock, num, pace, setCount, uid, volume } from '../lib/format';
import { gameOf } from '../lib/game';
import { byDateDesc, lastSets } from '../lib/stats';
import { back, navigate, useRoute } from '../router';
import { blankDraft, draftFor, draftFromTemplate, getState, saveRecord, setDraft, useApp } from '../store';
import type { Draft, FieldKey, Genre, WorkoutRecord } from '../types';
import { FIELDS_BY_GENRE } from '../data/defaults';

const MAX_PHOTOS = 6;

export function RecordForm({ editId }: { editId?: string }) {
  const s = useApp();
  const { query } = useRoute();
  const slot = editId ? 'edit' : 'new';
  const d = s.drafts[slot];
  const [time, setTime] = useState(false);
  const stash = useRef<Partial<Record<Genre, Draft>>>({});
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editId) {
      if (s.drafts.edit?.id === editId) return;
      const r = s.records.find((x) => x.id === editId);
      if (r) setDraft('edit', { ...r, touched: false });
      else navigate('/records', true);
    } else if (!d?.touched) {
      const q = query.get('date');
      const date = isKey(q) && q <= today() ? q : today();
      setDraft('new', draftFor([...s.records].sort(byDateDesc)[0]?.genre ?? 'strength', date));
    }
    // 画面を開いたときだけ下書きを用意する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  if (!d || (editId && d.id !== editId)) return null;

  // 非同期処理（写真の縮小など）の後でも最新の下書きに対して更新する
  const set = (p: Partial<Draft>) => {
    const cur = getState().drafts[slot];
    if (cur) setDraft(slot, { ...cur, ...p, touched: true });
  };
  const strength = d.genre === 'strength';
  const ex = s.exercises.find((e) => e.id === d.entries[0]?.exerciseId);
  const fields: FieldKey[] = strength ? FIELDS_BY_GENRE.strength : (ex?.fields ?? FIELDS_BY_GENRE[d.genre]);
  // 種目の設定を後から変えても、入力済みの値は隠さない
  const has = (f: FieldKey) =>
    fields.includes(f) ||
    (f === 'duration' && d.durationSec != null) || (f === 'distance' && d.distanceKm != null) || (f === 'heartRate' && d.heartRate != null) ||
    (f === 'calories' && d.calories != null) || (f === 'sessionType' && !!d.sessionType) || (f === 'sets' && setCount(d) > 0);

  const switchGenre = (genre: Genre) => {
    if (genre === d.genre) return;
    stash.current[d.genre] = d;
    const n = stash.current[genre] ?? draftFor(genre, d.date);
    // 共通の入力（日付・メモ・写真など）は引き継ぎ、種目に固有の入力だけ差し替える
    setDraft(slot, {
      ...n, id: d.id, date: d.date, startTime: d.startTime, memo: d.memo, photoIds: d.photoIds, planId: d.planId, createdAt: d.createdAt,
      touched: d.touched || !!stash.current[genre],
    });
  };

  const save = () => {
    const entries = d.entries
      .map((e) => ({ ...e, sets: e.sets.filter((x) => (x.reps ?? 0) > 0) }))
      .filter((e) => !strength || e.sets.length > 0);
    if (!d.entries.length) return toast(strength ? '種目を追加してください' : '種目を選択してください');
    if (strength && !entries.length) return toast('回数を1セット以上入力してください');
    const custom = d.custom.filter((c) => c.value.trim());
    if (!strength && !entries.some((e) => e.sets.length) && !custom.length && [d.durationSec, d.distanceKm, d.calories, d.heartRate].every((v) => v == null))
      return toast('時間などを1つ以上入力してください');
    const { touched: _, ...rest } = d;
    const rec: WorkoutRecord = { ...rest, entries, custom, title: d.title.trim(), memo: d.memo.trim() };
    const before = gameOf(getState());
    saveRecord(slot, rec);
    if (editId) {
      toast('変更を保存しました');
      back(`/records/${rec.id}`);
    } else {
      navigate('/', true);
      celebrate(before, rec);
    }
  };

  const leave = async () => {
    if (editId) {
      if (d.touched && !(await ask('変更を保存せずに戻りますか？', '保存せずに戻る'))) return;
      setDraft('edit', undefined);
      back(`/records/${editId}`);
    } else back();
  };

  const addPhotos = async (files: FileList | null) => {
    for (const f of [...(files ?? [])].slice(0, MAX_PHOTOS - d.photoIds.length)) {
      try {
        const id = uid();
        await putPhoto(id, await shrinkImage(f, 1280));
        const cur = getState().drafts[slot];
        if (cur) set({ photoIds: [...cur.photoIds, id] });
      } catch {
        toast('写真を追加できませんでした');
      }
    }
    if (file.current) file.current.value = '';
  };

  const pick = () => navigate(`/exercises?pick=${slot}&genre=${d.genre}`);
  const templates = s.templates.filter((t) => t.genre === 'strength').slice(0, 4);
  const p = pace(d.durationSec, d.distanceKm);
  const duration = (
    <button key="t" className="metric" onClick={() => setTime(true)} aria-label={`時間 ${d.durationSec ? clock(d.durationSec) : '未入力'}`}>
      <span>時間</span><strong className={d.durationSec ? '' : 'none'}>{d.durationSec ? clock(d.durationSec) : '0:00'}</strong>
    </button>
  );
  const metrics = strength
    ? [
        duration,
        <div key="s" className="metric"><span>セット数</span><strong>{d.entries.reduce((n, e) => n + e.sets.filter((x) => x.reps).length, 0)}<small>セット</small></strong></div>,
        <div key="v" className="metric"><span>総重量</span><strong>{num(Math.round(volume(d)))}<small>kg</small></strong></div>,
      ]
    : [
        has('duration') && duration,
        has('distance') && <label key="k" className="metric"><span>距離</span><strong><NumInput label="距離" value={d.distanceKm} max={999} placeholder="0" onChange={(distanceKm) => set({ distanceKm })} /><small>km</small></strong></label>,
        has('distance') && has('duration') && d.genre !== 'sport' && <div key="p" className="metric"><span>平均ペース</span><strong className={p ? '' : 'none'}>{p || `-'--"`}<small>/km</small></strong></div>,
      ].filter(Boolean);

  return (
    <main className="page form">
      <Header
        title={editId ? '記録を編集' : '記録する'} onBack={leave}
        right={!editId && d.touched ? <button className="text-btn" onClick={async () => { if (await ask('入力内容をクリアしますか？', 'クリアする')) { stash.current = {}; setDraft('new', draftFor(d.genre)); } }}>クリア</button> : null}
      />
      <GenreTabs value={d.genre} onChange={switchGenre} />

      <div className="label-row">
        <h2 className="label">種類を選択</h2>
        <div className="when">
          <label className="pill">{d.date === today() ? '今日' : mdw(d.date)}<input type="date" aria-label="日付" value={d.date} max={today()} onChange={(e) => isKey(e.target.value) && e.target.value <= today() && set({ date: e.target.value })} /></label>
          <label className="pill">{d.startTime || '開始時刻'}<input type="time" aria-label="開始時刻" value={d.startTime} onChange={(e) => set({ startTime: e.target.value })} /></label>
        </div>
      </div>

      {strength ? (
        <>
          {d.entries.map((e, i) => (
            <EntryEditor key={`${e.exerciseId}-${i}`} entry={e} last={lastSets(s.records, e.exerciseId, d.id)}
              onChange={(n) => set({ entries: d.entries.map((x, j) => (j === i ? n : x)) })} onRemove={() => set({ entries: d.entries.filter((_, j) => j !== i) })} />
          ))}
          <button className="card choose" onClick={pick}><Icon name="plus" size={24} color="#1f998f" /><b>種目を{d.entries.length ? '追加' : '選ぶ'}</b><Icon name="right" size={18} color="#5b6b78" /></button>
          {!d.entries.length && !editId && templates.length > 0 && (
            <div className="from-tpl">
              <span>テンプレートから始める</span>
              <div>{templates.map((t) => <button key={t.id} className="btn ghost" onClick={() => setDraft('new', { ...draftFromTemplate(t, d.date), memo: d.memo, photoIds: d.photoIds, startTime: d.startTime })}>{t.name}</button>)}</div>
            </div>
          )}
        </>
      ) : (
        <button className="card choose" onClick={pick}>
          {d.entries[0] ? <ExIcon name={d.entries[0].icon} size={34} /> : <Icon name="plus" size={24} color="#1f998f" />}
          <b>{d.entries[0]?.name ?? '種目を選ぶ'}</b><Icon name="right" size={18} color="#5b6b78" />
        </button>
      )}

      {has('sessionType') && !strength && (
        <Chips label="内容" value={d.sessionType} onChange={(v) => set({ sessionType: v === d.sessionType ? '' : v })} options={['試合', '練習', '遊び'].map((k) => ({ key: k, label: k }))} />
      )}
      {!strength && has('sets') && d.entries[0] && (
        <EntryEditor hideHead entry={d.entries[0].sets.length ? d.entries[0] : { ...d.entries[0], sets: [{ weight: null, reps: null }] }} last={lastSets(s.records, d.entries[0].exerciseId, d.id)} onChange={(n) => set({ entries: [n] })} />
      )}
      {metrics.length > 0 && <div className="card metrics">{metrics}</div>}
      <div className="pair">
        {has('heartRate') && <label className="card cell"><span>平均心拍数</span><strong><NumInput label="平均心拍数" value={d.heartRate} int max={250} onChange={(heartRate) => set({ heartRate })} /><small>bpm</small></strong></label>}
        {has('calories') && <label className="card cell"><span>消費カロリー</span><strong><NumInput label="消費カロリー" value={d.calories} int max={9999} onChange={(calories) => set({ calories })} /><small>kcal</small></strong></label>}
        {d.custom.map((c, i) => (
          <label className="card cell" key={c.id}><span>{c.label}</span><strong><input className="num" aria-label={c.label} placeholder="–" value={c.value} maxLength={20} onChange={(e) => set({ custom: d.custom.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} /><small>{c.unit}</small></strong></label>
        ))}
      </div>
      {strength && <label className="card cell"><span>ワークアウト名（任意）</span><input value={d.title} maxLength={30} placeholder="例：上半身" onChange={(e) => set({ title: e.target.value })} /></label>}
      <label className="card cell"><span>メモ（任意）</span><textarea rows={2} value={d.memo} maxLength={1000} placeholder="調子や気づいたこと" onChange={(e) => set({ memo: e.target.value })} /></label>
      <div className="card cell">
        <span>写真（任意）</span>
        <div className="photos">
          {d.photoIds.map((id) => (
            <div key={id} className="photo-wrap">
              <Photo id={id} />
              <button className="photo-x" aria-label="写真を外す" onClick={() => set({ photoIds: d.photoIds.filter((x) => x !== id) })}><Icon name="close" size={12} sw={3} /></button>
            </div>
          ))}
          {d.photoIds.length < MAX_PHOTOS && <button className="photo add" aria-label="写真を追加" onClick={() => file.current?.click()}><Icon name="camera" size={26} color="#a4b1bc" /></button>}
          <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => void addPhotos(e.target.files)} />
        </div>
      </div>
      <button className="btn block big-btn" onClick={save}>保存する</button>
      {time && <DurationSheet value={d.durationSec} onDone={(durationSec) => set({ durationSec })} onClose={() => setTime(false)} />}
    </main>
  );
}

/** 指定した日の記録を新しく始める */
export const recordOn = (date: string) =>
  beginRecord(() => {
    const g = [...getState().records].sort(byDateDesc)[0]?.genre ?? 'strength';
    return g === 'strength' ? blankDraft(g, date) : draftFor(g, date);
  });
