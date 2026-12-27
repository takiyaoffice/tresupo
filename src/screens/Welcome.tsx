import { useState } from 'react';
import { Icon } from '../components/Icon';
import { NumInput, toast } from '../components/ui';
import { navigate } from '../router';
import { start, type Setup } from '../store';

/** 初回起動時のプロフィール入力 */
export function Welcome() {
  const [f, setF] = useState<Setup>({ name: '', age: null, height: null, weight: null, targetWeight: null, targetFat: null, weeklyDays: 5 });
  const set = (p: Partial<Setup>) => setF({ ...f, ...p });
  const bad = (v: number | null, min: number) => v != null && v < min;
  const save = () => {
    if (!f.name.trim()) return toast('名前を入力してください');
    if (bad(f.height, 100)) return toast('身長の値を確認してください');
    if (bad(f.weight, 20)) return toast('体重の値を確認してください');
    if (bad(f.targetWeight, 30)) return toast('目標体重の値を確認してください');
    if (bad(f.targetFat, 3)) return toast('目標体脂肪率の値を確認してください');
    start(f);
    navigate('/', true);
  };
  return (
    <main className="page form welcome">
      <div className="welcome-head">
        <Icon name="run" size={52} color="#1f998f" />
        <h1>トレサポへようこそ</h1>
        <p className="muted">入力した内容はこの端末の中だけに保存されます。</p>
      </div>
      <h2 className="label">プロフィール</h2>
      <div className="card fields">
        <label><span>名前</span><input value={f.name} maxLength={12} placeholder="ニックネーム可" onChange={(e) => set({ name: e.target.value })} /></label>
        <label><span>年齢（任意）</span><span className="with-unit"><NumInput label="年齢" value={f.age} int max={120} onChange={(age) => set({ age })} />歳</span></label>
        <label><span>身長（任意）</span><span className="with-unit"><NumInput label="身長" value={f.height} max={250} onChange={(height) => set({ height })} />cm</span></label>
        <label><span>現在の体重（任意）</span><span className="with-unit"><NumInput label="現在の体重" value={f.weight} max={300} onChange={(weight) => set({ weight })} />kg</span></label>
      </div>
      <h2 className="label">3か月の目標（任意）</h2>
      <div className="card fields">
        <label><span>目標体重</span><span className="with-unit"><NumInput label="目標体重" value={f.targetWeight} max={300} onChange={(targetWeight) => set({ targetWeight })} />kg</span></label>
        <label><span>目標体脂肪率</span><span className="with-unit"><NumInput label="目標体脂肪率" value={f.targetFat} max={60} onChange={(targetFat) => set({ targetFat })} />%</span></label>
      </div>
      <h2 className="label">週間の運動日数</h2>
      <div className="card">
        <div className="days7" role="group" aria-label="週間の運動日数">{[1, 2, 3, 4, 5, 6, 7].map((n) => <button key={n} aria-pressed={f.weeklyDays === n} onClick={() => set({ weeklyDays: n })}>{n}</button>)}</div>
        <p className="hint">週4〜5日がおすすめです。あとから変更できます。</p>
      </div>
      <button className="btn block big-btn" onClick={save}>はじめる</button>
      <button className="btn ghost block" onClick={() => navigate('/backup')}>バックアップから復元する</button>
    </main>
  );
}
