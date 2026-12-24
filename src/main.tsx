import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register offline-first service worker in web production builds (skip in Electron file:// mode)
if (
  'serviceWorker' in navigator &&
  import.meta.env.PROD &&
  (window.location.protocol === 'https:' || window.location.protocol === 'http:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(<App />);
