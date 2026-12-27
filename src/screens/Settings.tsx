import { useRef, useState } from 'react';
import { ask, Header, LinkRow, NumInput, toast } from '../components/ui';
import { Avatar } from './Menu';
import { addMonths, isKey, jpFull, today } from '../lib/date';
import { allPhotos } from '../lib/db';
import { BODY_HEADER, importCsv, makeBackup, readBackup, RECORD_HEADER, recordRows, type ImportResult } from '../lib/backup';
import { toCsv } from '../lib/csv';
import { readText, saveFile, shrinkImage } from '../lib/file';
import { latest, weeklyGoalAt } from '../lib/stats';
import { back, navigate } from '../router';
import { getState, replaceState, resetAll, saveGoal, update, useApp } from '../store';

export function Goals() {
  const s = useApp();
  const [f, setF] = useState(() => ({
    months: s.goal.months, startDate: s.goal.startDate, targetWeight: s.goal.targetWeight, targetFat: s.goal.targetFat, weeklyDays: weeklyGoalAt(s.goal, today()),
  }));
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const w = latest(s.bodies, 'weight').value;
  const h = s.profile.height;
  const bmi = f.targetWeight && h ? f.targetWeight / (h / 100) ** 2 : null;
  const save = () => {
    if (f.targetWeight != null && f.targetWeight < 30) return toast('目標体重の値を確認してください');
    if (f.targetFat != null && f.targetFat < 3) return toast('目標体脂肪率の値を確認してください');
    if (!isKey(f.startDate)) return toast('開始日を入力してください');
    saveGoal(f);
    toast('目標を保存しました');
    back('/menu');
  };
  return (
    <main className="page form">
      <Header title="目標設定" />
      <h2 className="label">週間の運動日数</h2>
      <div className="card">
        <div className="days7" role="group" aria-label="週間の運動日数">{[1, 2, 3, 4, 5, 6, 7].map((n) => <button key={n} aria-pressed={f.weeklyDays === n} onClick={() => set({ weeklyDays: n })}>{n}</button>)}</div>
        <p className="hint">週4〜5日がおすすめです。無理なく続けられる日数にしましょう。変更しても過去の達成は変わりません。</p>
      </div>
      <h2 className="label">身体の目標</h2>
      <div className="card fields">
        <label><span>目標体重{w != null && <small>現在 {w.toFixed(1)} kg</small>}</span><span className="with-unit"><NumInput label="目標体重" value={f.targetWeight} max={300} onChange={(targetWeight) => set({ targetWeight })} />kg</span></label>
        <label><span>目標体脂肪率</span><span className="with-unit"><NumInput label="目標体脂肪率" value={f.targetFat} max={60} onChange={(targetFat) => set({ targetFat })} />%</span></label>
      </div>
      {bmi != null && bmi < 18.5 && <p className="warn">目標体重のBMIは{bmi.toFixed(1)}で、低体重（18.5未満）にあたります。筋力を保てる目標をおすすめします。</p>}
      <h2 className="label">目標期間</h2>
      <div className="card fields">
        <label><span>開始日</span><input type="date" value={f.startDate} max={today()} onChange={(e) => set({ startDate: e.target.value })} /></label>
        <label><span>期間</span><select value={f.months} onChange={(e) => set({ months: Number(e.target.value) })}>{[1, 2, 3, 4, 6, 12].map((m) => <option key={m} value={m}>{m}か月</option>)}</select></label>
        <div><span>終了日</span><b>{isKey(f.startDate) ? jpFull(addMonths(f.startDate, f.months)) : '–'}</b></div>
      </div>
      <button className="btn soft block" onClick={() => set({ startDate: today() })}>今日から新しい期間を始める</button>
      <button className="btn block big-btn" onClick={save}>保存する</button>
    </main>
  );
}

export function Settings() {
  const s = useApp();
  const [p, setP] = useState(s.profile);
  const file = useRef<HTMLInputElement>(null);
  return (
    <main className="page form">
      <Header title="アプリ設定" />
      <h2 className="label">プロフィール</h2>
      <div className="avatar-edit">
        <button onClick={() => file.current?.click()} aria-label="プロフィール写真を変更"><Avatar src={p.avatar} /><span>写真を変更</span></button>
        {p.avatar && <button className="text-btn" onClick={() => setP({ ...p, avatar: '' })}>写真を外す</button>}
        <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const avatar = await shrinkImage(f, 256, true);
            setP((x) => ({ ...x, avatar }));
          } catch {
            toast('写真を読み込めませんでした');
          }
        }} />
      </div>
      <div className="card fields">
        <label><span>名前</span><input value={p.name} maxLength={12} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>
        <label><span>年齢</span><span className="with-unit"><NumInput label="年齢" value={p.age} int max={120} onChange={(age) => setP({ ...p, age })} />歳</span></label>
        <label><span>身長</span><span className="with-unit"><NumInput label="身長" value={p.height} max={250} onChange={(height) => setP({ ...p, height })} />cm</span></label>
      </div>
      <button className="btn block big-btn" onClick={() => { if (!p.name.trim()) return toast('名前を入力してください'); update({ profile: { ...p, name: p.name.trim() } }); toast('保存しました'); back('/menu'); }}>保存する</button>
      <h2 className="label">データ</h2>
      <div className="card flush"><LinkRow to="/backup">バックアップ / 復元</LinkRow><LinkRow to="/import">データのインポート</LinkRow></div>
      <button className="btn text-danger block" onClick={async () => {
        if (!(await ask('すべての記録・予定・設定を削除して初期状態に戻します。元に戻せません。', 'すべて削除する'))) return;
        try {
          await resetAll();
          toast('初期状態に戻しました');
          navigate('/', true);
        } catch {
          toast('削除できませんでした');
        }
      }}>すべてのデータを削除</button>
      <p className="hint center">トレサポ 1.0.0・データはこの端末の中だけに保存されます</p>
    </main>
  );
}

const stamp = () => today().replace(/-/g, '');

export function BackupScreen() {
  const s = useApp();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    try {
      await f();
    } catch (e) {
      toast(e instanceof Error && e.message ? e.message : '処理に失敗しました');
    } finally {
      setBusy(false);
    }
  };
  const restore = (f: File) => run(async () => {
    const b = readBackup(await f.text());
    const when = new Date(b.exportedAt);
    const ok = await ask(`${Number.isNaN(when.getTime()) ? '' : `${when.toLocaleDateString('ja-JP')}に作成された`}バックアップ（運動の記録${b.state.records.length}件・身体データ${b.state.bodies.length}件）を復元します。現在のデータは置き換えられます。`, '復元する');
    if (!ok) return;
    await replaceState(b.state, b.photos);
    toast('データを復元しました');
    navigate('/', true);
  });
  const csv = (kind: string, rows: (string | number | null)[][]) => run(async () => void (await saveFile(`tresupo-${kind}-${stamp()}.csv`, toCsv(rows), 'text/csv')));
  return (
    <main className="page">
      <Header title="バックアップ / 復元" />
      <section className="card about">
        <h2>バックアップ</h2>
        <p>記録・予定・テンプレート・写真・設定をまとめて1つのファイルに保存します。機種変更の前や、月に1回の保存がおすすめです。</p>
        <button className="btn block" disabled={busy} onClick={() => run(async () => { if (await saveFile(`tresupo-backup-${stamp()}.json`, JSON.stringify(makeBackup(getState(), await allPhotos())), 'application/json')) toast('バックアップを書き出しました'); })}>バックアップを作成</button>
      </section>
      <section className="card about">
        <h2>復元</h2>
        <p>バックアップファイルを選ぶと、現在のデータがファイルの内容に置き換わります。</p>
        <button className="btn ghost block" disabled={busy} onClick={() => file.current?.click()}>ファイルを選んで復元</button>
        <input ref={file} type="file" accept=".json,application/json" hidden data-testid="restore" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void restore(f); }} />
      </section>
      <section className="card about">
        <h2>CSVで書き出す</h2>
        <p>表計算アプリで開ける形式です。</p>
        <div className="two">
          <button className="btn ghost" disabled={busy} onClick={() => csv('records', [RECORD_HEADER, ...recordRows(s.records)])}>運動の記録</button>
          <button className="btn ghost" disabled={busy} onClick={() => csv('body', [BODY_HEADER, ...[...s.bodies].sort((a, b) => a.date.localeCompare(b.date)).map((b) => [b.date, b.weight, b.bodyFat, b.memo])])}>身体データ</button>
        </div>
      </section>
    </main>
  );
}

export function ImportScreen() {
  const file = useRef<HTMLInputElement>(null);
  const [res, setRes] = useState<ImportResult | null>(null);
  const [err, setErr] = useState('');
  const load = async (f: File) => {
    setRes(null);
    setErr('');
    try {
      setRes(importCsv(await readText(f), getState(), today()));
    } catch (e) {
      setErr(e instanceof Error ? e.message : '読み込めませんでした');
    }
  };
  return (
    <main className="page">
      <Header title="データのインポート" />
      <section className="card about">
        <h2>CSVファイルから追加</h2>
        <p>他のアプリや表計算アプリの記録を追加できます。今のデータは消えません。1行目に次の見出しを付けてください。</p>
        <dl><dt>身体データ</dt><dd>{BODY_HEADER.join('、')}</dd><dt>運動の記録</dt><dd>{RECORD_HEADER.join('、')}</dd></dl>
        <p className="hint">日付は 2025/5/20 または 2025-05-20 の形式。使わない列は省略できます。</p>
        <button className="btn block" onClick={() => file.current?.click()}>CSVファイルを選ぶ</button>
        <input ref={file} type="file" accept=".csv,text/csv,text/plain" hidden data-testid="import" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void load(f); }} />
        <div className="two">
          <button className="btn ghost" onClick={() => void saveFile('sample-body.csv', toCsv([BODY_HEADER, ['2025-05-20', 68.2, 15.8, '朝食前に測定']]), 'text/csv')}>身体データの見本</button>
          <button className="btn ghost" onClick={() => void saveFile('sample-records.csv', toCsv([RECORD_HEADER, ['2025-05-19', '有酸素', 'ランニング（屋外）', 30, 5.02, 320, null, null, null, ''], ['2025-05-20', '筋トレ', 'ベンチプレス', 30, null, null, 60, 10, 3, '']]), 'text/csv')}>運動の記録の見本</button>
        </div>
      </section>
      {err && <p className="warn">{err}</p>}
      {res && (
        <section className="card about">
          <h2>読み込み結果</h2>
          <p>{res.kind === 'body' ? '身体データ' : '運動の記録'}：追加できる行 <b>{res.added}</b> 件{res.skipped > 0 && `（取り込み済み・読めない行 ${res.skipped}件は除外）`}</p>
          <button className="btn block" disabled={!res.added} onClick={() => { update({ bodies: res.bodies, records: res.records, exercises: res.exercises }); toast(`${res.added}件を追加しました`); navigate(res.kind === 'body' ? '/progress' : '/records', true); }}>追加する</button>
        </section>
      )}
    </main>
  );
}

const GUIDE: [string, string][] = [
  ['運動を記録する', '下の「記録」からジャンルと種目を選び、数値を入れて「保存する」を押します。筋トレは前回の重量・回数が自動で入ります。入力途中で閉じても内容は残ります。'],
  ['予定と休息日', 'カレンダーで日付を選び、右下の＋から追加します。毎週の繰り返しにも対応しています。予定はホームに表示され、そこからすぐ記録できます。'],
  ['テンプレート', 'よく行うメニューを保存しておくと、1タップで記録を始められます。過去の記録の詳細画面からも作成できます。'],
  ['体重・体脂肪率', 'ホームや進捗画面の「＋記録」から入力します。体重は毎日、体脂肪率は週1回が目安です。同じ日に記録すると上書きされます。'],
  ['レベルと連続記録', '運動した日数で経験値がたまります。長さや量は関係なく、休んでも減りません。登録した休息日は連続記録を途切れさせません。'],
  ['ホーム画面に追加', 'iPhoneはSafariの共有ボタンから「ホーム画面に追加」、Androidはブラウザのメニューから「アプリをインストール」を選ぶと、アプリとして使えて電波がなくても開けます。'],
  ['データの保存場所', '記録はこの端末の中だけに保存されます。ブラウザのデータを消すと記録も消えるため、定期的にバックアップを作成してください。'],
];
export const Guide = () => (
  <main className="page">
    <Header title="使い方ガイド" />
    <div className="card flush guide">{GUIDE.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
  </main>
);

export function Contact() {
  const [text, setText] = useState('');
  const send = async () => {
    if (!text.trim()) return toast('内容を入力してください');
    const body = `${text.trim()}\n\n---\nトレサポ 1.0.0\n${navigator.userAgent}`;
    try {
      if (navigator.share) await navigator.share({ title: 'トレサポ お問い合わせ', text: body });
      else {
        await navigator.clipboard.writeText(body);
        toast('内容をコピーしました');
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) toast('共有できませんでした');
    }
  };
  return (
    <main className="page form">
      <Header title="お問い合わせ" />
      <p className="lead">不具合や要望をまとめて、メールやメッセージで開発者に送れます。アプリから自動で送信されることはありません。</p>
      <label className="card cell"><span>内容</span><textarea rows={7} value={text} maxLength={2000} placeholder="例：○○の画面で△△ができない" onChange={(e) => setText(e.target.value)} /></label>
      <p className="hint">アプリのバージョンとブラウザの種類が末尾に付きます。運動や身体のデータは含まれません。</p>
      <button className="btn block big-btn" onClick={() => void send()}>共有する</button>
    </main>
  );
}
