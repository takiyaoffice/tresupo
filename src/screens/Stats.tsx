import { useState } from 'react';
import { GENRE_ICON, Icon } from '../components/Icon';
import { Chips, Header, useToday } from '../components/ui';
import { BarChart, LineChart } from '../components/charts';
import { addDays, diffDays, md } from '../lib/date';
import { GENRES, num, round, signed } from '../lib/format';
import { byDateDesc, periodStats, shiftPeriod, strengthSeries, type Period } from '../lib/stats';
import { navigate, useRoute } from '../router';
import { useApp } from '../store';

const PERIODS: { key: Period; label: string }[] = [{ key: 'week', label: '週' }, { key: 'month', label: '月' }, { key: 'year', label: '年' }];
const hm = (min: number) => (min >= 60 ? <>{Math.floor(min / 60)}<small>時間</small>{min % 60 > 0 && <>{min % 60}<small>分</small></>}</> : <>{min}<small>分</small></>);

export function Stats() {
  const s = useApp();
  const t = useToday();
  const { query } = useRoute();
  const q = query.get('p');
  const p: Period = q === 'week' || q === 'year' ? q : 'month';
  const [anchor, setAnchor] = useState(t);
  const st = periodStats(s, p, anchor);
  const title = p === 'week' ? `${md(st.from)} 〜 ${md(st.to)}` : p === 'month' ? `${st.from.slice(0, 4)}年${Number(st.from.slice(5, 7))}月` : `${st.from.slice(0, 4)}年`;
  const max = Math.max(1, ...st.genres.values());
  return (
    <main className="page">
      <Header title="統計" />
      <div className="seg"><Chips label="期間" options={PERIODS} value={p} onChange={(k) => { setAnchor(t); navigate(`/stats?p=${k}`, true); }} /></div>
      <div className="month-nav narrow">
        <button className="icon-btn" aria-label="前の期間" onClick={() => setAnchor(shiftPeriod(p, anchor, -1))}><Icon name="left" size={18} sw={2.2} /></button>
        <h2>{title}</h2>
        <button className="icon-btn" aria-label="次の期間" disabled={st.to >= t} onClick={() => setAnchor(shiftPeriod(p, anchor, 1))}><Icon name="right" size={18} sw={2.2} /></button>
      </div>
      <section className="card">
        <h2>運動日数</h2>
        <div className="metric-head"><strong className="big">{st.count}<small>日 / {st.target} 日</small></strong><span>達成率 {st.rate}%</span></div>
        <BarChart bars={st.bars} unit={p === 'year' ? '日' : '分'} every={p === 'month' ? 7 : 1} label={p === 'year' ? '月ごとの運動日数' : '日ごとの運動時間'} />
        <p className="hint">{p === 'year' ? '棒の高さは月ごとの運動日数' : '棒の高さは1日の運動時間（薄い棒は時間の入力なし）'}</p>
      </section>

      <h2 className="label">よく行った種目 TOP3</h2>
      <div className="card flush top3">
        {st.top.map((x, i) => (
          <button className="row" key={x.name} onClick={() => navigate(x.genre === 'strength' ? '/records?genre=strength' : `/records?genre=${x.genre}&name=${encodeURIComponent(x.name)}`)}>
            <i>{i + 1}</i><span className="row-main">{x.name}</span><span>{x.count} 回</span><Icon name="right" size={14} color="#8a98a4" />
          </button>
        ))}
        {!st.top.length && <p className="empty small">この期間の記録はありません</p>}
      </div>

      <section className="card">
        <h2>ジャンル別の回数</h2>
        <ul className="genre-bars">
          {GENRES.map((g) => {
            const n = st.genres.get(g.key) ?? 0;
            return <li key={g.key}><Icon name={GENRE_ICON[g.key]} size={18} color="#1f998f" /><span>{g.label}</span><div><i style={{ width: `${(n / max) * 100}%` }} /></div><b>{n} 回</b></li>;
          })}
        </ul>
      </section>
      <section className="card">
        <h2>運動時間の推移</h2>
        <div className="metric-head"><strong className="big">{hm(st.minutes)}</strong><span>{st.count ? `1日平均 ${Math.round(st.minutes / st.count)}分` : ''}</span></div>
        <BarChart bars={st.trend} unit="分" label="運動時間の推移" />
      </section>
      <Strength />
    </main>
  );
}

function Strength() {
  const s = useApp();
  const t = useToday();
  const seen = new Map<string, string>();
  [...s.records].sort(byDateDesc).forEach((r) => r.entries.forEach((e) => e.sets.some((x) => x.weight) && !seen.has(e.exerciseId) && seen.set(e.exerciseId, e.name)));
  const [id, setId] = useState('');
  const cur = seen.has(id) ? id : [...seen.keys()][0];
  const pts = cur ? strengthSeries(s.records, cur) : [];
  const best = Math.max(0, ...pts.map((p) => p.value));
  const from = pts[0] && diffDays(t, pts[0].date) >= 14 ? pts[0].date : addDays(t, -14);
  return (
    <section className="card">
      <div className="card-head">
        <h2>筋力の伸び</h2>
        {cur && <select className="span" aria-label="種目" value={cur} onChange={(e) => setId(e.target.value)}>{[...seen].map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}
      </div>
      {cur ? (
        <>
          <div className="metric-head"><strong className="big">{num(best)}<small>kg 自己ベスト</small></strong>{pts.length > 1 && <span>初回比 <em className={best > pts[0].value ? 'good' : ''}>{signed(round(best - pts[0].value))} kg</em></span>}</div>
          <LineChart points={pts} unit="kg" from={from} to={t} label="最大重量の推移" />
        </>
      ) : <p className="empty small">筋トレで重量を記録すると、種目ごとの伸びが表示されます</p>}
    </section>
  );
}
