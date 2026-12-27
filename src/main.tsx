import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initRouter } from './router';
import { boot } from './store';
import './styles.css';

initRouter();
void boot().then(() => createRoot(document.getElementById('root')!).render(<App />));

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
