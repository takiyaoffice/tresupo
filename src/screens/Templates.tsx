import { useEffect, useState } from 'react';
import { ExIcon, Icon } from '../components/Icon';
import { ask, GenreTabs, Header, NumInput, Sheet, toast } from '../components/ui';
import { beginRecord, EntryEditor } from '../components/record';
import { templateNote, uid } from '../lib/format';
import { RECOMMENDED } from '../data/defaults';
import { back, navigate, useRoute } from '../router';
import { deleteTemplate, draftFromTemplate, saveTemplate, setTemplateDraft, useApp } from '../store';
import type { Template } from '../types';

export function Templates() {
  const s = useApp();
  const { query } = useRoute();
  const rec = query.get('tab') === 'recommended';
  const [open, setOpen] = useState<Template | null>(null);
  const list = rec ? RECOMMENDED : s.templates;
  const added = open && s.templates.some((t) => t.name === open.name);
  return (
    <main className="page">
      <Header title="テンプレート" />
      <div className="tabs line" role="tablist">
        <button role="tab" aria-selected={!rec} onClick={() => navigate('/templates', true)}>マイテンプレート</button>
        <button role="tab" aria-selected={rec} onClick={() => navigate('/templates?tab=recommended', true)}>おすすめ</button>
      </div>
      <div className="stack">
        {list.map((t) => (
          <button className="card tpl" key={t.id} onClick={() => setOpen(t)}>
            <span><b>{t.name}{t.genre === 'strength' && t.durationMin ? `（${t.durationMin}分）` : ''}</b><small>{templateNote(t)}</small></span>
            <Icon name="right" size={16} color="#5b6b78" />
          </button>
        ))}
        {!list.length && <p className="empty small">テンプレートがありません。よく行うメニューを登録しましょう。</p>}
      </div>
      <button className="btn block big-btn" onClick={() => { setTemplateDraft({ id: uid(), name: '', genre: 'strength', durationMin: 30, distanceKm: null, entries: [] }); navigate('/template/new'); }}><Icon name="plus" size={18} sw={2.4} /> 新しいテンプレートを作成</button>
      {open && (
        <Sheet title={open.name} onClose={() => setOpen(null)}>
          <ul className="list-plain">{open.entries.map((e, i) => <li key={i}><ExIcon name={e.icon} size={22} /><span>{e.name}</span>{e.sets.length > 0 && <small>{e.sets.length}セット × {e.sets[0].reps ?? '–'}{e.repUnit}</small>}</li>)}</ul>
          <p className="muted">{[open.durationMin && `目安 ${open.durationMin}分`, open.distanceKm && `${open.distanceKm} km`].filter(Boolean).join('・')}</p>
          <button className="btn block" onClick={() => { setOpen(null); void beginRecord(() => draftFromTemplate(open)); }}>この内容で記録する</button>
          {rec ? (
            <button className="btn ghost block" disabled={!!added} onClick={() => { saveTemplate({ ...open, id: uid() }); setOpen(null); toast('マイテンプレートに追加しました'); }}>{added ? '追加済み' : 'マイテンプレートに追加'}</button>
          ) : (
            <>
              <button className="btn ghost block" onClick={() => { setOpen(null); setTemplateDraft(open); navigate(`/template/${open.id}`); }}>編集する</button>
              <button className="btn text-danger block" onClick={async () => { setOpen(null); if (await ask(`「${open.name}」を削除しますか？`)) { deleteTemplate(open.id); toast('テンプレートを削除しました'); } }}>削除する</button>
            </>
          )}
        </Sheet>
      )}
    </main>
  );
}

export function TemplateEdit({ id }: { id: string }) {
  const s = useApp();
  const t = s.drafts.template;
  const missing = !t || (id !== 'new' && t.id !== id);
  useEffect(() => {
    if (!missing) return;
    const saved = s.templates.find((x) => x.id === id);
    if (saved) setTemplateDraft(saved);
    else navigate('/templates', true);
  }, [missing, id, s.templates]);
  if (missing) return null;
  const strength = t.genre === 'strength';
  const set = (p: Partial<Template>) => setTemplateDraft({ ...t, ...p });
  const distance = s.exercises.find((e) => e.id === t.entries[0]?.exerciseId)?.fields.includes('distance');
  const save = () => {
    if (!t.name.trim()) return toast('テンプレート名を入力してください');
    if (!t.entries.length) return toast('種目を追加してください');
    saveTemplate({ ...t, name: t.name.trim(), distanceKm: distance ? t.distanceKm : null });
    toast('テンプレートを保存しました');
    back('/templates');
  };
  return (
    <main className="page form">
      <Header title={id === 'new' ? '新しいテンプレート' : 'テンプレートを編集'} />
      <GenreTabs value={t.genre} onChange={(genre) => genre !== t.genre && set({ genre, entries: [], distanceKm: null })} />
      <div className="card fields">
        <label><span>テンプレート名</span><input value={t.name} maxLength={30} placeholder={strength ? '例：上半身トレーニング' : '例：朝ラン 3km'} onChange={(e) => set({ name: e.target.value })} /></label>
        <label><span>目安の時間</span><span className="with-unit"><NumInput label="目安の時間" value={t.durationMin} int max={999} onChange={(durationMin) => set({ durationMin })} />分</span></label>
        {distance && <label><span>目標の距離</span><span className="with-unit"><NumInput label="目標の距離" value={t.distanceKm} max={999} onChange={(distanceKm) => set({ distanceKm })} />km</span></label>}
      </div>
      <h2 className="label">種目</h2>
      {strength && t.entries.map((e, i) => <EntryEditor key={`${e.exerciseId}-${i}`} entry={e} onChange={(n) => set({ entries: t.entries.map((x, j) => (j === i ? n : x)) })} onRemove={() => set({ entries: t.entries.filter((_, j) => j !== i) })} />)}
      <button className="card choose" onClick={() => navigate(`/exercises?pick=template&genre=${t.genre}`)}>
        {!strength && t.entries[0] ? <ExIcon name={t.entries[0].icon} size={34} /> : <Icon name="plus" size={24} color="#1f998f" />}
        <b>{!strength && t.entries[0] ? t.entries[0].name : `種目を${t.entries.length ? '追加' : '選ぶ'}`}</b><Icon name="right" size={18} color="#5b6b78" />
      </button>
      <button className="btn block big-btn" onClick={save}>保存する</button>
    </main>
  );
}
