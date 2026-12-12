import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

// Cuenta hasta `valor` en vez de saltar: la cifra cambia cada vez que tocas un filtro.
export function Contador({ valor }: { valor: number }) {
  const ref = useRef<HTMLSpanElement>(null), antes = useRef(0), quieto = useReducedMotion();
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (quieto) { el.textContent = valor.toLocaleString('es-CO'); antes.current = valor; return; }
    const a = animate(antes.current, valor, { duration: 0.6, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { el.textContent = Math.round(v).toLocaleString('es-CO'); } });
    antes.current = valor;
    return () => a.stop();
  }, [valor, quieto]);
  return <span ref={ref}>{valor.toLocaleString('es-CO')}</span>;
}
