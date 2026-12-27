import { useState } from 'react';
import { ExIcon, Icon } from '../components/Icon';
import { ask, Chips, Header, toast } from '../components/ui';
import { beginRecord, Photo } from '../components/record';
import { addTime, jpFull, mdw } from '../lib/date';
import { clock, GENRES, genreLabel, num, pace, recordDetail, recordLabel, timeRange, uid, volume } from '../lib/format';
import { byDateDesc } from '../lib/stats';
import { back, navigate, useRoute } from '../router';
import { deleteRecord, draftFromRecord, saveTemplate, useApp } from '../store';
import type { Genre, WorkoutRecord } from '../types';

export const recordIcon = (r: WorkoutRecord) => (r.genre === 'strength' ? 'dumbbell' : r.entries[0]?.icon === 'shoe' ? 'run' : (r.entries[0]?.icon ?? 'star'));

export const RecordRow = ({ r }: { r: WorkoutRecord }) => (
  <button className="card rec" onClick={() => navigate(`/records/${r.id}`)}>
    <ExIcon name={recordIcon(r)} size={38} />
    <span className="rec-main"><small>{mdw(r.date)}</small><b>{recordLabel(r)}</b><small>{recordDetail(r)}</small></span>
    <Icon name="right" size={16} color="#5b6b78" />
  </button>
);

export function Records() {
  const s = useApp();
  const { query } = useRoute();
  const name = query.get('name') ?? '';
  const genre = (query.get('genre') ?? 'all') as Genre | 'all';
  const [limit, setLimit] = useState(50);
  const list = s.records.filter((r) => (genre === 'all' || r.genre === genre) && (!name || r.entries.some((e) => e.name === name))).sort(byDateDesc);
  return (
    <main className="page">
      <Header title="記録一覧" right={<button className="icon-btn" aria-label="統計" onClick={() => navigate('/stats')}><Icon name="chart" size={22} /></button>} />
      <Chips label="ジャンルで絞り込み" value={genre} onChange={(g) => navigate(`/records${g === 'all' ? '' : `?genre=${g}`}`, true)} options={[{ key: 'all', label: 'すべて' }, ...GENRES]} />
      {name && <button className="filter" onClick={() => navigate(`/records?genre=${genre}`, true)}>「{name}」で絞り込み中 <Icon name="close" size={14} /></button>}
      <div className="stack tight">{list.slice(0, limit).map((r) => <RecordRow key={r.id} r={r} />)}</div>
      {list.length > limit && <button className="btn ghost block" onClick={() => setLimit(limit + 50)}>もっと見る</button>}
      {!list.length && <div className="empty"><p>まだ記録がありません</p><button className="btn" onClick={() => navigate('/record')}>記録する</button></div>}
    </main>
  );
}

export function RecordDetail({ id }: { id: string }) {
  const s = useApp();
  const r = s.records.find((x) => x.id === id);
  if (!r) return <main className="page"><Header title="記録" /><p className="empty">この記録は見つかりませんでした</p></main>;
  const p = r.genre !== 'sport' ? pace(r.durationSec, r.distanceKm) : '';
  const items: [string, string, string][] = [];
  if (r.durationSec != null) items.push(['時間', clock(r.durationSec), '']);
  if (r.distanceKm != null) items.push(['距離', String(r.distanceKm), 'km']);
  if (p) items.push(['平均ペース', p, '/km']);
  if (r.genre === 'strength' && volume(r)) items.push(['総重量', num(volume(r)), 'kg']);
  if (r.heartRate != null) items.push(['平均心拍数', String(r.heartRate), 'bpm']);
  if (r.calories != null) items.push(['消費カロリー', num(r.calories), 'kcal']);
  if (r.sessionType) items.push(['内容', r.sessionType, '']);
  r.custom.forEach((c) => items.push([c.label, c.value, c.unit]));

  return (
    <main className="page">
      <Header title="記録の詳細" right={<button className="text-btn" onClick={() => navigate(`/record/edit/${id}`)}>編集</button>} />
      <section className="card rec-hero">
        <ExIcon name={recordIcon(r)} size={44} />
        <div><small>{genreLabel(r.genre)}</small><b>{recordLabel(r)}</b><span>{jpFull(r.date)} {r.startTime && timeRange(r.startTime, r.durationSec ? addTime(r.startTime, r.durationSec) : '')}</span></div>
      </section>
      {items.length > 0 && <div className="pair">{items.map(([k, v, u]) => <div className="card cell" key={k}><span>{k}</span><strong>{v}<small>{u}</small></strong></div>)}</div>}
      {r.entries.filter((e) => e.sets.length).map((e, i) => (
        <section className="card entry" key={i}>
          <div className="entry-head"><ExIcon name={e.icon} size={24} /><b>{e.name}</b></div>
          <ul className="set-list">{e.sets.map((x, j) => <li key={j}><span className="set-no">{j + 1}</span>{x.weight != null && <><b>{x.weight}</b> kg ×</>} <b>{x.reps}</b> {e.repUnit}</li>)}</ul>
        </section>
      ))}
      {r.memo && <div className="card cell"><span>メモ</span><p className="memo">{r.memo}</p></div>}
      {r.photoIds.length > 0 && <div className="card cell"><span>写真</span><div className="photos">{r.photoIds.map((x) => <Photo key={x} id={x} />)}</div></div>}
      <button className="btn block" onClick={() => void beginRecord(() => draftFromRecord(r))}>同じ内容で記録する</button>
      <button className="btn ghost block" onClick={() => {
        const name = r.genre === 'strength' ? `${r.title || r.entries[0].name}トレーニング` : `${r.entries[0]?.name ?? '運動'}${r.distanceKm ? ` ${r.distanceKm}km` : ''}`;
        saveTemplate({ id: uid(), name, genre: r.genre, durationMin: r.durationSec ? Math.round(r.durationSec / 60) : null, distanceKm: r.distanceKm, entries: r.entries });
        toast(`テンプレート「${name}」を保存しました`);
      }}>テンプレートとして保存</button>
      <button className="btn text-danger block" onClick={async () => {
        if (!(await ask('この記録を削除しますか？'))) return;
        deleteRecord(id);
        toast('記録を削除しました');
        back('/records');
      }}>この記録を削除</button>
    </main>
  );
}
