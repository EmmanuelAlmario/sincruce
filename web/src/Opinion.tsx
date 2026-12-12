import { useState, type FormEvent } from 'react';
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
type Contexto = { programa: string; semestre: string; opcion: number | null; combinaciones: number };

export function Opinion({ contexto }: { contexto: Contexto }) {
  const [r, setR] = useState<Record<string, string>>({});
  const [contacto, setContacto] = useState('');
  const [trampa, setTrampa] = useState('');
  const [estado, setEstado] = useState<{ t: 'idle' | 'envia' | 'err' | 'ok' | 'correo'; m?: string }>({ t: 'idle' });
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
    setEstado({ t: 'envia' });
    try {
      const res = await fetch(`${API_URL}/api/opiniones`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos()) });
      if (res.status === 429) return setEstado({ t: 'err', m: 'Ya enviaste varias opiniones. Intenta más tarde.' });
      if (!res.ok) throw new Error(String(res.status));
      setEstado({ t: 'ok' });
    } catch { setEstado({ t: 'err', m: 'No se pudo enviar. Tu texto sigue aquí; intenta de nuevo en un momento o envíalo por correo.' }); }
  }
  return (
    <section className="opinion" id="opinion" aria-labelledby="opT" data-tour="opinion">
      <h2 id="opT">Tu opinión</h2>
      <p className="op-intro">Esto es un piloto y lo estoy mejorando con lo que me cuentes. Responde lo que quieras, con tus palabras; no hace falta contestar todo. No escribas datos sensibles. Junto con tu texto se envía tu programa, tu semestre y cuántas combinaciones veías.</p>
      <AnimatePresence mode="wait" initial={false}>
        {estado.t === 'ok' ? (
          <motion.p key="ok" id="op-gracias" tabIndex={-1} ref={(el) => el?.focus()} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
            <b>Gracias.</b> Tu opinión llegó y la voy a leer. Si quieres sumar algo más, recarga la página.
          </motion.p>
        ) : (
          <motion.form key="f" id="op" noValidate onSubmit={enviar} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <div id="op-campos">{PREGUNTAS.map(([k, q]) => <label key={k}>{q}<textarea rows={3} maxLength={1000} value={r[k] ?? ''} onChange={(e) => setR({ ...r, [k]: e.target.value })} /></label>)}</div>
            <label>Si quieres que te responda, deja un correo o un número (opcional)<input type="text" maxLength={120} autoComplete="off" value={contacto} onChange={(e) => setContacto(e.target.value)} /></label>
            <input className="sr" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
            <button className="btn" type="submit" disabled={estado.t === 'envia'}>{estado.t === 'envia' ? 'Enviando...' : 'Enviar opinión'}</button>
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
