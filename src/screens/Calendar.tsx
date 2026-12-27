import { useState } from 'react';
import { ExIcon, GENRE_ICON, Icon } from '../components/Icon';
import { Row, Sheet, toast, useToday } from '../components/ui';
import { planIcon, PlanSheet } from '../components/record';
import { addMonths, isHoliday, isKey, jpDate, range, WEEK, weekStart } from '../lib/date';
import { genreLabel, planLabel, recordDetail, recordLabel, timeRange } from '../lib/format';
import { byDateDesc } from '../lib/stats';
import { navigate, useRoute } from '../router';
import { planDone, plansOn, toggleRest, useApp } from '../store';
import type { Plan } from '../types';
import { recordOn } from './RecordForm';
import { recordIcon } from './Records';

export function Calendar() {
  const s = useApp();
  const t = useToday();
  const { query } = useRoute();
  const q = query.get('date');
  const sel = isKey(q) ? q : t;
  const setSel = (d: string) => navigate(`/calendar?date=${d}`, true);
  const [add, setAdd] = useState(false);
  const [open, setOpen] = useState<Plan | null>(null);
  const month = sel.slice(0, 7);
  const start = weekStart(`${month}-01`);
  const weeks = range(start, 42).filter((_, i, a) => a[i - (i % 7)].slice(0, 7) <= month);

  const plans = plansOn(s, sel).filter((p) => !planDone(s, p));
  const records = s.records.filter((r) => r.date === sel).sort(byDateDesc).reverse();
  const rest = s.restDays.includes(sel);
  // 日付を保ったまま移動し、今月に戻ったら今日を選ぶ
  const move = (n: number) => {
    const d = addMonths(`${month}-01`, n);
    setSel(d.slice(0, 7) === t.slice(0, 7) ? t : d);
  };

  return (
    <main className="page tabbed">
      <div className="month-nav">
        <button className="icon-btn" aria-label="前の月" onClick={() => move(-1)}><Icon name="left" size={22} /></button>
        <h1>{Number(month.slice(0, 4))}年{Number(month.slice(5))}月</h1>
        <button className="icon-btn" aria-label="次の月" onClick={() => move(1)}><Icon name="right" size={22} /></button>
      </div>
      <div className="cal" role="grid" aria-label="カレンダー">
        {WEEK.map((w) => <span key={w} className="cal-w">{w}</span>)}
        {weeks.map((d) => {
          const rs = s.records.filter((r) => r.date === d);
          const plan = s.plans.some((p) => p.date === d);
          const isRest = s.restDays.includes(d);
          const kind = rs.length ? 'work' : isRest ? 'rest' : plan ? 'plan' : '';
          const genres = [...new Set(rs.map((r) => r.genre))].slice(0, 3);
          const red = weekStart(d) !== d && new Date(`${d}T00:00`).getDay() === 0;
          const cls = [kind, d.slice(0, 7) !== month && 'out', d === t && 'is-today', d === sel && 'sel', (red || isHoliday(d)) && 'red'].filter(Boolean).join(' ');
          return (
            <button key={d} className={`cal-d ${cls}`} aria-pressed={d === sel} aria-label={`${jpDate(d)}${rs.length ? ` 運動（${genres.map(genreLabel).join('・')}）` : isRest ? ' 休息' : plan ? ' 予定' : ''}`} onClick={() => setSel(d)}>
              <span>{Number(d.slice(8))}</span>
              <i>{genres.map((g) => <Icon key={g} name={GENRE_ICON[g]} size={11} color="#1f998f" sw={2.4} />)}</i>
            </button>
          );
        })}
      </div>
      <div className="legend"><span className="work">運動</span><span className="rest">休息</span><span className="plan">予定</span><span className="none">未設定</span></div>

      <section className="card day-card">
        <h2>{jpDate(sel)} {records.length ? 'の記録' : 'の予定'}</h2>
        {records.map((r) => <Row key={r.id} icon={<ExIcon name={recordIcon(r)} size={30} />} sub={recordDetail(r)} onClick={() => navigate(`/records/${r.id}`)}>{recordLabel(r)}</Row>)}
        {plans.map((p) => <Row key={p.id} icon={<ExIcon name={planIcon(p)} size={30} />} sub={`${records.length ? '予定 ' : ''}${timeRange(p.startTime, p.endTime) || '時間の指定なし'}`} onClick={() => (p.date <= t ? setOpen(p) : navigate(`/plan/${p.id}`))}>{planLabel(p)}</Row>)}
        {rest && <Row icon={<Icon name="moon" size={28} color="#8a98a4" />} sub="タップで解除" onClick={() => { toggleRest(sel); toast('休息日を解除しました'); }}>休息日</Row>}
        {!records.length && !plans.length && !rest && <p className="muted">{sel > t ? '予定はありません。＋ボタンから追加できます。' : '記録・予定はありません。＋ボタンから追加できます。'}</p>}
      </section>
      <button className="fab" aria-label="予定や記録を追加" onClick={() => setAdd(true)}><Icon name="plus" size={26} sw={2.2} /></button>

      {add && (
        <Sheet title={jpDate(sel)} onClose={() => setAdd(false)}>
          <div className="card flush">
            {sel <= t && <Row icon={<Icon name="pencil" size={22} color="#1f998f" />} onClick={() => { setAdd(false); void recordOn(sel); }}>運動を記録する</Row>}
            {sel >= t && <Row icon={<Icon name="calendar" size={22} color="#1f998f" />} onClick={() => { setAdd(false); navigate(`/plan?date=${sel}`); }}>運動の予定を追加</Row>}
            {!records.length && <Row icon={<Icon name="moon" size={22} color="#1f998f" />} onClick={() => { setAdd(false); toggleRest(sel); }}>{rest ? '休息日を解除する' : '休息日にする'}</Row>}
          </div>
        </Sheet>
      )}
      {open && <PlanSheet plan={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
