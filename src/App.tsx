import { Icon } from './components/Icon';
import { Overlays } from './components/ui';
import { Celebration } from './components/record';
import { navigate, useRoute } from './router';
import { useApp, useSaveFailed } from './store';
import { Welcome } from './screens/Welcome';
import { Home } from './screens/Home';
import { RecordForm } from './screens/RecordForm';
import { Calendar } from './screens/Calendar';
import { Progress } from './screens/Progress';
import { Menu } from './screens/Menu';
import { ExerciseEdit, Exercises } from './screens/Exercises';
import { TemplateEdit, Templates } from './screens/Templates';
import { Body } from './screens/Body';
import { Achievements } from './screens/Achievements';
import { RecordDetail, Records } from './screens/Records';
import { Stats } from './screens/Stats';
import { PlanEdit } from './screens/PlanEdit';
import { Notices } from './screens/Notices';
import { BackupScreen, Contact, Goals, Guide, ImportScreen, Settings } from './screens/Settings';

const NAV = [
  ['', 'ホーム', 'home', 'homeFill'],
  ['record', '記録', 'pencil', 'pencil'],
  ['calendar', 'カレンダー', 'calendar', 'calendarFill'],
  ['progress', '進捗', 'progress', 'progress'],
  ['menu', 'メニュー', 'menu', 'menu'],
] as const;

function screen([a, b, c]: string[]) {
  switch (a) {
    case 'record': return b === 'edit' && c ? <RecordForm key={c} editId={c} /> : <RecordForm key="new" />;
    case 'calendar': return <Calendar />;
    case 'progress': return <Progress />;
    case 'menu': return <Menu />;
    case 'exercises': return <Exercises />;
    case 'exercise': return <ExerciseEdit key={b} id={b ?? 'new'} />;
    case 'templates': return <Templates />;
    case 'template': return <TemplateEdit key={b} id={b ?? 'new'} />;
    case 'body': return <Body />;
    case 'achievements': return <Achievements />;
    case 'records': return b ? <RecordDetail id={b} /> : <Records />;
    case 'stats': return <Stats />;
    case 'plan': return <PlanEdit key={b ?? 'new'} id={b} />;
    case 'notices': return <Notices />;
    case 'goals': return <Goals />;
    case 'settings': return <Settings />;
    case 'backup': return <BackupScreen />;
    case 'import': return <ImportScreen />;
    case 'guide': return <Guide />;
    case 'contact': return <Contact />;
    default: return <Home />;
  }
}

export function App() {
  const { parts } = useRoute();
  const failed = useSaveFailed();
  const { profile } = useApp();
  const cur = parts[0] ?? '';
  // 名前が未登録なら初回入力へ（機種変更時のためバックアップの復元だけは開ける）
  const welcome = !profile.name && cur !== 'backup';
  const tab = !welcome && ['', 'calendar', 'progress', 'menu'].includes(cur);
  return (
    <div className="app">
      {failed && <p className="save-error" role="alert">端末に保存できませんでした。空き容量やプライベートブラウズの設定を確認してください。</p>}
      {welcome ? <Welcome /> : screen(parts)}
      {tab && (
        <nav className="nav" aria-label="メイン">
          {NAV.map(([k, l, i, on]) => (
            <button key={k} aria-current={cur === k ? 'page' : undefined} onClick={() => cur !== k && navigate(`/${k}`)}><Icon name={cur === k ? on : i} size={25} /><span>{l}</span></button>
          ))}
        </nav>
      )}
      <Celebration />
      <Overlays />
    </div>
  );
}
