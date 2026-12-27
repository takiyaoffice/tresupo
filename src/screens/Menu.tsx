import type { ReactNode } from 'react';
import { DefaultAvatar } from '../components/Icon';
import { Bar, LinkRow, useToday } from '../components/ui';
import { num } from '../lib/format';
import { gameOf } from '../lib/game';
import { navigate } from '../router';
import { useApp } from '../store';

export const Avatar = ({ src }: { src: string }) => <span className="avatar">{src ? <img src={src} alt="" /> : <DefaultAvatar />}</span>;

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section><h2 className="label">{title}</h2><div className="card flush">{children}</div></section>
);

export function Menu() {
  const s = useApp();
  const g = gameOf(s, useToday());
  return (
    <main className="page tabbed menu">
      <button className="profile" onClick={() => navigate('/achievements')} aria-label={`${s.profile.name}、レベル${g.level}。実績を見る`}>
        <Avatar src={s.profile.avatar} />
        <span className="profile-main">
          <b>{s.profile.name}</b>
          <span>レベル <strong>{g.level}</strong></span>
          <Bar rate={(g.exp / g.need) * 100} label="経験値" />
          <small>EXP {num(g.exp)} / {num(g.need)}</small>
        </span>
      </button>
      <Group title="記録・管理">
        <LinkRow to="/exercises">種目一覧</LinkRow>
        <LinkRow to="/templates">テンプレート</LinkRow>
        <LinkRow to="/records">記録一覧</LinkRow>
        <LinkRow to="/import">データのインポート</LinkRow>
      </Group>
      <Group title="目標・設定">
        <LinkRow to="/goals">目標設定</LinkRow>
        <LinkRow to="/body">身体データ</LinkRow>
        <LinkRow to="/settings">アプリ設定</LinkRow>
        <LinkRow to="/backup">バックアップ / 復元</LinkRow>
      </Group>
      <Group title="その他">
        <LinkRow to="/guide">使い方ガイド</LinkRow>
        <LinkRow to="/contact">お問い合わせ</LinkRow>
        <LinkRow to="/achievements">実績・レベル</LinkRow>
        <LinkRow to="/stats">統計</LinkRow>
      </Group>
    </main>
  );
}
