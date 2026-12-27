import { useState } from 'react';
import { ask, GenreTabs, Header, toast } from '../components/ui';
import { addDays, addTime, isKey, today } from '../lib/date';
import { GENRES, shortTitle, uid } from '../lib/format';
import { back, useRoute } from '../router';
import { deletePlan, savePlans, useApp } from '../store';
import type { Genre, Plan } from '../types';

export function PlanEdit({ id }: { id?: string }) {
  const s = useApp();
  const { query } = useRoute();
  const old = s.plans.find((p) => p.id === id);
  const q = query.get('date');
  const [p, setP] = useState<Plan>(() => old ?? {
    id: uid(), date: isKey(q) ? q : today(), startTime: '19:00', endTime: '19:30', genre: 'strength', title: '', templateId: '', exerciseId: '', groupId: '',
  });
  const [weeks, setWeeks] = useState(1);
  const set = (x: Partial<Plan>) => setP({ ...p, ...x });
  const templates = s.templates.filter((t) => t.genre === p.genre);
  const exercises = s.exercises.filter((e) => e.genre === p.genre);
  const choice = p.templateId ? `t:${p.templateId}` : p.exerciseId ? `e:${p.exerciseId}` : '';

  const choose = (v: string) => {
    if (v.startsWith('t:')) {
      const t = templates.find((x) => x.id === v.slice(2))!;
      set({ templateId: t.id, exerciseId: '', title: shortTitle(t) || t.name, endTime: p.startTime && t.durationMin ? addTime(p.startTime, t.durationMin * 60) : p.endTime });
    } else {
      const e = exercises.find((x) => x.id === v.slice(2));
      set({ templateId: '', exerciseId: e?.id ?? '', title: e?.name ?? '' });
    }
  };
  const save = () => {
    if (!isKey(p.date)) return toast('日付を入力してください');
    const base: Plan = { ...p, title: p.title.trim() || GENRES.find((g) => g.key === p.genre)!.long, endTime: p.startTime ? p.endTime : '' };
    const groupId = weeks > 1 ? uid() : base.groupId;
    savePlans(Array.from({ length: weeks }, (_, i) => ({ ...base, id: i ? uid() : base.id, groupId, date: addDays(base.date, 7 * i) })));
    toast(weeks > 1 ? `${weeks}週分の予定を追加しました` : '予定を保存しました');
    back('/calendar');
  };
  const remove = async () => {
    if (!old) return;
    const later = !!old.groupId && s.plans.some((x) => x.groupId === old.groupId && x.date > old.date);
    if (!(await ask('この予定を削除しますか？'))) return;
    const all = later && (await ask('これ以降の繰り返しの予定も削除しますか？', '以降もすべて削除'));
    deletePlan(old, all);
    toast('予定を削除しました');
    back('/calendar');
  };

  if (id && !old) return <main className="page"><Header title="予定" /><p className="empty">この予定は見つかりませんでした</p></main>;
  return (
    <main className="page form">
      <Header title={old ? '予定を編集' : '予定を追加'} />
      <GenreTabs value={p.genre} onChange={(genre: Genre) => genre !== p.genre && set({ genre, templateId: '', exerciseId: '', title: '' })} />
      <div className="card fields">
        <label><span>内容</span>
          <select value={choice} onChange={(e) => choose(e.target.value)}>
            <option value="">記録するときに決める</option>
            {templates.length > 0 && <optgroup label="テンプレート">{templates.map((t) => <option key={t.id} value={`t:${t.id}`}>{t.name}</option>)}</optgroup>}
            <optgroup label="種目">{exercises.map((t) => <option key={t.id} value={`e:${t.id}`}>{t.name}</option>)}</optgroup>
          </select>
        </label>
        <label><span>予定名</span><input value={p.title} maxLength={30} placeholder={p.genre === 'strength' ? '例：上半身' : '例：朝ラン'} onChange={(e) => set({ title: e.target.value })} /></label>
      </div>
      <div className="card fields">
        <label><span>日付</span><input type="date" value={p.date} onChange={(e) => set({ date: e.target.value })} /></label>
        <label><span>開始</span><input type="time" value={p.startTime} onChange={(e) => set({ startTime: e.target.value })} /></label>
        <label><span>終了</span><input type="time" value={p.endTime} disabled={!p.startTime} onChange={(e) => set({ endTime: e.target.value })} /></label>
        {!old && (
          <label><span>繰り返し</span>
            <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
              <option value={1}>なし</option><option value={4}>毎週（4週間）</option><option value={8}>毎週（8週間）</option><option value={13}>毎週（3か月）</option>
            </select>
          </label>
        )}
      </div>
      <button className="btn block big-btn" onClick={save}>保存する</button>
      {old && <button className="btn text-danger block" onClick={() => void remove()}>この予定を削除</button>}
    </main>
  );
}
