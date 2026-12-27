import { useEffect, useRef, useState } from 'react';
import { addDays, diffDays, md } from '../lib/date';
import type { Bar as BarDatum } from '../lib/stats';

const TEAL = '#1f998f';
const GRID = '#eef2f5';
const INK = '#5b6b78';

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(80, e.contentRect.width)));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function ticksFor(min: number, max: number, count = 4): number[] {
  const span = Math.max(max - min, 1);
  const step = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((s) => span / s <= count) ?? 10000;
  const lo = Math.floor(min / step) * step;
  const out = [lo];
  while (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}

interface Pt { date: string; value: number }

export function LineChart({ points, unit, target, from, to, height = 190, label }: { points: Pt[]; unit: string; target?: number | null; from: string; to: string; height?: number; label: string }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const L = 34, R = 14, TOP = 12, B = 26;
  const vals = [...points.map((p) => p.value), ...(target != null ? [target] : [])];
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.08, 0.5);
  const ticks = ticksFor(Math.max(0, lo - pad), hi + pad);
  const y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const span = Math.max(1, diffDays(to, from));
  const x = (d: string) => L + 8 + (diffDays(d, from) / span) * (w - L - R - 8);
  const y = (v: number) => TOP + (1 - (v - y0) / (y1 - y0)) * (height - TOP - B);
  const n = Math.min(span, w > 300 ? 5 : 4);
  const xs = Array.from({ length: n + 1 }, (_, i) => addDays(from, Math.round((span * i) / n)));
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
  const last = points.length - 1;
  const cur = hover != null ? points[hover] : null;
  const pick = (e: React.PointerEvent) => {
    const px = e.clientX - ref.current!.getBoundingClientRect().left;
    let best = 0;
    points.forEach((p, i) => Math.abs(x(p.date) - px) < Math.abs(x(points[best].date) - px) && (best = i));
    setHover(best);
  };
  return (
    <div className="chart" ref={ref} onPointerDown={pick} onPointerMove={pick} onPointerLeave={() => setHover(null)}>
      <svg width={w} height={height} role="img" aria-label={`${label}。${points.map((p) => `${md(p.date)} ${p.value}${unit}`).slice(-10).join('、')}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={w - 4} y1={y(t)} y2={y(t)} stroke={GRID} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11.5" fill={INK}>{t}</text>
          </g>
        ))}
        {xs.map((d, i) => (
          <g key={i}>
            <line x1={x(d)} x2={x(d)} y1={TOP} y2={height - B} stroke={GRID} />
            <text x={x(d)} y={height - 7} textAnchor="middle" fontSize="11" fill={INK}>{md(d)}</text>
          </g>
        ))}
        {target != null && (
          <g>
            <line x1={L} x2={w - 4} y1={y(target)} y2={y(target)} stroke="#e3b04b" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x={L + 4} y={y(target) - 5} fontSize="10.5" fill={INK}>目標 {target}</text>
          </g>
        )}
        {points.length > 1 && <path d={`${line}L${x(points[last].date)} ${height - B}L${x(points[0].date)} ${height - B}Z`} fill={TEAL} opacity=".07" />}
        <path d={line} fill="none" stroke={TEAL} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {points.length <= 16 && points.slice(0, -1).map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r="3" fill={TEAL} />)}
        {points[last] && <circle cx={x(points[last].date)} cy={y(points[last].value)} r="4.5" fill="#fff" stroke="#108f9b" strokeWidth="2.4" />}
        {cur && (
          <>
            <line x1={x(cur.date)} x2={x(cur.date)} y1={TOP} y2={height - B} stroke="#9fb3bf" />
            <circle cx={x(cur.date)} cy={y(cur.value)} r="5" fill={TEAL} stroke="#fff" strokeWidth="2" />
          </>
        )}
      </svg>
      {cur && <Tip x={x(cur.date)} w={w}>{md(cur.date)}<b>{cur.value} {unit}</b></Tip>}
    </div>
  );
}

const Tip = ({ x, w, children }: { x: number; w: number; children: React.ReactNode }) => (
  <div className="tip" style={{ left: Math.max(48, Math.min(w - 48, x)) }}>{children}</div>
);

/** ホーム用の小さな折れ線（直近の推移） */
export function Spark({ points, label }: { points: Pt[]; label: string }) {
  const [ref, w] = useWidth();
  const h = 56;
  const vs = points.map((p) => p.value);
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const x = (i: number) => (points.length === 1 ? w - 8 : 8 + (i / (points.length - 1)) * (w - 16));
  const y = (v: number) => (hi === lo ? h / 2 : 12 + (1 - (v - lo) / (hi - lo)) * (h - 24));
  return (
    <div ref={ref} className="spark">
      <svg width={w} height={h} role="img" aria-label={label}>
        <path d={`M0 4H${w}M0 ${h - 4}H${w}`} stroke={GRID} />
        <path d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.value)}`).join('')} fill="none" stroke={TEAL} strokeWidth="2" strokeLinejoin="round" />
        {points.map((p, i) => (i === points.length - 1
          ? <circle key={i} cx={x(i)} cy={y(p.value)} r="3.2" fill="#fff" stroke={TEAL} strokeWidth="1.8" />
          : <circle key={i} cx={x(i)} cy={y(p.value)} r="2.2" fill={TEAL} />))}
      </svg>
    </div>
  );
}

export function BarChart({ bars, unit, height = 150, label, every = 1 }: { bars: BarDatum[]; unit: string; height?: number; label: string; every?: number }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const TOP = 10, B = 24;
  const max = Math.max(...bars.map((b) => b.value), 1);
  const slot = w / bars.length;
  const bw = Math.max(3, Math.min(20, slot * 0.62));
  const inner = height - TOP - B;
  const cur = hover != null ? bars[hover] : null;
  const pick = (e: React.PointerEvent) => {
    const px = e.clientX - ref.current!.getBoundingClientRect().left;
    setHover(Math.max(0, Math.min(bars.length - 1, Math.floor(px / slot))));
  };
  return (
    <div className="chart" ref={ref} onPointerDown={pick} onPointerMove={pick} onPointerLeave={() => setHover(null)}>
      <svg width={w} height={height} role="img" aria-label={`${label}。${bars.filter((b) => b.value).map((b) => `${b.label} ${b.value}${unit}`).join('、') || '記録なし'}`}>
        {[0, 0.5].map((t) => <line key={t} x1="0" x2={w} y1={TOP + inner * t} y2={TOP + inner * t} stroke={GRID} />)}
        <line x1="0" x2={w} y1={TOP + inner} y2={TOP + inner} stroke="#d5dde3" />
        {bars.map((b, i) => {
          const h = b.value ? Math.max(4, (b.value / max) * inner) : b.faint ? inner * 0.25 : 0;
          const cx = slot * i + slot / 2;
          const r = Math.min(4, bw / 2, h);
          return (
            <g key={b.key}>
              {h > 0 && (
                <path
                  d={`M${cx - bw / 2} ${TOP + inner}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`}
                  fill={b.faint ? '#bfe0dc' : hover === i ? '#0f7f86' : TEAL}
                />
              )}
              {i % every === 0 && <text x={Math.max(12, Math.min(w - 14, cx))} y={height - 6} textAnchor="middle" fontSize="11" fill={INK}>{b.label}</text>}
            </g>
          );
        })}
      </svg>
      {cur && <Tip x={slot * hover! + slot / 2} w={w}>{cur.label}<b>{cur.faint ? '時間の入力なし' : `${cur.value} ${unit}`}</b></Tip>}
    </div>
  );
}

export function Ring({ rate, size = 78 }: { rate: number; size?: number }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} role="img" aria-label={`達成率${rate}%`} style={{ flex: 'none' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e4ecef" strokeWidth="8" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={TEAL} strokeWidth="8" strokeDasharray={`${(c * rate) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dy=".36em" textAnchor="middle" fontSize="18" fontWeight="600" fill="#157f77">{rate}%</text>
    </svg>
  );
}
