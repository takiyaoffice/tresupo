import { useState } from 'react';
import { HexBadge, Icon, LevelShield, Trophy } from '../components/Icon';
import { Bar, Header, Sheet, useToday } from '../components/ui';
import { num } from '../lib/format';
import { EXP_PER_BODY_LOG, EXP_PER_DAY, EXP_PER_WEEK_GOAL, gameOf, nextTitle, type Badge } from '../lib/game';
import { useApp } from '../store';

const Art = ({ b, size }: { b: Badge; size?: number }) => (b.shape === 'hex' ? <HexBadge color={b.color} got={b.got} size={size} /> : <Trophy color={b.color} got={b.got} size={size} />);

export function Achievements() {
  const s = useApp();
  const g = gameOf(s, useToday());
  const [open, setOpen] = useState<Badge | null>(null);
  const next = nextTitle(g.level);
  const st = g.streak;
  const message = st.current >= 2 && st.current === st.best ? '自己ベスト更新中！' : st.current > 0 ? `自己ベスト ${st.best}日` : st.best ? `自己ベスト ${st.best}日。また今日から！` : '最初の記録をつけよう';
  return (
    <main className="page">
      <Header title="実績・レベル" />
      <section className="level">
        <LevelShield level={g.level} />
        <div>
          <p className="title-name">{g.title}</p>
          <p>EXP</p>
          <p className="exp">{num(g.exp)} / {num(g.need)}</p>
          <Bar rate={(g.exp / g.need) * 100} label="経験値" />
          {next && <small>レベル{next.level}で「{next.title}」</small>}
        </div>
      </section>
      <section className="card">
        <h2>連続記録</h2>
        <div className="streak"><Icon name="flame" size={36} color="#1f998f" /><strong>{st.current}</strong><span>日 連続</span><em>{message}</em></div>
        <p className="hint">登録した休息日をはさんでも、連続は途切れません。</p>
      </section>
      <section className="card">
        <h2>累計</h2>
        <div className="totals"><div><strong>{g.days}</strong><span>運動した日</span></div><div><strong>{g.weeks}</strong><span>目標達成した週</span></div><div><strong>{num(g.total)}</strong><span>累計EXP</span></div></div>
      </section>
      <section className="card">
        <div className="card-head"><h2>実績</h2><small>{g.badges.filter((b) => b.got).length} / {g.badges.length}</small></div>
        <div className="badges">
          {g.badges.map((b) => <button key={b.id} className={`badge${b.got ? '' : ' off'}`} aria-label={`${b.label}${b.got ? ' 獲得済み' : ` ${b.value}/${b.goal}`}`} onClick={() => setOpen(b)}><Art b={b} /><span>{b.label}</span></button>)}
        </div>
      </section>
      <section className="card">
        <h2>経験値のしくみ</h2>
        <ul className="kv"><li><span>運動した日（1日1回）</span><b>+{EXP_PER_DAY}</b></li><li><span>週間目標を達成した週</span><b>+{EXP_PER_WEEK_GOAL}</b></li><li><span>身体データを記録した日</span><b>+{EXP_PER_BODY_LOG}</b></li></ul>
        <p className="hint">運動の長さや量では差がつきません。休んでも減ることはありません。</p>
      </section>
      {open && (
        <Sheet title={open.label} onClose={() => setOpen(null)}>
          <div className="party"><Art b={open} size={88} /><p>{open.desc}</p>{open.got ? <span className="exp-pill">獲得済み</span> : <><p className="exp">{open.value} / {open.goal}</p><Bar rate={(open.value / open.goal) * 100} label="達成状況" /></>}</div>
        </Sheet>
      )}
    </main>
  );
}
