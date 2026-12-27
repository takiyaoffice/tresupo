import { useMemo, useSyncExternalStore } from 'react';

/** 依存ライブラリを使わないハッシュルーター（どの静的ホスティングでも動く） */
const listeners = new Set<() => void>();
const scrolls = new Map<number, number>();
const read = () => location.hash.slice(1) || '/';
const index = () => (history.state?.i as number) ?? 0;
let current = index();

function changed(scroll: number) {
  current = index();
  listeners.forEach((l) => l());
  requestAnimationFrame(() => window.scrollTo(0, scroll));
}

export function initRouter() {
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => {
    const y = scrolls.get(index()) ?? 0;
    changed(y);
  });
}

export function navigate(to: string, replace = false) {
  scrolls.set(current, window.scrollY);
  const i = replace ? current : current + 1;
  history[replace ? 'replaceState' : 'pushState']({ i }, '', '#' + to);
  changed(0);
}

/** アプリ内の履歴があれば戻り、直接開いた画面なら fallback へ */
export function back(fallback = '/') {
  if (index() > 0) history.back();
  else navigate(fallback, true);
}

export function useRoute() {
  const raw = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    read,
  );
  return useMemo(() => {
    const [path, qs] = raw.split('?');
    return { raw, parts: path.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(qs) };
  }, [raw]);
}
