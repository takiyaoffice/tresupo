import { useState } from 'react';
import { ask, Header, NumInput, toast, useToday } from '../components/ui';
import { Icon } from '../components/Icon';
import { diffDays, isKey, jpFull, mdw } from '../lib/date';
import { uid } from '../lib/format';
import { latest } from '../lib/stats';
import { deleteBody, getState, saveBody, useApp } from '../store';
import type { BodyEntry } from '../types';

const formFor = (date: string): BodyEntry => {
  const e = getState().bodies.find((b) => b.date === date);
  // 初期プロフィールの体重は「記録」ではないので、上書き時は新しい記録として扱う
  return e ? { ...e, id: e.id === 'initial' ? uid() : e.id } : { id: uid(), date, weight: null, bodyFat: null, memo: '' };
};

export function Body() {
  const s = useApp();
  const t = useToday();
  const [f, setF] = useState(() => formFor(t));
  const [limit, setLimit] = useState(14);
  const before = s.bodies.filter((b) => b.date < f.date);
  const lastW = latest(before.length ? before : s.bodies, 'weight').value;
  const fat = latest(s.bodies, 'bodyFat');
  const list = [...s.bodies].sort((a, b) => b.date.localeCompare(a.date));
  const exists = s.bodies.some((b) => b.date === f.date);
  const save = () => {
    if (f.weight == null && f.bodyFat == null) return toast('体重か体脂肪率を入力してください');
    if (f.weight != null && (f.weight < 20 || f.weight > 300)) return toast('体重の値を確認してください');
    if (f.bodyFat != null && (f.bodyFat < 2 || f.bodyFat > 70)) return toast('体脂肪率の値を確認してください');
    const had = { ...getState().achieved };
    saveBody({ ...f, memo: f.memo.trim() });
    const now = getState().achieved;
    toast((!had.weight && now.weight) || (!had.bodyFat && now.bodyFat) ? '目標達成！おめでとうございます' : '身体データを保存しました');
  };
  return (
    <main className="page form">
      <Header title="身体データを記録" />
      <label className="card body-in"><span>体重</span><NumInput label="体重" value={f.weight} max={300} placeholder={lastW?.toFixed(1) ?? '0.0'} onChange={(weight) => setF({ ...f, weight })} /><small>kg</small></label>
      <label className="card body-in"><span>体脂肪率<em>{fat.date ? `前回 ${fat.value}%・${diffDays(t, fat.date) || '今'}${diffDays(t, fat.date) ? '日前' : '日'}` : '週1回が目安'}</em></span><NumInput label="体脂肪率" value={f.bodyFat} max={70} placeholder={fat.value?.toFixed(1) ?? '–'} onChange={(bodyFat) => setF({ ...f, bodyFat })} /><small>%</small></label>
      <label className="card body-in date"><span>日付</span><b>{jpFull(f.date)}</b><input type="date" aria-label="日付" value={f.date} max={t} onChange={(e) => isKey(e.target.value) && e.target.value <= t && setF(formFor(e.target.value))} /></label>
      <hr />
      <h2 className="label">メモ（任意）</h2>
      <textarea className="card" rows={2} value={f.memo} maxLength={300} aria-label="メモ" placeholder="朝食前に測定" onChange={(e) => setF({ ...f, memo: e.target.value })} />
      <button className="btn block big-btn" onClick={save}>{exists ? '上書き保存する' : '保存する'}</button>

      <h2 className="label">過去のデータ</h2>
      <div className="card flush">
        {list.slice(0, limit).map((b) => (
          <div className="hist" key={b.id}>
            <button className="hist-main" aria-label={`${mdw(b.date)}のデータを編集`} onClick={() => { setF(formFor(b.date)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              <span>{mdw(b.date)}{(b.memo || b.id === 'initial') && <small>{b.memo || '初期プロフィール'}</small>}</span>
              <b>{b.weight != null ? `${b.weight.toFixed(1)} kg` : '–'}</b><b>{b.bodyFat != null ? `${b.bodyFat.toFixed(1)} %` : '–'}</b>
            </button>
            <button className="icon-btn" aria-label={`${mdw(b.date)}のデータを削除`} onClick={async () => { if (await ask(`${mdw(b.date)}のデータを削除しますか？`)) { deleteBody(b.id); setF(formFor(f.date)); toast('削除しました'); } }}><Icon name="trash" size={17} color="#8a98a4" /></button>
          </div>
        ))}
        {!list.length && <p className="empty small">まだデータがありません</p>}
      </div>
      {list.length > limit && <button className="btn ghost block" onClick={() => setLimit(limit + 30)}>もっと見る</button>}
    </main>
  );
}
