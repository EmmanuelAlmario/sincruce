// Recorrido guiado: resalta un elemento a la vez y explica para qué sirve. Se abre solo la primera vez.
const PASOS = [
  ['.row', 'Tu programa', 'Elige tu programa y tu semestre. Aquí empieza todo.'],
  ['#mats', 'Tus materias', 'Quita las que no cursas. El número a la derecha es cuántas clases distintas la ofrecen.'],
  ['.extra', 'Otra materia', '¿Te falta una electiva o una materia repetida? Escribe su nombre y la sumas.'],
  ['#prefs', 'Lo que prefieres', 'Marca qué priorizar y qué no puedes: días, horas, huecos entre clases y salones. El horario se recalcula solo.'],
  ['.hor .semana', 'Tu mejor horario', 'Cada bloque dice la materia, de qué hora a qué hora es, el código de clase y el salón. Todo sin cruces.'],
  ['.hor .lista', 'Qué inscribir', 'Esta lista trae los códigos de clase que tendrías que inscribir en Campus.'],
  ['.pager', 'Otras opciones', 'Cambia de página para ver más horarios, ordenados de mejor a peor.'],
  ['#opinion', 'Tu opinión', 'Es un piloto: cuéntame qué no entendiste o qué te faltó. Me sirve mucho.'],
];
const CLAVE = 'sincruce-tour-visto';
const $ = (s) => document.querySelector(s);
let i = 0, pasos = [], vuelve = null;

export function tourVisto() { try { return !!localStorage.getItem(CLAVE); } catch { return false; } }
export function iniciarTour() {
  pasos = PASOS.filter(([s]) => $(s)); if (!pasos.length) return;
  vuelve = document.activeElement; i = 0; $('#tour').hidden = false; document.body.classList.add('en-tour'); ir(0);
}
function cerrar() {
  $('#tour').hidden = true; document.body.classList.remove('en-tour');
  try { localStorage.setItem(CLAVE, '1'); } catch {}
  vuelve?.focus?.();
}
function ir(n) {
  i = n; const [sel, tit, txt] = pasos[i], el = $(sel);
  $('#t-n').textContent = `Paso ${i + 1} de ${pasos.length}`; $('#t-tit').textContent = tit; $('#t-txt').textContent = txt;
  $('#t-ant').hidden = i === 0; $('#t-sig').textContent = i === pasos.length - 1 ? 'Listo' : 'Siguiente';
  el.scrollIntoView({ block: el.offsetHeight > innerHeight * 0.7 ? 'start' : 'center' });
  requestAnimationFrame(poner); $('#t-sig').focus({ preventScroll: true });
}
function poner() {
  if ($('#tour').hidden) return;
  const r = $(pasos[i][0]).getBoundingClientRect(), p = 8;
  const t = Math.max(0, r.top - p), l = Math.max(0, r.left - p), b = Math.min(innerHeight, r.bottom + p), d = Math.min(innerWidth, r.right + p);
  Object.assign($('#t-hole').style, { top: `${t}px`, left: `${l}px`, width: `${d - l}px`, height: `${b - t}px` });
  const c = $('#t-card'); if (innerWidth <= 860) { c.style.top = c.style.left = ''; return; } // en el celular la tarjeta va fija abajo
  const h = c.offsetHeight, w = c.offsetWidth, abajo = innerHeight - b >= h + 16;
  c.style.top = `${abajo ? b + 12 : Math.max(12, t - h - 12)}px`;
  c.style.left = `${Math.min(Math.max(12, l), innerWidth - w - 12)}px`;
}
$('#t-sig').addEventListener('click', () => (i === pasos.length - 1 ? cerrar() : ir(i + 1)));
$('#t-ant').addEventListener('click', () => ir(i - 1));
$('#t-saltar').addEventListener('click', cerrar);
addEventListener('keydown', (e) => { if (!$('#tour').hidden && e.key === 'Escape') cerrar(); });
addEventListener('resize', poner); addEventListener('scroll', poner, { passive: true });
