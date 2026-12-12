import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Copy, RotateCw, X } from 'lucide-react';
import { D, DIAS, DIAS_LARGO, bonito, hhmm } from './datos.ts';
import type { Horario as H } from './solver.ts';
import { track } from './track.ts';

const EASE = [0.16, 1, 0.3, 1] as const;

function Semana({ h, activa, setActiva, fit }: { h: H; activa: string | null; setActiva: (id: string | null) => void; fit?: boolean }) {
  const col = new Map(h.clases.map((c, k) => [c.id, k]));
  const usados = h.clases.some((c) => c.bloques.some((b) => b[0] === 5)) ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];
  const todos = h.clases.flatMap((c) => c.bloques);
  const a = Math.floor(Math.min(...todos.map((b) => b[1])) / 60) * 60, z = Math.ceil(Math.max(...todos.map((b) => b[2])) / 60) * 60;
  const horas: number[] = []; for (let m = a; m < z; m += 60) horas.push(m);
  const nH = (z - a) / 60; // fit: la tabla completa llena la altura de --ph; solo baja de 30 px por hora en horarios muy largos, y ahí se desplaza
  const alto = `calc(var(--h) * ${nH})`;
  return (
    <div className="scroll"><div className={`semana${activa ? ' hay' : ''}`} aria-hidden={fit ? undefined : 'true'} style={{ ['--n' as string]: usados.length, ...(fit ? { ['--h' as string]: `max(calc((var(--ph) - 28px) / ${nH}), 30px)` } : {}) }}>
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


// Móvil: un día a la vez, en línea de tiempo y con los huecos marcados. Deslizar cambia de día.
function Agenda({ h, dia, setDia }: { h: H; dia: number; setDia: (d: number) => void }) {
  const col = new Map(h.clases.map((c, k) => [c.id, k]));
  const dias = h.clases.some((c) => c.bloques.some((b) => b[0] === 5)) ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];
  const d = Math.min(dia, dias.length - 1);
  const del = (x: number) => h.clases.flatMap((c) => c.bloques.filter((b) => b[0] === x).map((b) => ({ c, a: b[1], z: b[2], salon: b[3] }))).sort((p, q) => p.a - q.a);
  const lista = del(d);
  const ini = useRef<[number, number]>([0, 0]);
  return (
    <div className="agenda" style={{ touchAction: 'pan-y' }}
      onTouchStart={(e) => { ini.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - ini.current[0], dy = e.changedTouches[0].clientY - ini.current[1]; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) setDia(Math.min(dias.length - 1, Math.max(0, d + (dx < 0 ? 1 : -1)))); }}>
      <div className="dias" role="group" aria-label="Día de la semana">
        {dias.map((x) => { const n = del(x).length; return (
          <button key={x} type="button" aria-pressed={x === d} className={n ? '' : 'vacio'} onClick={() => setDia(x)}>{DIAS[x]}<small>{n ? `${n} ${n === 1 ? 'clase' : 'clases'}` : 'libre'}</small></button>
        ); })}
      </div>
      {lista.length ? (
        <ol className="dia-lista" aria-label={`Clases del ${DIAS_LARGO[d]}`}>
          {lista.map((x, i) => (
            <li key={x.c.id + x.a}>
              {i > 0 && x.a > lista[i - 1].z && <p className="hueco">{x.a - lista[i - 1].z} min libres</p>}
              <div className="item">
                <div className="hora"><b>{hhmm(x.a)}</b>{hhmm(x.z)}</div>
                <div className={`bloque c${col.get(x.c.id)! % 6}`}><b>{bonito(D.materias[x.c.mat])}</b><span>Clase {x.c.codigo}{x.salon ? ` · ${x.salon}` : ''}</span></div>
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="libre"><b>Día libre</b>No tienes clases el {DIAS_LARGO[d]}.</p>}
    </div>
  );
}

// Móvil: la semana completa a pantalla completa. En vertical se gira con CSS para leerla de lado, aunque el teléfono tenga bloqueada la rotación.
function Giro({ h, i, onCerrar }: { h: H; i: number; onCerrar: () => void }) {
  const x = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    x.current?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    document.body.style.overflow = 'hidden'; addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', k); antes?.focus({ preventScroll: true }); };
  }, [onCerrar]);
  return (
    <div className="giro" role="dialog" aria-modal="true" aria-label={`Semana completa de la opción ${i + 1}`}>
      <div className="lienzo">
        <header><h2>Opción {i + 1}<small>{h.dias} {h.dias === 1 ? 'día' : 'días'} · {h.huecos ? `${h.huecos} min de huecos` : 'sin huecos'}</small></h2><button type="button" className="copiar" ref={x} onClick={onCerrar}><X aria-hidden="true" />Cerrar</button></header>
        <Semana h={h} activa={null} setActiva={() => {}} fit />
      </div>
    </div>
  );
}

// Móvil: barra fija abajo, al alcance del pulgar; solo se ve mientras los resultados están en pantalla.
function BarraOpc({ n, pag, ir }: { n: number; pag: number; ir: (p: number) => void }) {
  const [ver, setVer] = useState(true);
  useEffect(() => {
    const e = document.querySelector('.out'); if (!e) return;
    const o = new IntersectionObserver(([x]) => setVer(x.isIntersecting)); o.observe(e); return () => o.disconnect();
  }, []);
  if (n < 2) return null;
  return (
    <nav className={`barra-opc${ver ? ' on' : ''}`} aria-label="Otras opciones de horario" data-tour="pager" inert={!ver}>
      <button type="button" disabled={!pag} aria-label="Opción anterior" onClick={() => ir(pag - 1)}><ChevronLeft aria-hidden="true" /></button>
      <span className="pos" aria-live="polite">Opción {pag + 1} <small>de {n}</small></span>
      <button type="button" disabled={pag >= n - 1} aria-label="Opción siguiente" onClick={() => ir(pag + 1)}><ChevronRight aria-hidden="true" /></button>
    </nav>
  );
}

export function Copiar({ h, corto }: { h: H; corto?: boolean }) {
  const [ok, setOk] = useState(false);
  const texto = [...h.clases].sort((x, y) => D.materias[x.mat].localeCompare(D.materias[y.mat], 'es')).map((c) => `${bonito(D.materias[c.mat])}: clase ${c.codigo}`).join('\n');
  return (
    <button type="button" className="copiar" onClick={async () => { try { await navigator.clipboard.writeText(texto); track('copiar'); setOk(true); setTimeout(() => setOk(false), 1800); } catch { /* sin permiso del portapapeles: no hacemos nada */ } }}>
      {ok ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{ok ? (corto ? 'Copiado' : 'Códigos copiados') : corto ? 'Copiar' : 'Copiar códigos de clase'}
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

export function Horarios({ horarios, pag, setPag, movil, paisaje }: { horarios: H[]; pag: number; setPag: (p: number) => void; movil: boolean; paisaje?: boolean }) {
  const [activa, setActiva] = useState<string | null>(null);
  const [dia, setDia] = useState(0);
  const [giro, setGiro] = useState(false);
  const cerrarGiro = useCallback(() => setGiro(false), []);
  const [dir, setDir] = useState(1);
  const h = horarios[pag];
  const ir = (p: number) => { setDir(p >= pag ? 1 : -1); setPag(p); setActiva(null); };
  if (paisaje) return (<>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={pag} className="pa-sem" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
        <Semana h={h} activa={activa} setActiva={setActiva} fit />
      </motion.div>
    </AnimatePresence>
    <section className="pa-lista"><h2>Qué inscribir · opción {pag + 1}</h2><Lista h={h} i={pag} activa={activa} setActiva={setActiva} /></section>
  </>);
  return (<>
    <AnimatePresence mode="wait" custom={dir} initial={false}>
      <motion.article key={pag} className="hor" custom={dir}
        variants={{ sale: (d: number) => ({ opacity: 0, x: d * -24 }), entra: { opacity: 1, x: 0 } }}
        initial="sale" animate="entra" exit="sale" transition={{ duration: 0.22, ease: EASE }}>
        <h2><span className="t">Opción {pag + 1} de {horarios.length}<small>{h.dias} {h.dias === 1 ? 'día' : 'días'} · {h.huecos ? `${h.huecos} min de huecos` : 'sin huecos'}</small></span>{!movil && <Copiar h={h} />}</h2>
        {movil ? (<>
          <div data-tour="semana"><Agenda h={h} dia={dia} setDia={setDia} /></div>
          <div className="acciones"><Copiar h={h} /><button type="button" className="copiar" onClick={() => setGiro(true)}><RotateCw aria-hidden="true" />Ver semana</button></div>
        </>) : (<>
          <div data-tour="semana"><Semana h={h} activa={activa} setActiva={setActiva} /></div>
          <div data-tour="lista"><Lista h={h} i={pag} activa={activa} setActiva={setActiva} /></div>
        </>)}
      </motion.article>
    </AnimatePresence>
    {movil ? <BarraOpc n={horarios.length} pag={pag} ir={ir} /> : <Paginador n={horarios.length} pag={pag} ir={ir} />}
    {giro && <Giro h={h} i={pag} onCerrar={cerrarGiro} />}
  </>);
}
