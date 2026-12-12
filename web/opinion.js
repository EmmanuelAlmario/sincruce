// Opiniones con preguntas abiertas. Se envían a la API (api/), que las guarda en PostgreSQL.
// API_URL: dirección de la API. En local apunta al puerto 8080; en producción se cambia por la de Render.
// Si la API no responde, el estudiante puede enviar lo mismo por correo (CORREO).
const API_URL = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:8080' : '';
const CORREO = 'emanuelalmarionovoa@gmail.com';
const PREGUNTAS = { logro: '¿Qué querías lograr y lo lograste?', confuso: '¿Qué no entendiste o te confundió?', falto: '¿Qué te faltó? (filtros, materias, tu programa...)', usarias: '¿Lo usarías al matricularte? ¿Por qué sí o por qué no?', coincide: 'Si lo comparas con un horario que de verdad tuviste, ¿coincide? ¿En qué se diferencia?' };
const $ = (s) => document.querySelector(s);

export function iniciarOpinion(contexto_) {
  $('#op-campos').innerHTML = Object.entries(PREGUNTAS).map(([k, q]) => `<label>${q}<textarea name="${k}" rows="3" maxlength="1000"></textarea></label>`).join('');
  $('#op').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target), msg = $('#op-msg'), btn = $('#op button[type=submit]');
    if (f.get('_gotcha')) return ok(); // trampa para bots
    const r = Object.fromEntries(Object.keys(PREGUNTAS).map((k) => [k, (f.get(k) || '').trim()]));
    if (!Object.values(r).some(Boolean)) { msg.className = 'err'; msg.textContent = 'Escribe al menos una respuesta, aunque sea corta.'; return; }
    const contexto = contexto_();
    const datos = { ...r, contacto: (f.get('contacto') || '').trim(), contexto };
    if (!API_URL) return correo(datos, msg); // sin API configurada: correo
    btn.disabled = true; msg.className = ''; msg.textContent = 'Enviando...';
    try {
      const res = await fetch(`${API_URL}/api/opiniones`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
      if (res.status === 429) throw new Error('Ya enviaste varias opiniones. Intenta más tarde.');
      if (!res.ok) throw new Error('No se pudo enviar.');
      ok();
    } catch (err) {
      btn.disabled = false; msg.className = 'err';
      msg.textContent = (err.message.startsWith('Ya') ? err.message : 'No se pudo enviar. Tu texto sigue aquí; intenta de nuevo en un momento o envíalo por correo.') ;
      if (!err.message.startsWith('Ya')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.textContent = 'Enviar por correo'; b.onclick = () => correo(datos, msg); msg.append(' ', b); }
    }
  });
  function correo(datos, msg) {
    const cuerpo = Object.entries(PREGUNTAS).map(([k, q]) => `${q}\n${datos[k] || '-'}`).join('\n\n') + `\n\nContacto: ${datos.contacto || '-'}\n(Contexto: ${JSON.stringify(datos.contexto)})`;
    location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Opinión sincruce (piloto)')}&body=${encodeURIComponent(cuerpo)}`;
    msg.className = ''; msg.textContent = 'Se abrió tu correo con tu opinión ya escrita. Falta que le des enviar.';
  }
  function ok() { $('#op').hidden = true; $('#op-gracias').hidden = false; $('#op-gracias').focus(); }
}
