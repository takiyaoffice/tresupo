import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Bar, Row, useToday } from '../components/ui';
import { BarChart, LineChart } from '../components/charts';
import { addDays, addMonths, diffDays, md, mdw, weekStart } from '../lib/date';
import { num, round, signed } from '../lib/format';
import { goalRate, goalReached, latest, series, type Metric } from '../lib/stats';
import { navigate, useRoute } from '../router';
import { goalEnd, useApp } from '../store';

type Span = '1' | '3' | '12' | 'all';
const TABS = [['weight', '体重'], ['fat', '体脂肪率'], ['kcal', 'カロリー']] as const;
export const INFO = { weight: { name: '体重', unit: 'kg' }, bodyFat: { name: '体脂肪率', unit: '%' } };

export function Progress() {
  const { query } = useRoute();
  const tab = query.get('tab') ?? 'weight';
  const [span, setSpan] = useState<Span>('1');
  return (
    <main className="page tabbed">
      <div className="tabs" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => navigate(`/progress${k === 'weight' ? '' : `?tab=${k}`}`, true)}>{l}</button>)}
      </div>
      {tab === 'weight' && <><MetricCard metric="weight" span={span} setSpan={setSpan} /><MetricCard metric="bodyFat" span={span} setSpan={setSpan} /><GoalCard metrics={['weight', 'bodyFat']} /></>}
      {tab === 'fat' && <><MetricCard metric="bodyFat" span={span} setSpan={setSpan} /><GoalCard metrics={['bodyFat']} /><History /></>}
      {tab === 'kcal' && <Calories />}
      <div className="card flush"><Row icon={<Icon name="chart" size={22} color="#1f998f" />} onClick={() => navigate('/stats')} sub="運動日数・ジャンル・筋力の伸び">運動の統計を見る</Row></div>
    </main>
  );
}

function MetricCard({ metric, span, setSpan }: { metric: Metric; span: Span; setSpan: (s: Span) => void }) {
  const s = useApp();
  const t = useToday();
  const { name, unit } = INFO[metric];
  const all = series(s.bodies, metric);
  const { value, diff } = latest(s.bodies, metric);
  const since = span === 'all' ? '' : addMonths(t, -Number(span));
  const pts = all.filter((p) => p.date >= since);
  // 記録を始めたばかりのときは、間延びしないよう最低 2 週間分の幅で表示する
  const first = pts[0]?.date ?? t;
  const from = diffDays(t, first) < 14 ? addDays(t, -14) : first;
  return (
    <section className="card">
      <div className="card-head">
        <h2>{name}</h2>
        <button className="text-btn mini" aria-label={`${name}を記録`} onClick={() => navigate('/body')}><Icon name="plus" size={13} sw={2.6} />記録</button>
        <select className="span" aria-label={`${name}の表示期間`} value={span} onChange={(e) => setSpan(e.target.value as Span)}>
          <option value="1">1か月</option><option value="3">3か月</option><option value="12">1年</option><option value="all">全期間</option>
        </select>
      </div>
      <div className="metric-head">
        <strong className="big">{value == null ? '–' : value.toFixed(1)}<small>{unit}</small></strong>
        {diff != null && <span>前回比 <em className={diff <= 0 ? 'good' : ''}>{signed(diff)} {unit}</em></span>}
      </div>
      {pts.length ? <LineChart points={pts} unit={unit} target={metric === 'weight' ? s.goal.targetWeight : s.goal.targetFat} from={from} to={t} label={`${name}の推移`} />
        : <div className="empty small"><p>{all.length ? 'この期間の記録はありません' : metric === 'bodyFat' ? '体脂肪率は週1回の記録が目安です' : '体重を記録するとグラフが表示されます'}</p><button className="btn soft" onClick={() => navigate('/body')}>{name}を記録</button></div>}
    </section>
  );
}

function GoalCard({ metrics }: { metrics: Metric[] }) {
  const s = useApp();
  const t = useToday();
  const left = diffDays(goalEnd(s.goal), t);
  return (
    <button className="card goal-card" onClick={() => navigate('/goals')} aria-label="目標を設定する">
      {metrics.map((m) => {
        const w = m === 'weight';
        const target = w ? s.goal.targetWeight : s.goal.targetFat;
        const start = w ? s.goal.startWeight : s.goal.startFat;
        const now = latest(s.bodies, m).value;
        const { name, unit } = INFO[m];
        const done = goalReached(start, now, target);
        return (
          <div key={m}>
            <h2>{name}の目標</h2>
            <div className="goal-line">
              <strong>{target == null ? '未設定' : target.toFixed(1)}{target != null && <small>{unit}</small>}</strong>
              {target != null && <span>{now == null ? `${name}が未記録` : done ? '目標達成！' : `あと${Math.abs(round(now - target)).toFixed(1)} ${unit}`}</span>}
            </div>
            <Bar rate={done ? 100 : goalRate(start, now, target)} label={`${name}の目標達成率`} />
          </div>
        );
      })}
      <p className="hint">{left > 0 ? `目標期間 ${md(s.goal.startDate)}〜${md(goalEnd(s.goal))}・残り${left}日` : '目標期間が終わりました。次の目標を設定しましょう'}</p>
    </button>
  );
}

function History() {
  const s = useApp();
  const list = series(s.bodies, 'bodyFat').reverse().slice(0, 10);
  if (!list.length) return null;
  return (
    <section className="card">
      <h2>体脂肪率の記録</h2>
      <ul className="kv">{list.map((p) => <li key={p.date}><span>{mdw(p.date)}</span><b>{p.value.toFixed(1)} %</b></li>)}</ul>
    </section>
  );
}

function Calories() {
  const s = useApp();
  const t = useToday();
  const sum = (from: string, to: string) => s.records.filter((r) => r.date >= from && r.date <= to).reduce((n, r) => n + (r.calories ?? 0), 0);
  const w0 = weekStart(t);
  const now = sum(w0, addDays(w0, 6));
  const prev = sum(addDays(w0, -7), addDays(w0, -1));
  const bars = Array.from({ length: 8 }, (_, i) => {
    const from = addDays(w0, -7 * (7 - i));
    return { key: from, label: md(from), value: sum(from, addDays(from, 6)), faint: false };
  });
  const recent = s.records.filter((r) => r.calories != null);
  return (
    <>
      <section className="card">
        <h2>今週の消費カロリー</h2>
        <div className="metric-head"><strong className="big">{num(now)}<small>kcal</small></strong><span>先週 {num(prev)} kcal</span></div>
        {recent.length ? <BarChart bars={bars} unit="kcal" height={190} label="週ごとの消費カロリー" />
          : <div className="empty small"><p>運動の記録に消費カロリーを入力すると、週ごとの合計が表示されます</p></div>}
        <p className="hint">運動の記録に入力した値を、月曜始まりの週ごとに合計しています。</p>
      </section>
      <section className="card">
        <h2>累計</h2>
        <ul className="kv"><li><span>過去30日</span><b>{num(sum(addDays(t, -29), t))} kcal</b></li><li><span>全期間</span><b>{num(sum('0000', '9999'))} kcal</b></li></ul>
      </section>
    </>
  );
}
