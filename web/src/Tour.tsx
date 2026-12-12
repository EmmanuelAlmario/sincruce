import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { track } from './track.ts';

// Recorrido guiado: oscurece la pantalla, resalta una parte y explica para qué sirve. Se abre solo la primera visita.
const PASOS: [string, string, string][] = [
  ['programa', 'Tu programa', 'Elige tu programa y tu semestre. Aquí empieza todo.'],
  ['materias', 'Tus materias', 'Quita las que no cursas. El número a la derecha es cuántas clases distintas la ofrecen.'],
  ['extra', 'Otra materia', '¿Te falta una electiva o una materia repetida? Escribe su nombre y la sumas.'],
  ['prefs', 'Lo que prefieres', 'Marca qué priorizar y qué no puedes: días, horas, huecos entre clases y salones. El horario se recalcula solo.'],
  ['semana', 'Tu mejor horario', 'Cada bloque dice la materia, de qué hora a qué hora es, el código de clase y el salón. Todo sin cruces.'],
  ['lista', 'Qué inscribir', 'Esta lista trae los códigos de clase que tendrías que inscribir en Campus.'],
  ['pager', 'Otras opciones', 'Cambia de página para ver más horarios, ordenados de mejor a peor.'],
  ['opinion', 'Tu opinión', 'Es un piloto: cuéntame qué no entendiste o qué te faltó. Me sirve mucho.'],
];
const CLAVE = 'sincruce-tour-visto';
export const tourVisto = () => { try { return !!localStorage.getItem(CLAVE); } catch { return false; } };
const el = (id: string) => document.querySelector<HTMLElement>(`[data-tour=${id}]`);

export function Tour({ onCerrar, onPaso }: { onCerrar: () => void; onPaso?: (id: string) => void }) {
  const [pasos] = useState(() => PASOS.filter(([id]) => el(id)));
  const [i, setI] = useState(0);
  const [r, setR] = useState<DOMRect | null>(null);
  const card = useRef<HTMLDivElement>(null), sig = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const cerrar = useCallback((completo = false) => { track(completo ? 'recorrido_fin' : 'recorrido_salto'); try { localStorage.setItem(CLAVE, '1'); } catch { /* sin almacenamiento: se mostrará de nuevo */ } onCerrar(); }, [onCerrar]);

  const medir = useCallback(() => {
    const e = el(pasos[i][0]); if (!e) return;
    const b = e.getBoundingClientRect(); setR(b);
    const c = card.current; if (!c || innerWidth <= 860) return setPos(null);
    const p = 8, abajo = innerHeight - (b.bottom + p) >= c.offsetHeight + 16;
    setPos({ top: abajo ? b.bottom + p + 12 : Math.max(12, b.top - p - c.offsetHeight - 12), left: Math.min(Math.max(12, b.left - p), innerWidth - c.offsetWidth - 12) });
  }, [i, pasos]);

  useLayoutEffect(() => {
    onPaso?.(pasos[i][0]); // en móvil abre o cierra la hoja de filtros según el paso
    const ir = () => { const e = el(pasos[i][0])!; e.scrollIntoView({ block: e.offsetHeight > innerHeight * 0.7 ? 'start' : 'center', behavior: 'instant' }); medir(); };
    ir(); sig.current?.focus({ preventScroll: true });
    const t = setTimeout(ir, 120); // la hoja tarda un instante en colocarse
    return () => clearTimeout(t);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    addEventListener('resize', medir); addEventListener('scroll', medir, { passive: true });
    return () => { removeEventListener('resize', medir); removeEventListener('scroll', medir); };
  }, [medir]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return cerrar(false);
      if (e.key !== 'Tab') return; // la tarjeta atrapa el foco mientras está abierta
      const bs = [...card.current!.querySelectorAll<HTMLButtonElement>('button:not([hidden])')];
      const f = document.activeElement, ult = bs.at(-1)!, pri = bs[0];
      if (e.shiftKey && f === pri) { e.preventDefault(); ult.focus(); } else if (!e.shiftKey && f === ult) { e.preventDefault(); pri.focus(); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [cerrar]);

  if (!pasos.length) return null;
  const [, tit, txt] = pasos[i], p = 8, ultimo = i === pasos.length - 1;
  const hueco = r && { top: Math.max(0, r.top - p), left: Math.max(0, r.left - p), width: Math.min(innerWidth, r.right + p) - Math.max(0, r.left - p), height: Math.min(innerHeight, r.bottom + p) - Math.max(0, r.top - p) };
  return (
    <div id="tour">
      <div className="t-veil" />
      {hueco && <motion.div className="t-hole" initial={false} animate={hueco} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} />}
      <motion.div ref={card} className="t-card" role="dialog" aria-modal="true" aria-labelledby="t-tit" aria-describedby="t-txt"
        style={pos ?? undefined} key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
        <p className="t-n">Paso {i + 1} de {pasos.length}</p><h2 id="t-tit">{tit}</h2><p id="t-txt">{txt}</p>
        <div className="t-btns">
          <button type="button" className="t-sec" onClick={() => cerrar(false)}>Saltar</button>
          <button type="button" className="t-sec" hidden={i === 0} onClick={() => setI(i - 1)}>Anterior</button>
          <button type="button" className="btn" ref={sig} onClick={() => (ultimo ? cerrar(true) : setI(i + 1))}>{ultimo ? 'Listo' : 'Siguiente'}</button>
        </div>
      </motion.div>
    </div>
  );
}
