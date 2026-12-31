import '@nkzw/design/apollo.css';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import './docs.css';

const root = document.getElementById('root')!;
const pathname = decodeURI(window.location.pathname);
const app = <App path={pathname.replace(/(\/index\.html|\/?)$/, '/')} />;
if (import.meta.env.DEV) {
  createRoot(root).render(app);
} else {
  hydrateRoot(root, app);
}
