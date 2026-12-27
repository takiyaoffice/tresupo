import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { back, navigate } from '../router';
import { GENRES } from '../lib/format';
import { today } from '../lib/date';
import type { Genre } from '../types';
import { GENRE_ICON, Icon } from './Icon';

export function Header({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  return (
    <header className="header">
      <button className="icon-btn" aria-label="戻る" onClick={onBack ?? (() => back())}><Icon name="left" size={22} /></button>
      <h1>{title}</h1>
      <div className="header-right">{right}</div>
    </header>
  );
}

export function GenreTabs({ value, onChange, all }: { value: Genre; onChange: (g: Genre) => void; all?: boolean }) {
  return (
    <div className={`genre-tabs${all ? ' raised' : ''}`} role="tablist" aria-label="運動ジャンル">
      {GENRES.map((g) => (
        <button key={g.key} role="tab" aria-selected={value === g.key} onClick={() => onChange(g.key)}>
          <Icon name={GENRE_ICON[g.key]} size={24} />
          <span>{g.label}</span>
        </button>
      ))}
    </div>
  );
}

export const Bar = ({ rate, label }: { rate: number; label: string }) => (
  <div className="bar" role="progressbar" aria-label={label} aria-valuenow={rate} aria-valuemin={0} aria-valuemax={100}>
    <i style={{ width: `${rate}%` }} />
  </div>
);

export function Chips<T extends string>({ options, value, onChange, label }: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.key} aria-pressed={o.key === value} onClick={() => onChange(o.key)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Row({ children, onClick, icon, sub, right }: { children: ReactNode; onClick: () => void; icon?: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <button className="row" onClick={onClick}>
      {icon}
      <span className="row-main"><span>{children}</span>{sub && <small>{sub}</small>}</span>
      {right}
      <Icon name="right" size={16} color="#5b6b78" />
    </button>
  );
}
export const LinkRow = ({ to, children }: { to: string; children: ReactNode }) => <Row onClick={() => navigate(to)}>{children}</Row>;

const toHalf = (s: string) => s.replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[。、,]/g, '.');

/** 数値入力。入力途中の「5.」などを消さないよう文字列を内部に持つ */
export function NumInput({ value, onChange, label, max = 9999, int, placeholder = '–', className = '', autoFocus }: {
  value: number | null; onChange: (v: number | null) => void; label: string; max?: number; int?: boolean; placeholder?: string; className?: string; autoFocus?: boolean;
}) {
  const [text, setText] = useState(value == null ? '' : String(value));
  const own = useRef(value);
  useEffect(() => {
    if (own.current !== value) {
      own.current = value;
      setText(value == null ? '' : String(value));
    }
  }, [value]);
  return (
    <input
      className={`num ${className}`} type="text" inputMode={int ? 'numeric' : 'decimal'} autoComplete="off" aria-label={label} placeholder={placeholder} value={text} autoFocus={autoFocus}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = toHalf(e.target.value);
        if (!(int ? /^\d*$/ : /^\d*\.?\d{0,2}$/).test(t)) return;
        const v = t === '' || t === '.' ? null : Number(t);
        if (v != null && v > max) return;
        setText(t);
        own.current = v;
        onChange(v);
      }}
    />
  );
}

export function Sheet({ title, onClose, children }: { title?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, []);
  return (
    <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={title ? id : undefined} tabIndex={-1} ref={ref}>
        {title && (
          <div className="sheet-head">
            <h2 id={id}>{title}</h2>
            <button className="icon-btn" aria-label="閉じる" onClick={onClose}><Icon name="close" size={20} /></button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

/* ---------- トースト・確認ダイアログ ---------- */
type Ask = { message: string; ok: string; danger: boolean; resolve: (v: boolean) => void };
let showToast: (m: string) => void = () => {};
let showAsk: (a: Ask) => void = () => {};
export const toast = (m: string) => showToast(m);
export const ask = (message: string, ok = '削除する', danger = true) => new Promise<boolean>((resolve) => showAsk({ message, ok, danger, resolve }));

export function Overlays() {
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState<Ask | null>(null);
  const timer = useRef(0);
  showToast = (m) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(''), 2800);
  };
  showAsk = setQ;
  const done = (v: boolean) => {
    q?.resolve(v);
    setQ(null);
  };
  return (
    <>
      <div role="status" className={`toast${msg ? ' show' : ''}`}>{msg}</div>
      {q && (
        <Sheet onClose={() => done(false)}>
          <p className="ask">{q.message}</p>
          <button className={`btn block${q.danger ? ' danger' : ''}`} onClick={() => done(true)}>{q.ok}</button>
          <button className="btn ghost block" onClick={() => done(false)}>キャンセル</button>
        </Sheet>
      )}
    </>
  );
}

/** 日付が変わったら（アプリに戻ったときも）再描画する */
export function useToday() {
  const [t, setT] = useState(today);
  useEffect(() => {
    const f = () => setT(today());
    const id = setInterval(f, 30000);
    document.addEventListener('visibilitychange', f);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', f);
    };
  }, []);
  return t;
}
