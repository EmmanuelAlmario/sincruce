import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { D, DIAS, bonito, hhmm } from './datos.ts';
import type { Horario as H } from './solver.ts';
import { track } from './track.ts';

const EASE = [0.16, 1, 0.3, 1] as const;

function Semana({ h, activa, setActiva }: { h: H; activa: string | null; setActiva: (id: string | null) => void }) {
  const col = new Map(h.clases.map((c, k) => [c.id, k]));
  const usados = h.clases.some((c) => c.bloques.some((b) => b[0] === 5)) ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];
  const todos = h.clases.flatMap((c) => c.bloques);
  const a = Math.floor(Math.min(...todos.map((b) => b[1])) / 60) * 60, z = Math.ceil(Math.max(...todos.map((b) => b[2])) / 60) * 60;
  const horas: number[] = []; for (let m = a; m < z; m += 60) horas.push(m);
  const alto = `calc(var(--h) * ${(z - a) / 60})`;
  return (
    <div className="scroll"><div className={`semana${activa ? ' hay' : ''}`} aria-hidden="true" style={{ ['--n' as string]: usados.length }}>
      <div className="horas"><div className="dn" /><div className="cuerpo" style={{ height: alto }}>{horas.map((m) => <i key={m} style={{ top: `${((m - a) / (z - a)) * 100}%` }}>{hhmm(m)}</i>)}</div></div>
      {usados.map((d) => (
        <div className="col" key={d}><div className="dn">{DIAS[d]}</div>
          <div className="cuerpo" style={{ height: alto }}>
            {h.clases.flatMap((c) => c.bloques.filter((b) => b[0] === d).map((b) => (
              <motion.div key={c.id + b[1]} className={`blk c${col.get(c.id)! % 6}${activa === c.id ? ' on' : ''}`}
                style={{ top: `${((b[1] - a) / (z - a)) * 100}%`, height: `${((b[2] - b[1]) / (z - a)) * 100}%` }}
                initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease: EASE, delay: col.get(c.id)! * 0.05 }}
                onPointerEnter={() => setActiva(c.id)} onPointerLeave={() => setActiva(null)}>
                <b>{bonito(D.materias[c.mat])}</b><span>{hhmm(b[1])} a {hhmm(b[2])}</span><span>Clase {c.codigo}{b[3] ? ` · ${b[3]}` : ''}</span>
              </motion.div>
            )))}
          </div>
        </div>
      ))}
    </div></div>
  );
}

function Lista({ h, i, activa, setActiva }: { h: H; i: number; activa: string | null; setActiva: (id: string | null) => void }) {
  const filas = [...h.clases].sort((x, y) => D.materias[x.mat].localeCompare(D.materias[y.mat], 'es'));
  return (
    <table className="lista"><caption className="sr">Clases a inscribir de la opción {i + 1}</caption>
      <thead><tr><th>Materia</th><th>Clase</th><th>Horario y salón</th></tr></thead>
      <tbody>{filas.map((c) => (
        <tr key={c.id} className={activa === c.id ? 'on' : ''} onPointerEnter={() => setActiva(c.id)} onPointerLeave={() => setActiva(null)}>
          <th scope="row">{bonito(D.materias[c.mat])}</th><td className="cod">{c.codigo}</td>
          <td>{[...c.bloques].sort((p, q) => p[0] - q[0]).map((b, k) => <span key={k}>{k > 0 && <br />}{DIAS[b[0]]} {hhmm(b[1])}–{hhmm(b[2])}{b[3] && <> · <span className="cod">{b[3]}</span></>}</span>)}</td>
        </tr>))}
      </tbody>
    </table>
  );
}

function Copiar({ h }: { h: H }) {
  const [ok, setOk] = useState(false);
  const texto = [...h.clases].sort((x, y) => D.materias[x.mat].localeCompare(D.materias[y.mat], 'es')).map((c) => `${bonito(D.materias[c.mat])}: clase ${c.codigo}`).join('\n');
  return (
    <button type="button" className="copiar" onClick={async () => { try { await navigator.clipboard.writeText(texto); track('copiar'); setOk(true); setTimeout(() => setOk(false), 1800); } catch { /* sin permiso del portapapeles: no hacemos nada */ } }}>
      {ok ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{ok ? 'Códigos copiados' : 'Copiar códigos de clase'}
    </button>
  );
}

// 1 2 3 … 30: siempre el primero, el último y los vecinos de la página actual
function Paginador({ n, pag, ir }: { n: number; pag: number; ir: (p: number) => void }) {
  if (n < 2) return null;
  const set = [...new Set([0, n - 1, pag - 1, pag, pag + 1, pag < 2 ? 2 : -1, pag > n - 3 ? n - 3 : -1])].filter((i) => i >= 0 && i < n).sort((x, y) => x - y);
  return (
    <nav className="pager" aria-label="Otras opciones de horario" data-tour="pager">
      <button type="button" disabled={!pag} aria-label="Opción anterior" onClick={() => ir(pag - 1)}><ChevronLeft aria-hidden="true" /></button>
      {set.map((i, k) => (
        <span key={i} style={{ display: 'contents' }}>
          {k > 0 && i - set[k - 1] > 1 && <span className="gap" aria-hidden="true">…</span>}
          <button type="button" aria-current={i === pag ? 'page' : undefined} aria-label={`Opción ${i + 1}`} onClick={() => ir(i)}>{i + 1}</button>
        </span>
      ))}
      <button type="button" disabled={pag >= n - 1} aria-label="Opción siguiente" onClick={() => ir(pag + 1)}><ChevronRight aria-hidden="true" /></button>
    </nav>
  );
}

export function Horarios({ horarios, pag, setPag }: { horarios: H[]; pag: number; setPag: (p: number) => void }) {
  const [activa, setActiva] = useState<string | null>(null);
  const [dir, setDir] = useState(1);
  const h = horarios[pag];
  const ir = (p: number) => { setDir(p >= pag ? 1 : -1); setPag(p); setActiva(null); };
  return (<>
    <AnimatePresence mode="wait" custom={dir} initial={false}>
      <motion.article key={pag} className="hor" custom={dir}
        variants={{ sale: (d: number) => ({ opacity: 0, x: d * -24 }), entra: { opacity: 1, x: 0 } }}
        initial="sale" animate="entra" exit="sale" transition={{ duration: 0.22, ease: EASE }}>
        <h2><span className="t">Opción {pag + 1} de {horarios.length}<small>{h.dias} {h.dias === 1 ? 'día' : 'días'} · {h.huecos ? `${h.huecos} min de huecos` : 'sin huecos'}</small></span><Copiar h={h} /></h2>
        <div data-tour="semana"><Semana h={h} activa={activa} setActiva={setActiva} /></div>
        <div data-tour="lista"><Lista h={h} i={pag} activa={activa} setActiva={setActiva} /></div>
      </motion.article>
    </AnimatePresence>
    <Paginador n={horarios.length} pag={pag} ir={ir} />
  </>);
}
