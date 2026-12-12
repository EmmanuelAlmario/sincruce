// Opiniones con preguntas abiertas. Una página estática no guarda nada sola:
// ENDPOINT = dirección de un servicio que reciba un POST JSON (por ejemplo https://formspree.io/f/XXXX). Vacío = se abre un correo ya redactado.
const ENDPOINT = '';
const CORREO = 'emanuelalmarionovoa@gmail.com';
const PREGUNTAS = { logro: '¿Qué querías lograr y lo lograste?', confuso: '¿Qué no entendiste o te confundió?', falto: '¿Qué te faltó? (filtros, materias, tu programa...)', usarias: '¿Lo usarías al matricularte? ¿Por qué sí o por qué no?', real: 'Si lo comparas con un horario que de verdad tuviste, ¿coincide? ¿En qué se diferencia?' };
const $ = (s) => document.querySelector(s);

export function iniciarOpinion(contexto) {
  $('#op-campos').innerHTML = Object.entries(PREGUNTAS).map(([k, q]) => `<label>${q}<textarea name="${k}" rows="3" maxlength="1000"></textarea></label>`).join('');
  $('#op').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target), msg = $('#op-msg'), btn = $('#op button[type=submit]');
    if (f.get('_gotcha')) return ok(); // trampa para bots
    const r = Object.fromEntries(Object.keys(PREGUNTAS).map((k) => [k, (f.get(k) || '').trim()]));
    if (!Object.values(r).some(Boolean)) { msg.className = 'err'; msg.textContent = 'Escribe al menos una respuesta, aunque sea corta.'; return; }
    const datos = { ...r, contacto: (f.get('contacto') || '').trim(), contexto: contexto(), enviado: new Date().toISOString() };
    if (!ENDPOINT) { // sin servicio: correo ya redactado
      const cuerpo = Object.entries(PREGUNTAS).map(([k, q]) => `${q}\n${r[k] || '-'}`).join('\n\n') + `\n\nContacto: ${datos.contacto || '-'}\n(Contexto: ${JSON.stringify(datos.contexto)})`;
      location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Opinión sincruce (piloto)')}&body=${encodeURIComponent(cuerpo)}`;
      msg.className = ''; msg.textContent = 'Se abrió tu correo con tu opinión ya escrita. Falta que le des enviar.'; return;
    }
    btn.disabled = true; msg.className = ''; msg.textContent = 'Enviando...';
    try {
      const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(datos) });
      if (!res.ok) throw new Error(res.status); ok();
    } catch { btn.disabled = false; msg.className = 'err'; msg.textContent = 'No se pudo enviar. Tu texto sigue aquí; intenta de nuevo en un momento.'; }
  });
  function ok() { $('#op').hidden = true; $('#op-gracias').hidden = false; $('#op-gracias').focus(); }
}
