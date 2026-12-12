import { useSyncExternalStore } from 'react';

const Q = '(max-width: 860px)'; // mismo corte que el CSS
const sub = (f: () => void) => { const m = matchMedia(Q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
export const useMovil = () => useSyncExternalStore(sub, () => matchMedia(Q).matches, () => false);
