import type { CSSProperties, ReactNode } from 'react';

const T = '#1f998f';
const NAVY = '#22323f';

/** 線画アイコン（24x24, currentColor） */
const LINE: Record<string, ReactNode> = {
  home: <path d="M3.5 10.6 12 3.5l8.5 7.1V20a1 1 0 0 1-1 1h-5v-6.5h-5V21h-5a1 1 0 0 1-1-1z" />,
  pencil: <path d="M4 21h16M6 16.8l.9-3.7L16.6 3.4a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3L9.8 16z" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
      <path d="M3.5 10h17M8 2.8v4M16 2.8v4M8 14h1.5M12 14h1.5M16 14h.5M8 17.5h1.5M12 17.5h1.5" />
    </>
  ),
  progress: <path d="M4 21v-5M9.3 21v-8M14.7 21v-6M20 21V10M4 11.5l5-4.5 4 3 6.5-6M15.5 3.7h4v4" />,
  menu: <path d="M3.5 5.5h17M3.5 12h17M3.5 18.5h17" />,
  bell: (
    <>
      <path d="M10.3 21a2 2 0 0 0 3.4 0" />
      <path d="M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.4 6-2.7 7.3z" />
    </>
  ),
  left: <path d="M15.5 4.5 8 12l7.5 7.5" />,
  right: <path d="m8.5 4.5 7.5 7.5-7.5 7.5" />,
  plus: <path d="M12 4.5v15M4.5 12h15" />,
  close: <path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />,
  check: <path d="m5 12.5 4.7 4.7L19 7.5" />,
  camera: (
    <>
      <path d="M8.5 5.5 10 3.5h4l1.5 2H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2z" />
      <circle cx="12" cy="12.5" r="3.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20.5 20.5-4.5-4.5" />
    </>
  ),
  dots: (
    <g fill="currentColor" stroke="none">
      <circle cx="4.5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19.5" cy="12" r="2" />
    </g>
  ),
  heart: (
    <>
      <path d="M12 20.5C6 16 3 12.8 3 9a4.8 4.8 0 0 1 9-2.3A4.8 4.8 0 0 1 21 9c0 3.8-3 7-9 11.5z" />
      <path d="M3.5 11.5H8l1.7-3 2.8 5.5 1.7-2.5h3.3" />
    </>
  ),
  trash: <path d="M4 6.5h16M9 6.5V4h6v2.5M6 6.5 7 20.5h10l1-14M10 10.5v6M14 10.5v6" />,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />,
  chart: <path d="M4 3.5V20h16.5M8.5 16v-4M13 16V7.5M17.5 16v-6" />,
  repeat: <path d="M4 11V9.5a3 3 0 0 1 3-3h13M16.5 3 20 6.5 16.5 10M20 13v1.5a3 3 0 0 1-3 3H4M7.5 21 4 17.5 7.5 14" />,
};

const ball = (fill: string, stroke: string, lines: string) => (
  <>
    <circle cx="12" cy="12" r="9.3" fill={fill} stroke={stroke} strokeWidth="1.5" />
    <path d={lines} fill="none" stroke={stroke} strokeWidth="1.4" />
  </>
);
const fig = (head: [number, number], d: string) => (
  <>
    <circle cx={head[0]} cy={head[1]} r="2.3" fill="currentColor" />
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </>
);
const wheels = (d: string) => <path d={d} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />;

/** 塗りのあるアイコン（種目・ジャンル） */
const SOLID: Record<string, ReactNode> = {
  run: fig([15.7, 3.6], 'M13 8.2 10.3 14l4 2.8-1.3 5M10.3 14l-1.8 4-5 .5M13 8.2l-4.3-.4L6 11M13.2 8.4l2.5 3.4 3.8-.8'),
  walk: fig([13, 3.3], 'M12.3 7.6 11.3 14l3 3 1.2 5M11.3 14 10 18l-2.5 4M12.3 7.8 8.8 10.3 8 14M12.5 8l2.3 3.3 3 1.2'),
  figure: fig([12, 3.6], 'M12 8v6.5M12 14.5 8 21.5M12 14.5l4 7M12 8.5 6.5 10 5.5 5.5M12 8.5l5.5 1.5 1-4.5'),
  dumbbell: (
    <g fill="currentColor">
      <rect x="7" y="10.9" width="10" height="2.2" />
      <rect x="4.6" y="5.5" width="3.2" height="13" rx="1.2" />
      <rect x="16.2" y="5.5" width="3.2" height="13" rx="1.2" />
      <rect x="1.5" y="8.3" width="2.3" height="7.4" rx="1" />
      <rect x="20.2" y="8.3" width="2.3" height="7.4" rx="1" />
    </g>
  ),
  barbell: (
    <g fill="currentColor">
      <circle cx="12" cy="4.6" r="2.3" />
      <rect x="1.5" y="8.7" width="21" height="1.9" rx=".9" />
      <rect x="2.8" y="5.7" width="2.3" height="8" rx="1" />
      <rect x="18.9" y="5.7" width="2.3" height="8" rx="1" />
      <path d="M8.2 10h7.6l-1 5.5 2.6 1.7-.9 4.8h-2.3l.4-3.5-2.6-1.7-2.6 1.7.4 3.5H7.5l-.9-4.8 2.6-1.7z" />
    </g>
  ),
  bench: (
    <g fill="currentColor">
      <rect x="1.5" y="5" width="21" height="1.9" rx=".9" />
      <rect x="3" y="2" width="2.4" height="8" rx="1" />
      <rect x="18.6" y="2" width="2.4" height="8" rx="1" />
      <circle cx="5.5" cy="14" r="2.2" />
      <path d="M8.5 12.2h1.3l-.6-5h2l.7 5h6.6a1.5 1.5 0 0 1 1.5 1.5V20h-2.2v-4H8.5z" />
      <path d="M3 17.2h13.5v1.7H13V22h-1.8v-3.1H7V22H5.2v-3.1H3z" />
    </g>
  ),
  soccer: (
    <>
      <circle cx="12" cy="12" r="9.5" fill="#fff" stroke={NAVY} strokeWidth="1.5" />
      <path d="m12 7.7 4.2 3-1.6 4.9H9.4l-1.6-4.9z" fill={NAVY} />
      <path d="M12 7.7V4M16.2 10.7l3.8-1.3M14.6 15.6l2.2 3M9.4 15.6l-2.2 3M7.8 10.7 4 9.4" stroke={NAVY} strokeWidth="1.3" />
      <path d="M8.7 3.2 12 5l3.3-1.8A9.5 9.5 0 0 0 8.7 3.2zM21.4 10.6l-2.2-1.9.4-2.3a9.5 9.5 0 0 1 1.8 4.2zM18.9 18.4l-2.7-.4-1.4 2.9a9.5 9.5 0 0 0 4.1-2.5zM5.1 18.4l2.7-.4 1.4 2.9a9.5 9.5 0 0 1-4.1-2.5zM2.6 10.6l2.2-1.9-.4-2.3a9.5 9.5 0 0 0-1.8 4.2z" fill={NAVY} />
    </>
  ),
  basketball: ball('#f4b36a', '#8a5320', 'M12 2.7v18.6M2.7 12h18.6M5.5 5.5c4 3.5 4 9.5 0 13M18.5 5.5c-4 3.5-4 9.5 0 13'),
  tennis: ball('#cfe58a', '#6c8c2c', 'M5.5 5.5c4 3.5 4 9.5 0 13M18.5 5.5c-4 3.5-4 9.5 0 13'),
  shoe: (
    <>
      <path d="M2.3 7.6c1.7 1.3 4 .9 5-1l1-.4 5.2 5.2c1.7 1.3 3.7 1.6 5.5 2.1 1.9.5 3 1.6 3 3.2H3.4C2.2 15 1.9 11.5 2.3 7.6z" fill="#4a90d9" />
      <path d="M2.3 7.6c1.7 1.3 4 .9 5-1l1-.4 2.2 2.2C8 11.5 5 12 2.1 11z" fill="#2f6fb5" />
      <path d="m9.3 10.3 1.7-1.5M11.3 12.1l1.6-1.5" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M2.9 15.8h19.2c.3 1.7-.6 2.7-2.2 2.7H6c-1.7 0-2.8-1-3.1-2.7z" fill="#a9d0f2" />
    </>
  ),
  bike: wheels('M9.2 16.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM22.8 16.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM5.2 16.5l3-7h7l-4 7h-6M8.2 9.5l3 7M18.8 16.5 15 6h2.8M6.5 7h3.3'),
  swim: (
    <>
      <circle cx="17.5" cy="8.5" r="2.3" fill="currentColor" />
      {wheels('M3.5 13.5 11 7l-3.5-2.5M11 7l4 5.5M2 17c1.7 1.3 3.3 1.3 5 0s3.3-1.3 5 0 3.3 1.3 5 0 3.3-1.3 5 0M2 21c1.7 1.3 3.3 1.3 5 0s3.3-1.3 5 0 3.3 1.3 5 0 3.3-1.3 5 0')}
    </>
  ),
  flame: (
    <path d="M12.5 1.5c.8 4 5.9 6.3 5.9 12.2a6.5 6.5 0 0 1-13 .1c0-2.7 1.3-4.5 2.5-5.9.2 1.5.8 2.4 1.8 2.9C9.4 7.3 10 4 12.5 1.5zM12.2 13c-1.7 1.5-2.7 2.7-2.7 4.2a2.5 2.5 0 0 0 5 0c0-1.7-1.3-2.6-2.3-4.2z" fill="currentColor" fillRule="evenodd" />
  ),
  flag: (
    <g fill="currentColor">
      <rect x="6" y="2.5" width="1.9" height="18" rx=".9" />
      <path d="M8 3.5 19 7.5 8 11.5z" />
      <ellipse cx="9" cy="20.5" rx="6" ry="1.5" />
    </g>
  ),
  star: <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" fill="currentColor" strokeLinejoin="round" />,
  homeFill: <path d="M12 2.7 2.5 10.8a.7.7 0 0 0 .5 1.2h1.5v8a1 1 0 0 0 1 1h4v-6h5v6h4a1 1 0 0 0 1-1v-8H21a.7.7 0 0 0 .5-1.2z" fill="currentColor" />,
  calendarFill: (
    <path d="M7 2.5h2V4.5h6V2.5h2v2h1.5a2.5 2.5 0 0 1 2.5 2.5V9H3V7a2.5 2.5 0 0 1 2.5-2.5H7zM3 10.5h18v8A2.5 2.5 0 0 1 18.5 21h-13A2.5 2.5 0 0 1 3 18.5zm4 3v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2z" fill="currentColor" fillRule="evenodd" />
  ),
};

export const EXERCISE_ICONS = ['dumbbell', 'barbell', 'bench', 'figure', 'run', 'walk', 'shoe', 'bike', 'swim', 'soccer', 'basketball', 'tennis', 'flag', 'flame', 'star'];
export const GENRE_ICON = { strength: 'dumbbell', cardio: 'heart', sport: 'soccer', other: 'dots' } as const;

export function Icon({ name, size = 24, color, sw = 1.7, style }: { name: string; size?: number; color?: string; sw?: number; style?: CSSProperties }) {
  const line = LINE[name];
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ color, flex: 'none', display: 'block', ...style }}
      {...(line ? { fill: 'none', stroke: 'currentColor', strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round' } : {})}
    >
      {line ?? SOLID[name] ?? SOLID.star}
    </svg>
  );
}

export const ExIcon = ({ name, size = 28 }: { name: string; size?: number }) => <Icon name={name} size={size} color={T} />;

export function Trophy({ color, got, size = 46 }: { color: 'blue' | 'teal' | 'gold' | 'red'; got: boolean; size?: number }) {
  const c = got ? { blue: '#7aaef0', teal: '#1f998f', gold: '#e3b04b', red: '#e8705f' }[color] : '#dbe2e8';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M13 11H5.5c0 8 3 12.5 9.5 13M35 11h7.5c0 8-3 12.5-9.5 13" fill="none" stroke={c} strokeWidth="3" />
      <path d="M12 6h24v11c0 8-5 13-12 13S12 25 12 17z" fill={c} />
      <path d="M22 29h4v6h-4z" fill={c} />
      <path d="M16 35h16l2 7H14z" fill={c} />
      <path d="M14 42l.6-2.5h18.8L34 42z" fill="#000" opacity=".14" />
      <path d="M12 6h6v11c0 5 1.5 9.5 4.5 12.9C16 29.3 12 24.5 12 17z" fill="#fff" opacity=".18" />
      <path d="m24 10.5 1.9 4 4.3.5-3.2 3 .9 4.3-3.9-2.1-3.9 2.1.9-4.3-3.2-3 4.3-.5z" fill="#fff" />
    </svg>
  );
}

export function HexBadge({ color, got, size = 46 }: { color: 'blue' | 'teal' | 'gold' | 'red'; got: boolean; size?: number }) {
  const c = got ? { blue: '#6fa5ec', teal: '#1f998f', gold: '#e3b04b', red: '#e8705f' }[color] : '#dbe2e8';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 3.5 42 13.7v20.6L24 44.5 6 34.3V13.7z" fill={c} stroke={c} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 7 39 15.5v17L24 41 9 32.5v-17z" fill="#fff" opacity=".22" />
      <path d="m24 14 2.9 6.3 6.8.8-5 4.7 1.3 6.8-6-3.4-6 3.4 1.3-6.8-5-4.7 6.8-.8z" fill="#fff" />
    </svg>
  );
}

export function LevelShield({ level, size = 88 }: { level: number; size?: number }) {
  return (
    <svg width={size} height={size * 1.14} viewBox="0 0 88 100" role="img" aria-label={`レベル${level}`}>
      <defs>
        <linearGradient id="sh" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f8d80" />
          <stop offset="1" stopColor="#075e58" />
        </linearGradient>
      </defs>
      <path d="M44 2 82 15v45c0 17-17 29-38 38C23 89 6 77 6 60V15z" fill="#0b6b63" />
      <path d="M44 6 78 17.7V60c0 14.5-15 25-34 33.5C25 85 10 74.5 10 60V17.7z" fill="url(#sh)" stroke="#5fc4b5" strokeWidth="1.5" />
      <path d="M2 70c14 12 28 13 42 13s28-1 42-13l-4 13c-10 7-24 9-38 9S16 90 6 83z" fill="#e7b565" />
      <path d="M2 70 6 83l7-2.5M86 70l-4 13-7-2.5" fill="#c08d3c" />
      <text x="44" y="31" textAnchor="middle" fontSize="12" fontWeight="600" fill="#fff">レベル</text>
      <text x="44" y="65" textAnchor="middle" fontSize={level > 99 ? 27 : 34} fontWeight="700" fill="#fff">{level}</text>
    </svg>
  );
}

/** プロフィール写真が未設定のときの後ろ姿イラスト */
export const DefaultAvatar = () => (
  <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
    <rect width="80" height="80" fill="#dfe8ee" />
    <rect y="50" width="80" height="30" fill="#c9d6de" />
    <path d="M10 80c0-20 8-28 21-31h18c13 3 21 11 21 31z" fill="#d9a585" />
    <path d="M20 80c1-13 2-22 9-31 6 5 16 5 22 0 7 9 8 18 9 31z" fill="#5c7386" />
    <path d="M40 53v27" stroke="#4b6072" strokeWidth="1.5" />
    <path d="M33 38h14v11c-3 4-11 4-14 0z" fill="#cf9877" />
    <path d="M25 27c0-10 6-16 15-16s15 6 15 16c0 9-5 15-15 15s-15-6-15-15z" fill="#2b2a2d" />
    <path d="M24.5 28.5c-2 0-2 6 1.5 6.5M55.5 28.5c2 0 2 6-1.5 6.5" fill="none" stroke="#d9a585" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
