import { useEffect, useState } from 'react';
import { getPhoto } from '../lib/db';
import { clock, planLabel, templateNote, timeRange } from '../lib/format';
import { mdw } from '../lib/date';
import { maxWeight } from '../lib/stats';
import { gameOf } from '../lib/game';
import { personalBests, weekProgress } from '../lib/stats';
import { ask, NumInput, Sheet } from './ui';
import { ExIcon, GENRE_ICON, HexBadge, Icon, Trophy } from './Icon';
import { Ring } from './charts';
import { navigate } from '../router';
import { draftFromPlan, getState, setDraft, useApp } from '../store';
import type { Draft, Entry, Plan, SetRow, WorkoutRecord } from '../types';

/** 入力途中の記録があれば確認してから、新しい下書きで記録画面を開く */
export async function beginRecord(make: () => Draft) {
  if (getState().drafts.new?.touched && !(await ask('入力途中の記録があります。破棄して新しく始めますか？', '新しく始める', false))) return;
  const d = make();
  setDraft('new', d);
  navigate(`/record?date=${d.date}`);
}

export function Photo({ id, className }: { id: string; className?: string }) {
  const [src, setSrc] = useState('');
  const [big, setBig] = useState(false);
  useEffect(() => {
    let live = true;
    getPhoto(id).then((d) => live && setSrc(d ?? ''), () => {});
    return () => void (live = false);
  }, [id]);
  return (
    <>
      <button className={`photo ${className ?? ''}`} aria-label="写真を拡大" onClick={() => setBig(true)}>{src && <img src={src} alt="運動の写真" />}</button>
      {big && <Sheet title="写真" onClose={() => setBig(false)}><img className="photo-big" src={src} alt="運動の写真" /></Sheet>}
    </>
  );
}

/** 1種目分のセット入力（記録・テンプレート共用） */
export function EntryEditor({ entry, onChange, onRemove, last, hideHead }: {
  entry: Entry; onChange: (e: Entry) => void; onRemove?: () => void; last?: { date: string; sets: SetRow[] } | null; hideHead?: boolean;
}) {
  const set = (i: number, p: Partial<SetRow>) => onChange({ ...entry, sets: entry.sets.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  return (
    <section className="card entry" aria-label={entry.name}>
      {!hideHead && (
        <div className="entry-head">
          <ExIcon name={entry.icon} size={24} />
          <b>{entry.name}</b>
          {onRemove && <button className="icon-btn" aria-label={`${entry.name}を外す`} onClick={onRemove}><Icon name="close" size={16} color="#8a98a4" /></button>}
        </div>
      )}
      {last && (
        <p className="hint">
          前回 {mdw(last.date)}：{maxWeight(last.sets) > 0 && `${maxWeight(last.sets)}kg × `}
          {last.sets.find((s) => (s.weight ?? 0) === maxWeight(last.sets))?.reps ?? 0}{entry.repUnit}・{last.sets.length}セット
        </p>
      )}
      <div className="sets">
        {entry.sets.map((s, i) => (
          <div className="set" key={i}>
            <span className="set-no">{i + 1}</span>
            <label><NumInput label={`${i + 1}セット目の重量`} value={s.weight} max={999} onChange={(weight) => set(i, { weight })} /><small>kg</small></label>
            <span className="x">×</span>
            <label><NumInput label={`${i + 1}セット目の${entry.repUnit === '秒' ? '秒数' : '回数'}`} value={s.reps} int max={9999} onChange={(reps) => set(i, { reps })} /><small>{entry.repUnit}</small></label>
            <button className="icon-btn" aria-label={`${i + 1}セット目を削除`} disabled={entry.sets.length === 1} onClick={() => onChange({ ...entry, sets: entry.sets.filter((_, j) => j !== i) })}>
              <Icon name="trash" size={17} color="#8a98a4" />
            </button>
          </div>
        ))}
      </div>
      <button className="btn soft block" onClick={() => onChange({ ...entry, sets: [...entry.sets, { ...(entry.sets[entry.sets.length - 1] ?? { weight: null, reps: null }) }] })}>
        <Icon name="plus" size={16} /> セットを追加
      </button>
    </section>
  );
}

export function DurationSheet({ value, onDone, onClose }: { value: number | null; onDone: (v: number | null) => void; onClose: () => void }) {
  const v = value ?? 0;
  const [h, setH] = useState<number | null>(Math.floor(v / 3600) || null);
  const [m, setM] = useState<number | null>(value ? Math.floor((v % 3600) / 60) : null);
  const [s, setS] = useState<number | null>(v % 60 || null);
  const total = (h ?? 0) * 3600 + (m ?? 0) * 60 + (s ?? 0);
  return (
    <Sheet title="時間" onClose={onClose}>
      <div className="hms">
        <label><NumInput label="時間" value={h} int max={23} placeholder="0" onChange={setH} /><small>時間</small></label>
        <label><NumInput label="分" value={m} int max={999} placeholder="0" onChange={setM} autoFocus /><small>分</small></label>
        <label><NumInput label="秒" value={s} int max={59} placeholder="0" onChange={setS} /><small>秒</small></label>
      </div>
      <div className="quick">
        {[15, 20, 30, 45, 60, 90].map((q) => (
          <button key={q} onClick={() => { onDone(q * 60); onClose(); }}>{q}分</button>
        ))}
      </div>
      <button className="btn block" onClick={() => { onDone(total || null); onClose(); }}>{total ? `${clock(total)} で決定` : '未入力にする'}</button>
    </Sheet>
  );
}

export function PlanSheet({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const s = useApp();
  const t = s.templates.find((x) => x.id === plan.templateId);
  const ex = s.exercises.find((x) => x.id === plan.exerciseId);
  return (
    <Sheet title={planLabel(plan)} onClose={onClose}>
      <p className="plan-meta"><Icon name="calendar" size={18} /> {mdw(plan.date)} {timeRange(plan.startTime, plan.endTime)}</p>
      {t && t.entries.length > 0 && t.genre === 'strength' ? (
        <ul className="list-plain">
          {t.entries.map((e, i) => <li key={i}><ExIcon name={e.icon} size={22} /><span>{e.name}</span><small>{e.sets.length}セット × {e.sets[0]?.reps ?? '–'}{e.repUnit}</small></li>)}
        </ul>
      ) : (
        <p className="muted">{t ? templateNote(t) || t.name : ex ? ex.name : '運動の内容は記録するときに選べます。'}</p>
      )}
      <button className="btn block" onClick={() => { onClose(); void beginRecord(() => draftFromPlan(plan)); }}>記録する</button>
      <button className="btn ghost block" onClick={() => { onClose(); navigate(`/plan/${plan.id}`); }}>予定を編集</button>
    </Sheet>
  );
}

export const planIcon = (p: Plan) => {
  const ex = getState().exercises.find((e) => e.id === p.exerciseId);
  return ex?.icon ?? (p.genre === 'cardio' ? 'run' : GENRE_ICON[p.genre]);
};

/* ---------- 保存後のお祝い ---------- */
interface Party { gained: number; from: number; to: number; title: string; bests: string[]; badges: ReturnType<typeof gameOf>['badges']; date: string }
let show: (p: Party) => void = () => {};

export function celebrate(before: ReturnType<typeof gameOf>, rec: WorkoutRecord) {
  const s = getState();
  const after = gameOf(s);
  show({
    gained: after.total - before.total, from: before.level, to: after.level, title: after.title, bests: personalBests(s.records, rec),
    badges: after.badges.filter((b) => b.got && !before.badges.find((x) => x.id === b.id)?.got), date: rec.date,
  });
}

export function Celebration() {
  const s = useApp();
  const [p, setP] = useState<Party | null>(null);
  show = setP;
  if (!p) return null;
  const w = weekProgress(s, p.date);
  return (
    <Sheet onClose={() => setP(null)}>
      <div className="party">
        <Ring rate={w.rate} size={104} />
        <h2>{p.to > p.from ? `レベル ${p.to} に到達！` : 'おつかれさまでした！'}</h2>
        <p>{p.to > p.from ? `称号「${p.title}」・この調子です` : w.count >= w.goal ? `週間目標を達成（${w.count}日）` : `この週の運動 ${w.count} / ${w.goal}日`}</p>
        {p.gained > 0 && <span className="exp-pill">+{p.gained} EXP</span>}
        {p.bests.map((b) => <p key={b} className="best"><Icon name="flame" size={18} color="#1f998f" /> 自己ベスト更新：{b}</p>)}
        {p.badges.length > 0 && (
          <div className="badges">
            {p.badges.slice(0, 4).map((b) => <div key={b.id} className="badge">{b.shape === 'hex' ? <HexBadge color={b.color} got /> : <Trophy color={b.color} got />}<span>{b.label}</span></div>)}
          </div>
        )}
      </div>
      <button className="btn block" onClick={() => setP(null)}>閉じる</button>
    </Sheet>
  );
}
