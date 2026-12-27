import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Bar, useToday } from '../components/ui';
import { Ring, Spark } from '../components/charts';
import { beginRecord, planIcon, PlanSheet } from '../components/record';
import { addDays, jpDate, md, WEEK } from '../lib/date';
import { num, planLabel, recordDetail, recordLabel, signed, timeRange } from '../lib/format';
import { gameOf } from '../lib/game';
import { byDateDesc, latest, series, weekProgress, type Metric } from '../lib/stats';
import { navigate } from '../router';
import { draftFromPlan, planDone, plansOn, useApp } from '../store';
import type { Plan } from '../types';
import { noticesOf, noticeKey } from './Notices';

const greeting = () => {
  const h = new Date().getHours();
  return h >= 4 && h < 11 ? 'おはようございます' : h >= 11 && h < 18 ? 'こんにちは' : 'こんばんは';
};

export function Home() {
  const s = useApp();
  const t = useToday();
  const [open, setOpen] = useState<Plan | null>(null);
  const plans = plansOn(s, t);
  const pending = plans.filter((p) => !planDone(s, p));
  const done = s.records.filter((r) => r.date === t).sort(byDateDesc).reverse();
  const week = weekProgress(s, t);
  const g = gameOf(s, t);
  const unread = noticeKey(noticesOf(s, t)) !== s.noticeSeen && noticesOf(s, t).length > 0;

  return (
    <main className="page tabbed home">
      <div className="home-top">
        <button className="icon-btn" aria-label="メニュー" onClick={() => navigate('/menu')}><Icon name="menu" size={24} /></button>
        <button className="icon-btn" aria-label={unread ? 'お知らせ（新着あり）' : 'お知らせ'} onClick={() => navigate('/notices')}>
          <Icon name="bell" size={25} />{unread && <i className="dot" />}
        </button>
      </div>
      <div className="hello">
        <h1>{greeting()}、{s.profile.name}さん！</h1>
        <p>{jpDate(t)}</p>
        <button className="lv-chip" onClick={() => navigate('/achievements')} aria-label={`レベル${g.level}、経験値${g.exp}/${g.need}。実績を見る`}>
          <span><small>レベル</small> <b>{g.level}</b></span>
          <Bar rate={(g.exp / g.need) * 100} label="経験値" />
          <small>EXP {num(g.exp)} / {num(g.need)}</small>
        </button>
      </div>

      <section className="card plan-card">
        <h2>{!pending.length && done.length ? '今日の運動' : '今日の予定'}</h2>
        {pending.map((p) => (
          <div className="today" key={p.id}>
            <Icon name={p.genre === 'strength' ? 'run' : planIcon(p)} size={38} color="#1f998f" />
            <div className="today-main"><b>{planLabel(p)}</b><span>{timeRange(p.startTime, p.endTime) || '時間の指定なし'}</span></div>
            <div className="today-act">
              <button className="btn" onClick={() => void beginRecord(() => draftFromPlan(p))}>記録する</button>
              <button className="btn ghost" onClick={() => setOpen(p)}>内容を見る</button>
            </div>
          </div>
        ))}
        {done.map((r) => (
          <button className="today done" key={r.id} onClick={() => navigate(`/records/${r.id}`)}>
            <span className="done-mark"><Icon name="check" size={20} sw={2.6} /></span>
            <div className="today-main"><b>{recordLabel(r)}</b><span>{recordDetail(r) || '記録しました'}</span></div>
            <Icon name="right" size={16} color="#5b6b78" />
          </button>
        ))}
        {!pending.length && (
          <div className="today">
            {!done.length && (
              <>
                <Icon name={s.restDays.includes(t) ? 'moon' : 'run'} size={38} color="#1f998f" />
                <div className="today-main">
                  <b>{s.restDays.includes(t) ? '今日は休息日' : '予定はありません'}</b>
                  <span>{s.restDays.includes(t) ? 'ゆっくり休みましょう' : '運動したら記録しよう'}</span>
                </div>
              </>
            )}
            <div className={`today-act${done.length ? ' wide' : ''}`}>
              <button className={`btn${done.length ? ' ghost' : ''}`} onClick={() => navigate('/record')}>{done.length ? '続けて記録する' : '記録する'}</button>
              <button className="btn ghost" onClick={() => navigate(`/plan?date=${done.length ? addDays(t, 1) : t}`)}>{done.length ? '次の予定を追加' : '予定を追加'}</button>
            </div>
          </div>
        )}
      </section>

      <button className="card week-card" onClick={() => navigate('/stats?p=week')} aria-label="今週の進捗。統計を見る">
        <h2>今週の進捗</h2>
        <div className="week">
          <Ring rate={week.rate} />
          <div className="week-main">
            <div className="week-head"><span>運動日数<strong>{week.count} <small>/ {week.goal} 日</small></strong></span><small>目標：{week.goal}日</small></div>
            <Bar rate={week.rate} label="今週の運動日数" />
            <div className="week-days">
              {week.days.map((d, i) => (
                <span key={d.date} className={d.done ? 'on' : d.date === t ? 'now' : ''} aria-label={`${WEEK[i]}曜日${d.done ? ' 運動済み' : ''}`}>
                  {d.done ? <Icon name="check" size={13} sw={3.2} /> : WEEK[i]}
                </span>
              ))}
            </div>
          </div>
        </div>
      </button>

      <section className="card">
        <div className="card-head"><h2>身体の変化</h2><button className="text-btn mini" onClick={() => navigate('/body')}><Icon name="plus" size={13} sw={2.6} />記録</button></div>
        <BodyRow metric="weight" name="体重" unit="kg" />
        <BodyRow metric="bodyFat" name="体脂肪率" unit="%" />
      </section>
      {open && <PlanSheet plan={open} onClose={() => setOpen(null)} />}
    </main>
  );
}

function BodyRow({ metric, name, unit }: { metric: Metric; name: string; unit: string }) {
  const s = useApp();
  const t = useToday();
  const { value, diff } = latest(s.bodies, metric);
  const pts = series(s.bodies, metric).slice(-10);
  if (value == null)
    return (
      <div className="body-row">
        <div><p><b>{name}</b></p><strong className="big">–<small>{unit}</small></strong></div>
        <button className="btn soft" onClick={() => navigate('/body')}>{name}を記録</button>
      </div>
    );
  const last = pts[pts.length - 1];
  return (
    <button className="body-row" onClick={() => navigate(metric === 'weight' ? '/progress' : '/progress?tab=fat')} aria-label={`${name} ${value}${unit}。推移を見る`}>
      <div>
        <p><b>{name}</b>{diff != null && <span>（前回比 <em className={diff <= 0 ? 'good' : ''}>{signed(diff)}{unit}</em>）</span>}</p>
        <strong className="big">{value.toFixed(1)}<small>{unit}</small></strong>
      </div>
      <div className="body-spark">
        <Spark points={pts} label={`${name}の推移`} />
        <div><small>{pts.length > 1 ? md(pts[0].date) : ''}</small><small>{last.date === t ? '今日' : md(last.date)}</small></div>
      </div>
    </button>
  );
}
