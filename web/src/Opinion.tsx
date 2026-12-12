import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';

// VITE_API_URL: dirección de la API (api/). En desarrollo apunta al puerto 8080; en producción se pone al construir.
// Sin API, o si falla, el estudiante puede enviar lo mismo por correo.
const API_URL: string = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '');
const CORREO = 'emanuelalmarionovoa@gmail.com';
const PREGUNTAS = [
  ['logro', '¿Qué querías lograr y lo lograste?'], ['confuso', '¿Qué no entendiste o te confundió?'],
  ['falto', '¿Qué te faltó? (filtros, materias, tu programa...)'], ['usarias', '¿Lo usarías al matricularte? ¿Por qué sí o por qué no?'],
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
type Contexto = { programa: string; semestre: string; opcion: number | null; combinaciones: number };

export function Opinion({ contexto }: { contexto: Contexto }) {
  const [r, setR] = useState<Record<string, string>>({});
  const [contacto, setContacto] = useState('');
  const [trampa, setTrampa] = useState('');
  const [estado, setEstado] = useState<{ t: 'idle' | 'err' | 'ok' | 'correo'; m?: string }>({ t: 'idle' });
  const [entrega, setEntrega] = useState<Entrega>('enviando');
  useEffect(() => { // despierta la API apenas se abre la página, y reenvía lo que quedó pendiente de otra visita
    if (!API_URL) return;
    fetch(`${API_URL}/api/salud`, { mode: 'no-cors' }).catch(() => {});
    try { const p = localStorage.getItem(PENDIENTE); if (p) entregar(JSON.parse(p)).then((ok) => { if (ok) localStorage.removeItem(PENDIENTE); }); } catch { /* almacenamiento no disponible */ }
  }, []);
  const datos = () => ({ ...Object.fromEntries(PREGUNTAS.map(([k]) => [k, (r[k] ?? '').trim()])), contacto: contacto.trim(), contexto });
  const porCorreo = () => {
    const d = datos() as Record<string, unknown> & { contexto: Contexto; contacto: string };
    const cuerpo = PREGUNTAS.map(([k, q]) => `${q}\n${d[k] || '-'}`).join('\n\n') + `\n\nContacto: ${d.contacto || '-'}\n(Contexto: ${JSON.stringify(d.contexto)})`;
    location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Opinión sincruce (piloto)')}&body=${encodeURIComponent(cuerpo)}`;
    setEstado({ t: 'correo' });
  };
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (trampa) return setEstado({ t: 'ok' }); // trampa para bots
    if (!PREGUNTAS.some(([k]) => (r[k] ?? '').trim())) return setEstado({ t: 'err', m: 'Escribe al menos una respuesta, aunque sea corta.' });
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
      <p className="op-intro">Esto es un piloto y lo estoy mejorando con lo que me cuentes. Responde lo que quieras, con tus palabras; no hace falta contestar todo. No escribas datos sensibles. Junto con tu texto se envía tu programa, tu semestre y cuántas combinaciones veías.</p>
      <AnimatePresence mode="wait" initial={false}>
        {estado.t === 'ok' ? (
          <motion.p key="ok" id="op-gracias" tabIndex={-1} ref={(el) => el?.focus()} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
            <b>Gracias, tu opinión se envió.</b> La voy a leer. Si quieres sumar algo más, recarga la página.
            {entrega === 'pendiente' && <span className="aviso"> No pude confirmar que llegara: quedó guardada en este navegador y se reintenta cuando vuelvas. <button type="button" className="link" onClick={porCorreo}>Enviar por correo</button></span>}
          </motion.p>
        ) : (
          <motion.form key="f" id="op" noValidate onSubmit={enviar} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <div id="op-campos">{PREGUNTAS.map(([k, q]) => <label key={k}>{q}<textarea rows={3} maxLength={1000} value={r[k] ?? ''} onChange={(e) => setR({ ...r, [k]: e.target.value })} /></label>)}</div>
            <label>Si quieres que te responda, deja un correo o un número (opcional)<input type="text" maxLength={120} autoComplete="off" value={contacto} onChange={(e) => setContacto(e.target.value)} /></label>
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
