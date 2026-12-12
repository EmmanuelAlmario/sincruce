import { useEffect, useId, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { D, DIAS, DIAS_LARGO, bonito, materiasBase, planes, porMat, porNombre, semestresDe, sinTildes } from './datos.ts';

export type Prefs = { prio: 'eq' | 'hu' | 'di' | 'ta'; diasNo: Set<number>; desde: number; hasta: number; maxDias: number; maxHueco: number; sedeNo: Set<string> };
export const PREFS0: Prefs = { prio: 'eq', diasNo: new Set(), desde: 0, hasta: 0, maxDias: 0, maxHueco: 0, sedeNo: new Set() };

const PRIOS: [Prefs['prio'], string][] = [['eq', 'Equilibrado'], ['hu', 'Menos huecos'], ['di', 'Menos días'], ['ta', 'Más tarde']];
const toggle = <T,>(s: Set<T>, v: T) => { const n = new Set(s); n.has(v) ? n.delete(v) : n.add(v); return n; };

type Props = {
  plan: string; sem: string; marcadas: Set<string>; extras: Set<string>; sedes: string[]; prefs: Prefs;
  onPlan: (p: string) => void; onSem: (s: string) => void; onMarcadas: (s: Set<string>) => void; onExtra: (m: string) => void; onPrefs: (p: Prefs) => void;
  movil?: boolean; lado?: boolean; abierta?: boolean; rapida?: boolean; verTxt?: string; onCerrar?: () => void; // en móvil el panel es una hoja desde abajo
};

export function Panel({ plan, sem, marcadas, extras, sedes, prefs, onPlan, onSem, onMarcadas, onExtra, onPrefs, movil, lado, abierta, rapida, verTxt, onCerrar }: Props) {
  const id = useId();
  const [buscar, setBuscar] = useState('');
  const mats = useMemo(() => [...new Set([...materiasBase(plan, sem), ...extras])].sort(porNombre), [plan, sem, extras]);
  const hojaViva = !!movil && !!abierta && !rapida; // durante el recorrido no se atrapa el foco ni se bloquea la página
  useEffect(() => {
    if (!hojaViva) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar?.();
    document.body.style.overflow = 'hidden'; addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', k); };
  }, [hojaViva, onCerrar]);
  const set = (p: Partial<Prefs>) => onPrefs({ ...prefs, ...p });
  const hora = (valor: number, cambia: (n: number) => void, opciones: [number, string][], t: string) => (
    <label>{t}<select value={valor} onChange={(e) => cambia(+e.target.value)}>{opciones.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
  );
  return (<>
    {movil && <div className={`hoja-fondo${abierta ? ' on' : ''}`} onClick={onCerrar} aria-hidden="true" />}
    <form className={`panel${movil ? ' hoja' : ''}${movil && abierta ? ' abierta' : ''}${lado ? ' lado' : ''}${rapida ? ' rapida' : ''}`} autoComplete="off" aria-label="Tus materias y preferencias" onSubmit={(e) => e.preventDefault()}
      {...(movil ? { role: 'dialog', 'aria-modal': true, inert: !abierta } : {})}>
      {movil && <div className="hoja-cab"><i aria-hidden="true" /><h2>Tus materias y preferencias</h2><button type="button" aria-label="Cerrar" onClick={onCerrar} ref={(b) => { if (hojaViva) b?.focus({ preventScroll: true }); }}><X aria-hidden="true" /></button></div>}
      <div className="row" data-tour="programa">
        <label>Programa
          <select value={plan} onChange={(e) => onPlan(e.target.value)}>
            {planes.map(([k, p]) => <option key={k} value={k}>{bonito(p.nombre.replace(/^TECNOLOG[IÍ]A EN /i, 'Tec. ').slice(0, 44))} · {k}</option>)}
          </select>
        </label>
        <label>Semestre
          <select value={sem} onChange={(e) => onSem(e.target.value)}>{semestresDe(plan).map((s) => <option key={s}>{s}</option>)}</select>
        </label>
      </div>

      <fieldset data-tour="materias">
        <legend>Materias</legend>
        <p className="hint">{mats.length} materias. Quita las que no cursas; el número es cuántas clases las ofrecen.</p>
        <ul className="mats">
          {mats.map((m) => (
            <li key={m}><label>
              <input type="checkbox" checked={marcadas.has(m)} onChange={() => onMarcadas(toggle(marcadas, m))} />
              <span className="n">{bonito(D.materias[m])}</span><span className="o">{porMat[m].length}</span>
            </label></li>
          ))}
        </ul>
        <label className="extra" data-tour="extra">Añadir otra materia (de otro semestre, electiva o repetida)
          <input list={id} placeholder="Escribe para buscar" value={buscar} onChange={(e) => {
            setBuscar(e.target.value);
            const q = sinTildes(e.target.value), m = Object.entries(D.materias).find(([, n]) => sinTildes(n) === q);
            if (m) { onExtra(m[0]); setBuscar(''); }
          }} />
          <datalist id={id}>{Object.values(D.materias).sort((a, b) => a.localeCompare(b, 'es')).map((n) => <option key={n} value={bonito(n)} />)}</datalist>
        </label>
      </fieldset>

      <fieldset data-tour="prefs">
        <legend>Preferencias</legend>
        <div className="seg" role="radiogroup" aria-label="Qué priorizar">
          {PRIOS.map(([v, n]) => <label key={v}><input type="radio" name="prio" checked={prefs.prio === v} onChange={() => set({ prio: v })} /><span>{n}</span></label>)}
        </div>
        <p className="sub" id="noPuedo">No puedo ir el:</p>
        <div className="days" role="group" aria-labelledby="noPuedo">
          {DIAS.map((d, i) => <label key={d}><input type="checkbox" checked={prefs.diasNo.has(i)} onChange={() => set({ diasNo: toggle(prefs.diasNo, i) })} /><span title={DIAS_LARGO[i]}>{d}</span></label>)}
        </div>
        <div className="two">
          {hora(prefs.desde, (desde) => set({ desde }), [[0, 'cualquier hora'], [450, '7:30'], [480, '8:00'], [510, '8:30'], [540, '9:00'], [600, '10:00']], 'No antes de')}
          {hora(prefs.hasta, (hasta) => set({ hasta }), [[0, 'cualquier hora'], [720, '12:00'], [840, '14:00'], [960, '16:00'], [1080, '18:00'], [1200, '20:00']], 'No después de')}
        </div>
        <div className="two">
          {hora(prefs.maxDias, (maxDias) => set({ maxDias }), [[0, 'sin límite'], [3, '3 días'], [4, '4 días'], [5, '5 días']], 'Máximo de días')}
          {hora(prefs.maxHueco, (maxHueco) => set({ maxHueco }), [[0, 'sin límite'], [45, '45 min'], [90, '1 h 30'], [180, '3 h']], 'Hueco máximo')}
        </div>
        {sedes.length > 1 && (<>
          <p className="sub" id="sedeT">Evitar salones que empiecen por:</p>
          <div className="days sedes" role="group" aria-labelledby="sedeT">
            {sedes.map((s) => <label key={s}><input type="checkbox" checked={prefs.sedeNo.has(s)} onChange={() => set({ sedeNo: toggle(prefs.sedeNo, s) })} /><span>{s}</span></label>)}
          </div>
        </>)}
      </fieldset>
      {movil && <div className="hoja-pie"><button type="button" className="btn" onClick={onCerrar}>{verTxt ?? 'Listo'}</button></div>}
    </form>
  </>);
}
