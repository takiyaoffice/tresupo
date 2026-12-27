const pad = (n: number) => String(n).padStart(2, '0');

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => toKey(new Date());
export const isKey = (k: unknown): k is string =>
  typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && toKey(fromKey(k)) === k;

export const addDays = (k: string, n: number) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
/** 月末をまたぐ場合はその月の末日に丸める */
export const addMonths = (k: string, n: number) => {
  const d = fromKey(k);
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return toKey(new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), last)));
};
export const diffDays = (a: string, b: string) => Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86400000);
/** 月曜始まり: 月=0 … 日=6 */
export const dow = (k: string) => (fromKey(k).getDay() + 6) % 7;
export const weekStart = (k: string) => addDays(k, -dow(k));
export const daysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate();
export const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

export const WEEK = ['月', '火', '水', '木', '金', '土', '日'];
export const md = (k: string) => `${Number(k.slice(5, 7))}/${Number(k.slice(8))}`;
export const mdw = (k: string) => `${md(k)}（${WEEK[dow(k)]}）`;
export const jpDate = (k: string) => `${Number(k.slice(5, 7))}月${Number(k.slice(8))}日 (${WEEK[dow(k)]})`;
export const jpFull = (k: string) => `${k.slice(0, 4)}年${jpDate(k)}`;

export const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const addTime = (t: string, sec: number) => {
  const [h, m] = t.split(':').map(Number);
  const total = (h * 60 + m + Math.round(sec / 60)) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};

function baseHoliday(k: string): boolean {
  const [y, m, d] = k.split('-').map(Number);
  const nthMonday = (n: number) => dow(k) === 0 && Math.ceil(d / 7) === n;
  const leap = Math.floor((y - 1980) / 4);
  const spring = Math.floor(20.8431 + 0.242194 * (y - 1980) - leap);
  const autumn = Math.floor(23.2488 + 0.242194 * (y - 1980) - leap);
  switch (m) {
    case 1: return d === 1 || nthMonday(2);
    case 2: return d === 11 || d === 23;
    case 3: return d === spring;
    case 4: return d === 29;
    case 5: return d >= 3 && d <= 5;
    case 7: return nthMonday(3);
    case 8: return d === 11;
    case 9: return nthMonday(3) || d === autumn;
    case 10: return nthMonday(2);
    case 11: return d === 3 || d === 23;
    default: return false;
  }
}
/** 日本の祝日（現行法・振替休日と国民の休日を含む） */
export function isHoliday(k: string): boolean {
  if (baseHoliday(k)) return true;
  if (dow(k) === 6) return false;
  if (baseHoliday(addDays(k, -1)) && baseHoliday(addDays(k, 1))) return true;
  for (let p = addDays(k, -1); baseHoliday(p); p = addDays(p, -1)) if (dow(p) === 6) return true;
  return false;
}
