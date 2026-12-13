import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, CircleHelp, SlidersHorizontal } from 'lucide-react';
import { D, materiasBase, planes, porMat, sede, semestresDe } from './datos.ts';
import { Logo } from './Marca.tsx';
import { Panel, PREFS0, type Prefs } from './Panel.tsx';
import { Copiar, Horarios } from './Horario.tsx';
import { Contador } from './Contador.tsx';
import { Opinion } from './Opinion.tsx';
import { Tour, tourVisto } from './Tour.tsx';
import { useResolver } from './useResolver.ts';
import { useMovil, useTel } from './useMovil.ts';
import { Girar } from './Girar.tsx';
import { latir, track } from './track.ts';
import { bonito } from './datos.ts';
import type { Clase, Opciones } from './solver.ts';

const PESOS: Record<Prefs['prio'], Opciones> = { eq: {}, hu: { pesoHueco: 3, pesoDia: 20 }, di: { pesoHueco: 1, pesoDia: 300 }, ta: { pesoMadrugon: 8, desde: 9 * 60 } };
const guardado = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

export default function App() {
  const [plan, setPlan] = useState(() => { const g = guardado('sincruce-plan'); return g && D.planes[g] ? g : planes.find(([k]) => k === 'TDSOF_2022')?.[0] ?? planes[0][0]; });
  const [sem, setSem] = useState(() => { const g = guardado('sincruce-sem'); return g && semestresDe(plan).includes(g) ? g : semestresDe(plan)[0]; });
  const [extras, setExtras] = useState<Set<string>>(new Set());
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set(materiasBase(plan, sem)));
  const [prefs, setPrefs] = useState<Prefs>(PREFS0);
  const [pag, setPag] = useState(0);
  const [tour, setTour] = useState(false);
  const [hoja, setHoja] = useState(false);
  const ancho = useMovil(), tel = useTel();
  const [forzar, setForzar] = useState(false); // rotación bloqueada: se sigue en vertical con el diseño angosto
  const modo = tel === 'v' && forzar ? null : tel;
  const pa = modo === 'h'; // teléfono de lado: diseño propio
  const movil = ancho && !pa; // diseño angosto con hoja de filtros desde abajo
  useEffect(() => { if (!movil && !pa) setHoja(false); }, [movil, pa]);

  useEffect(() => { try { localStorage.setItem('sincruce-plan', plan); localStorage.setItem('sincruce-sem', sem); } catch { /* sin almacenamiento */ } }, [plan, sem]);
  const reiniciar = (p: string, s: string) => { setPlan(p); setSem(s); setExtras(new Set()); setMarcadas(new Set(materiasBase(p, s))); };

  const listadas = useMemo(() => [...new Set([...materiasBase(plan, sem), ...extras])], [plan, sem, extras]);
  const sedes = useMemo(() => [...new Set(listadas.flatMap((m) => porMat[m].flatMap((c) => c.bloques.map((b) => sede(b[3])))).filter(Boolean))].sort(), [listadas]);
  const elegidas = useMemo(() => listadas.filter((m) => marcadas.has(m)), [listadas, marcadas]);

  const opciones = useMemo<Clase[][] | null>(() => {
    if (!elegidas.length) return null;
    const ok = (c: Clase) => c.bloques.every(([d, a, z, s]) => !prefs.diasNo.has(d) && a >= prefs.desde && (!prefs.hasta || z <= prefs.hasta) && !prefs.sedeNo.has(sede(s)));
    return elegidas.map((m) => porMat[m].filter(ok));
  }, [elegidas, prefs.diasNo, prefs.desde, prefs.hasta, prefs.sedeNo]);
  const params = useMemo<Opciones>(() => ({ k: 30, tope: 400_000, maxDias: prefs.maxDias, maxHueco: prefs.maxHueco, ...PESOS[prefs.prio] }), [prefs.prio, prefs.maxDias, prefs.maxHueco]);
  const { r, calculando } = useResolver(opciones, params);
  useEffect(() => setPag(0), [r]);
  useEffect(() => track('visita'), []);
  const mirando = useRef({ programa: plan, semestre: sem }); mirando.current = { programa: plan, semestre: sem };
  useEffect(() => latir(() => mirando.current), []);
  const contados = useRef(new Set<string>()); // un evento «horarios» por programa y semestre en cada visita
  useEffect(() => { const k = `${plan}|${sem}`; if (r && r.total > 0 && !contados.current.has(k)) { contados.current.add(k); track('horarios', { programa: plan, semestre: sem, combinaciones: r.total }); } }, [r, plan, sem]);
  const [auto, setAuto] = useState(false); // el recorrido automático espera a que haya resultados: apunta a ellos
  useEffect(() => { if (r && !auto) { setAuto(true); if (!tourVisto() && !modo) setTour(true); } }, [r, auto]);

  const sin = r?.sinOpciones.map((i) => bonito(D.materias[elegidas[i]])) ?? [];
  const hayRes = !!r && !sin.length && r.total > 0;
  const nFiltros = prefs.diasNo.size + prefs.sedeNo.size + [prefs.desde, prefs.hasta, prefs.maxDias, prefs.maxHueco].filter(Boolean).length + (prefs.prio !== 'eq' ? 1 : 0) + (listadas.length > elegidas.length ? 1 : 0);
  const verTxt = hayRes ? `Ver ${r.truncado ? 'más de ' : ''}${r.total.toLocaleString('es-CO')} ${r.total === 1 ? 'horario' : 'horarios'}` : 'Listo';
  const progCorto = bonito(D.planes[plan].nombre.replace(/^TECNOLOG[IÍ]A EN /i, 'Tec. '));
  const np = hayRes ? Math.min(pag, r.horarios.length - 1) : 0;
  let cuerpo;
  if (!opciones) cuerpo = <p className="empty">Marca al menos una materia para ver horarios.</p>;
  else if (!r) cuerpo = <p className="empty">Calculando…</p>;
  else if (sin.length) cuerpo = <p className="empty">Con esas preferencias no queda ninguna clase de {sin.map((s, i) => <span key={s}>{i > 0 && ', '}<b>{s}</b></span>)}. Afloja los días, las horas o los salones.</p>;
  else if (!r.total) cuerpo = <p className="empty">Ninguna combinación cumple: se cruzan o no respetan tus límites. Quita una materia o afloja un límite.</p>;
  else cuerpo = <Horarios horarios={r.horarios} pag={Math.min(pag, r.horarios.length - 1)} setPag={setPag} movil={movil} paisaje={pa} />;

  if (modo === 'v') return <Girar onForzar={() => setForzar(true)} />;
  const lead = <p className="lead">Elige tus materias y mira los horarios posibles sin cruce. Datos de los PDF {D.periodo} del Tecnológico Comfenalco, un periodo ya terminado: sirve para ensayar. No es oficial; confirma en Campus.</p>;
  return (<>
    {calculando && <div className="buscando" aria-hidden="true"><i /></div>}
    {pa ? (
      <header className="pa-bar">
        <Logo />
        <button type="button" className="chip" onClick={() => setHoja(true)} aria-haspopup="dialog"><span className="prog">{progCorto} · Sem {sem}</span><span className="fil"><SlidersHorizontal aria-hidden="true" />Filtros{nFiltros > 0 && <b aria-label={`${nFiltros} activos`}>{nFiltros}</b>}</span></button>
        {hayRes && (<>
          <p className="pa-n"><b>{r.truncado ? 'Más de ' : ''}<Contador valor={r.total} /></b> sin cruce</p>
          <div className="pa-nav">
            <button type="button" disabled={!np} aria-label="Opción anterior" onClick={() => setPag(np - 1)}><ChevronLeft aria-hidden="true" /></button>
            <span aria-live="polite">Opción {np + 1} <small>de {r.horarios.length}</small></span>
            <button type="button" disabled={np >= r.horarios.length - 1} aria-label="Opción siguiente" onClick={() => setPag(np + 1)}><ChevronRight aria-hidden="true" /></button>
          </div>
          <Copiar h={r.horarios[np]} corto />
        </>)}
      </header>
    ) : (
      <header className="top">
        <h1><Logo />sincruce<span className="ok">sin choques</span></h1>
        {lead}
        <button type="button" className="link" onClick={() => setTour(true)}><CircleHelp aria-hidden="true" />¿Cómo se usa? Ver el recorrido (1 minuto)</button>
      </header>
    )}
    {movil && <div className="chips"><button type="button" className="chip" onClick={() => setHoja(true)} aria-haspopup="dialog"><span className="prog">{progCorto} · Sem {sem}</span><span className="fil"><SlidersHorizontal aria-hidden="true" />Filtros{nFiltros > 0 && <b aria-label={`${nFiltros} activos`}>{nFiltros}</b>}<ChevronDown aria-hidden="true" /></span></button></div>}
    <main className={`app${pa ? ' pa-app' : ''}`}>
      <Panel movil={movil || pa} lado={pa} abierta={hoja} rapida={movil && tour} verTxt={verTxt} onCerrar={() => setHoja(false)} plan={plan} sem={sem} marcadas={marcadas} extras={extras} sedes={sedes} prefs={prefs}
        onPlan={(p) => reiniciar(p, semestresDe(p)[0])} onSem={(s) => reiniciar(plan, s)} onMarcadas={setMarcadas}
        onExtra={(m) => { setExtras(new Set(extras).add(m)); setMarcadas(new Set(marcadas).add(m)); }}
        onPrefs={(p) => setPrefs({ ...p, sedeNo: new Set([...p.sedeNo].filter((s) => sedes.includes(s))) })} />
      <section className="out" aria-live="polite" aria-label="Resultados">
        {!pa && <p className="count">{r && !sin.length && r.total > 0 && (<>{r.truncado ? <><b>Más de <Contador valor={r.total} /></b> combinaciones sin cruce (revisé las primeras).</> : <><b><Contador valor={r.total} /></b> {r.total === 1 ? 'combinación sin cruce' : 'combinaciones sin cruce'}.</>}{r.horarios.length > 1 && (movil ? ' La opción 1 es la mejor según lo que priorizas.' : ' La opción 1 es la mejor según lo que priorizas; las demás están abajo, ordenadas.')}</>)}{r && !sin.length && r.total === 0 && '0 combinaciones sin cruce'}</p>}
        <div className={`res${calculando ? ' calc' : ''}`}>{cuerpo}</div>
      </section>
    </main>
    {pa && <aside className="top pa-info">{lead}</aside>}
    <Opinion contexto={{ programa: plan, semestre: sem, opcion: r?.horarios.length ? pag + 1 : null, combinaciones: r?.total ?? 0,
      prefs: { ...prefs, diasNo: [...prefs.diasNo].sort().join(','), sedeNo: [...prefs.sedeNo].sort().join(',') } }} />
    <footer className="foot">Hecho con los horarios publicados en la página del Tecnológico Comfenalco. Sin nombres de docentes. Las combinaciones se calculan en tu navegador; solo se envía lo que escribas en «Tu opinión». Se cuentan las visitas y cuántas personas hay en la página, de forma anónima: sin cookies y sin guardar tu IP.</footer>
    {tour && !pa && <Tour onCerrar={() => { setTour(false); setHoja(false); }} onPaso={(id) => movil && setHoja(['programa', 'materias', 'extra', 'prefs'].includes(id))} />}
  </>);
}
