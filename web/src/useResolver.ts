import { useEffect, useRef, useState } from 'react';
import type { Clase, Opciones, Resultado } from './solver.ts';

// Resuelve en un Worker. Si llega una petición nueva, mata el cálculo viejo en vez de esperarlo.
export function useResolver(opciones: Clase[][] | null, params: Opciones) {
  const [r, setR] = useState<Resultado | null>(null);
  const [calculando, setCalculando] = useState(false);
  const worker = useRef<Worker | null>(null);
  const clave = JSON.stringify(params);
  useEffect(() => {
    worker.current?.terminate();
    if (!opciones) { setR(null); setCalculando(false); return; }
    setCalculando(true);
    const w = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = (e: MessageEvent<Resultado>) => { setR(e.data); setCalculando(false); };
    w.onerror = () => setCalculando(false);
    w.postMessage({ opciones, params: JSON.parse(clave) });
    return () => w.terminate();
  }, [opciones, clave]);
  return { r, calculando };
}
