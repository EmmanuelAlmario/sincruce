import { useSyncExternalStore } from 'react';

const Q = '(max-width: 860px)'; // mismo corte que el CSS
const sub = (f: () => void) => { const m = matchMedia(Q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
export const useMovil = () => useSyncExternalStore(sub, () => matchMedia(Q).matches, () => false);

// Teléfono: de pie solo pide girar; de lado tiene su propio diseño. Una tablet o un escritorio angosto no cuentan.
const QV = '(pointer: coarse) and (max-width: 600px) and (orientation: portrait)';
const QH = '(pointer: coarse) and (max-height: 500px) and (orientation: landscape)';
export type Tel = 'v' | 'h' | null;
const subTel = (f: () => void) => { const a = matchMedia(QV), b = matchMedia(QH); a.addEventListener('change', f); b.addEventListener('change', f); return () => { a.removeEventListener('change', f); b.removeEventListener('change', f); }; };
export const useTel = (): Tel => useSyncExternalStore(subTel, () => (matchMedia(QV).matches ? 'v' : matchMedia(QH).matches ? 'h' : null), () => null);
