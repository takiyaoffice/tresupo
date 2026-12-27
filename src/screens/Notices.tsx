import { useEffect } from 'react';
import { Header, Row, useToday } from '../components/ui';
import { Icon } from '../components/Icon';
import { diffDays } from '../lib/date';
import { planLabel, timeRange } from '../lib/format';
import { gameOf } from '../lib/game';
import { latest, weekProgress } from '../lib/stats';
import { navigate } from '../router';
import { goalEnd, planDone, plansOn, update, useApp } from '../store';
import type { AppState } from '../types';

interface Notice { id: string; icon: string; title: string; text: string; to: string }

export function noticesOf(s: AppState, t: string): Notice[] {
  const out: Notice[] = [];
  for (const p of plansOn(s, t).filter((x) => !planDone(s, x)))
    out.push({ id: `p${p.id}`, icon: 'calendar', title: `今日の予定：${planLabel(p)}`, text: timeRange(p.startTime, p.endTime) || '時間の指定なし', to: `/calendar?date=${t}` });
  const w = weekProgress(s, t);
  if (w.count >= w.goal) out.push({ id: `w${w.days[0].date}`, icon: 'star', title: '週間目標を達成しました！', text: `今週は${w.count}日運動しています`, to: '/stats?p=week' });
  if (latest(s.bodies, 'weight').date !== t) out.push({ id: `b${t}`, icon: 'pencil', title: '今日の体重を記録しましょう', text: '毎日同じ時間に測ると変化が分かりやすくなります', to: '/body' });
  const fat = latest(s.bodies, 'bodyFat').date;
  if (!fat || diffDays(t, fat) >= 7) out.push({ id: `f${fat}`, icon: 'pencil', title: '体脂肪率を記録しましょう', text: fat ? `前回の記録から${diffDays(t, fat)}日たちました` : '週1回が目安です', to: '/body' });
  if (goalEnd(s.goal) <= t) out.push({ id: `g${s.goal.startDate}`, icon: 'flag', title: '目標期間が終わりました', text: '成果を確認して、次の目標を決めましょう', to: '/goals' });
  const got = gameOf(s, t).badges.filter((b) => b.got);
  if (got.length) out.push({ id: `a${got.length}`, icon: 'star', title: `バッジを${got.length}個獲得しています`, text: '実績画面で確認できます', to: '/achievements' });
  return out;
}
export const noticeKey = (n: Notice[]) => n.map((x) => x.id).join(',');

export function Notices() {
  const s = useApp();
  const t = useToday();
  const list = noticesOf(s, t);
  const key = noticeKey(list);
  useEffect(() => {
    if (s.noticeSeen !== key) update({ noticeSeen: key });
  }, [key, s.noticeSeen]);
  return (
    <main className="page">
      <Header title="お知らせ" />
      {list.length === 0 && <p className="empty">新しいお知らせはありません</p>}
      <div className="stack">
        {list.map((n) => <div className="card flush" key={n.id}><Row icon={<Icon name={n.icon} size={24} color="#1f998f" />} sub={n.text} onClick={() => navigate(n.to)}>{n.title}</Row></div>)}
      </div>
    </main>
  );
}
