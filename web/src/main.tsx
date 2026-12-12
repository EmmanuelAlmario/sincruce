import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import App from './App.tsx';
import './index.css';

const Admin = lazy(() => import('./admin/Admin.tsx')); // el panel no pesa en la página pública
const esAdmin = location.pathname.replace(/\/$/, '') === '/admin';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">{esAdmin ? <Suspense fallback={null}><Admin /></Suspense> : <App />}</MotionConfig>
  </StrictMode>,
);
