import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';

// Sin API, o si falla, el estudiante puede enviar lo mismo por correo.
import { API_URL } from './api.ts';
const CORREO = 'emanuelalmarionovoa@gmail.com';
// Respuestas cerradas: se pueden contar. Los valores son los que acepta la API (OpinionRequest.java).
const CERRADAS: [string, string, [string, string][]][] = [
  ['logroOk', '¿Lograste armar un horario que te sirva?', [['si', 'Sí'], ['masomenos', 'Más o menos'], ['no', 'No']]],
  ['facil', '¿Qué tan fácil fue? (1 muy difícil, 5 muy fácil)', [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']]],
  ['usariaOk', '¿La usarías en tu próxima matrícula?', [['si', 'Sí'], ['talvez', 'Tal vez'], ['no', 'No']]],
  ['antes', 'La última vez, ¿cuánto te demoraste armando tu horario?', [['lt30', 'Menos de 30 min'], ['30a60', '30 a 60 min'], ['1a2h', '1 a 2 h'], ['gt2h', 'Más de 2 h']]],
  ['esSuyo', '¿El programa y el semestre que elegiste son los tuyos?', [['si', 'Sí'], ['no', 'No, estaba mirando']]],
  ['jornada', '¿En qué jornada estudias?', [['diurna', 'Diurna'], ['nocturna', 'Nocturna'], ['nose', 'No sé']]],
  ['trabaja', '¿Trabajas mientras estudias?', [['no', 'No'], ['dia', 'Sí, de día'], ['noche', 'Sí, de noche'], ['turnos', 'Sí, por turnos']]],
  ['fuente', '¿Cómo llegaste a sincruce?', [['estado', 'Estado de WhatsApp'], ['companero', 'Un compañero'], ['grupo', 'Grupo de WhatsApp'], ['otro', 'Otro']]],
];
const PREGUNTAS = [
  ['confuso', '¿Qué no entendiste o te confundió?'], ['falto', '¿Qué te faltó? (filtros, materias, tu programa...)'],
  ['coincide', 'Si lo comparas con un horario que de verdad tuviste, ¿coincide? ¿En qué se diferencia?'],
] as const;
const PENDIENTE = 'sincruce-opinion-pendiente';
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Entrega = 'enviando' | 'entregada' | 'pendiente';

// El plan gratuito de Render se duerme y tarda cerca de un minuto en despertar. Por eso la pantalla confirma al instante
// y esto entrega en segundo plano: reintenta con pausas, y si no lo logra guarda la opinión en el navegador y lo intenta en la próxima visita.
// Devuelve true si llegó (o si el servidor la rechazó por inválida: reintentar no sirve).
async function entregar(datos: unknown): Promise<boolean> {
  for (const pausa of [0, 4000, 8000, 15000, 30000, 60000]) {
    await espera(pausa);
    try {
      const res = await fetch(`${API_URL}/api/opiniones`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
      if (res.ok) return true;
      if (res.status < 500) return res.status !== 429; // 4xx: no se reintenta (429: demasiados envíos)
    } catch { /* sin red o API despertando: se reintenta */ }
  }
  return false;
}
type Prefs = { prio: string; diasNo: string; desde: number; hasta: number; maxDias: number; maxHueco: number; sedeNo: string };
type Contexto = { programa: string; semestre: string; opcion: number | null; combinaciones: number; prefs: Prefs };

export function Opinion({ contexto }: { contexto: Contexto }) {
  const [r, setR] = useState<Record<string, string>>({});
  const [c, setC] = useState<Record<string, string>>({}); // respuestas cerradas
  const [contacto, setContacto] = useState('');
  const [trampa, setTrampa] = useState('');
  const [estado, setEstado] = useState<{ t: 'idle' | 'err' | 'ok' | 'correo'; m?: string }>({ t: 'idle' });
  const [entrega, setEntrega] = useState<Entrega>('enviando');
  useEffect(() => { // despierta la API apenas se abre la página, y reenvía lo que quedó pendiente de otra visita
    if (!API_URL) return;
    fetch(`${API_URL}/api/salud`, { mode: 'no-cors' }).catch(() => {});
    try { const p = localStorage.getItem(PENDIENTE); if (p) entregar(JSON.parse(p)).then((ok) => { if (ok) localStorage.removeItem(PENDIENTE); }); } catch { /* almacenamiento no disponible */ }
  }, []);
  const datos = () => ({
    ...Object.fromEntries(PREGUNTAS.map(([k]) => [k, (r[k] ?? '').trim()])),
    ...Object.fromEntries(CERRADAS.filter(([k]) => c[k]).map(([k]) => [k, k === 'facil' ? Number(c[k]) : c[k]])),
    contacto: contacto.trim(), contexto,
  });
  const porCorreo = () => {
    const d = datos() as Record<string, unknown> & { contexto: Contexto; contacto: string };
    const cuerpo = [...CERRADAS.map(([k, q, ops]) => `${q}\n${ops.find(([v]) => v === c[k])?.[1] ?? '-'}`), ...PREGUNTAS.map(([k, q]) => `${q}\n${d[k] || '-'}`)].join('\n\n') + `\n\nContacto: ${d.contacto || '-'}\n(Contexto: ${JSON.stringify(d.contexto)})`;
    location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Opinión sincruce (piloto)')}&body=${encodeURIComponent(cuerpo)}`;
    setEstado({ t: 'correo' });
  };
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (trampa) return setEstado({ t: 'ok' }); // trampa para bots
    if (!PREGUNTAS.some(([k]) => (r[k] ?? '').trim()) && !CERRADAS.some(([k]) => c[k])) return setEstado({ t: 'err', m: 'Responde al menos una pregunta, aunque sea con un toque.' });
    if (!API_URL) return porCorreo();
    const d = datos();
    try { localStorage.setItem(PENDIENTE, JSON.stringify(d)); } catch { /* sin almacenamiento: solo se reintenta mientras la página siga abierta */ }
    setEntrega('enviando'); setEstado({ t: 'ok' });
    entregar(d).then((ok) => {
      if (ok) { try { localStorage.removeItem(PENDIENTE); } catch { /* nada */ } }
      setEntrega(ok ? 'entregada' : 'pendiente');
    });
  }
  return (
    <section className="opinion" id="opinion" aria-labelledby="opT" data-tour="opinion">
      <h2 id="opT">Tu opinión</h2>
      <p className="op-intro">Esto es un piloto y lo estoy mejorando con lo que me cuentes. Responde lo que quieras; no hace falta contestar todo. No escribas datos sensibles. Junto con tus respuestas se envía tu programa, tu semestre, cuántas combinaciones veías y los filtros que usaste. No pido tu nombre.</p>
      <AnimatePresence mode="wait" initial={false}>
        {estado.t === 'ok' ? (
          <motion.p key="ok" id="op-gracias" tabIndex={-1} ref={(el) => el?.focus()} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
            <b>Gracias, tu opinión se envió.</b> La voy a leer. Si quieres sumar algo más, recarga la página.
            {entrega === 'pendiente' && <span className="aviso"> No pude confirmar que llegara: quedó guardada en este navegador y se reintenta cuando vuelvas. <button type="button" className="link" onClick={porCorreo}>Enviar por correo</button></span>}
          </motion.p>
        ) : (
          <motion.form key="f" id="op" noValidate onSubmit={enviar} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <div id="op-cerradas">{CERRADAS.map(([k, q, ops]) => (
              <fieldset key={k}><legend>{q}</legend>
                <div className="seg" style={{ gridTemplateColumns: `repeat(${ops.length === 4 ? 2 : ops.length}, 1fr)` }}>{ops.map(([v, n]) => <label key={v}><input type="radio" name={`op-${k}`} checked={c[k] === v} onChange={() => setC({ ...c, [k]: v })} /><span>{n}</span></label>)}</div>
              </fieldset>
            ))}</div>
            <div id="op-campos">{PREGUNTAS.map(([k, q]) => <label key={k}>{q}<textarea rows={3} maxLength={1000} value={r[k] ?? ''} onChange={(e) => setR({ ...r, [k]: e.target.value })} /></label>)}</div>
            <label>Si quieres que te responda, deja un correo o un número (opcional)<input type="text" name="contacto" maxLength={120} autoComplete="off" value={contacto} onChange={(e) => setContacto(e.target.value)} /></label>
            <input className="sr" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
            <button className="btn" type="submit" >Enviar opinión</button>
            <p id="op-msg" role="status" className={estado.t === 'err' ? 'err' : ''}>
              {estado.t === 'err' && <>{estado.m} {estado.m?.startsWith('No se pudo') && <button type="button" className="link" onClick={porCorreo}>Enviar por correo</button>}</>}
              {estado.t === 'correo' && 'Se abrió tu correo con tu opinión ya escrita. Falta que le des enviar.'}
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}
