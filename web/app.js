import { resolver } from './solver.mjs';
// Formulario de comentarios: pega aquí el enlace de tu Google Form. Vacío = se abre un correo ya redactado.
const FORM_URL = '';
const CORREO = 'emanuelalmarionovoa@gmail.com';
const D = await (await fetch('datos.json')).json();
const $ = (s) => document.querySelector(s);
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], DIAS_L = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const hhmm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const bonito = (n) => n.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()).replace(/\b(De|Del|Y|La|Las|El|Los|En|Para)\b/g, (c) => c.toLowerCase()).replace(/\b(I{1,3}|Iv|V|Vi{1,3}|Ix|X)\b/g, (c) => c.toUpperCase());
const PESOS = { eq: {}, hu: { pesoHueco: 3, pesoDia: 20 }, di: { pesoHueco: 1, pesoDia: 300 }, ta: { pesoMadrugon: 8, desde: 9 * 60 } };
const sede = (s) => (s.includes('_') ? s.split('_')[0] : '');

const porMat = {}; for (const [id, c] of Object.entries(D.clases)) (porMat[c.m] ??= []).push({ id, codigo: c.c, mat: c.m, bloques: c.b });
let listadas = new Set(), marcadas = new Set(), extras = new Set(), sedeNo = new Set();
$('#todas').innerHTML = Object.entries(D.materias).sort((x, y) => x[1].localeCompare(y[1], 'es')).map(([, n]) => `<option value="${bonito(n)}">`).join('');

// --- controles
const planes = Object.entries(D.planes).filter(([, p]) => Object.keys(p.sem).some((s) => s !== '0')).sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, 'es'));
$('#plan').innerHTML = planes.map(([k, p]) => `<option value="${k}">${bonito(p.nombre.replace(/^TECNOLOG[IÍ]A EN /i, 'Tec. ').slice(0, 44))} · ${k}</option>`).join('');
$('#dias').innerHTML = DIAS.map((d, i) => `<label><input type="checkbox" value="${i}"><span title="${DIAS_L[i]}">${d}</span></label>`).join('');
$('#periodo').textContent = D.periodo;

function armarSedes() {
  const ps = [...new Set([...listadas].flatMap((m) => porMat[m].flatMap((c) => c.bloques.map((b) => sede(b[3])))).filter(Boolean))].sort();
  sedeNo = new Set([...sedeNo].filter((s) => ps.includes(s)));
  $('#sedes').innerHTML = ps.map((p) => `<label><input type="checkbox" value="${p}"${sedeNo.has(p) ? ' checked' : ''}><span>${p}</span></label>`).join('');
  $('#sedes').hidden = $('#sedeT').hidden = ps.length < 2;
}
function cargarSemestres() {
  extras = new Set(); marcadas = new Set(); listadas = new Set();
  const sems = Object.keys(D.planes[$('#plan').value].sem).filter((s) => s !== '0').sort((a, b) => a - b);
  $('#sem').innerHTML = sems.map((s) => `<option>${s}</option>`).join('');
  cargarMaterias();
}
function cargarMaterias() {
  const ids = D.planes[$('#plan').value].sem[$('#sem').value] ?? [];
  const base = [...new Set(ids.map((i) => D.clases[i].m))];
  const mats = [...new Set([...base, ...extras])].sort((a, b) => D.materias[a].localeCompare(D.materias[b], 'es'));
  for (const m of mats) if (!marcadas.has(m) && !listadas.has(m)) marcadas.add(m);
  listadas = new Set(mats); marcadas = new Set([...marcadas].filter((m) => listadas.has(m)));
  armarSedes();
  $('#matHint').textContent = `${mats.length} materias. Quita las que no cursas; el número es cuántas clases las ofrecen.`;
  $('#mats').innerHTML = mats.map((m) => `<li><label><input type="checkbox" value="${m}"${marcadas.has(m) ? ' checked' : ''}><span class="n">${bonito(D.materias[m])}</span><span class="o">${porMat[m].length}</span></label></li>`).join('');
  resolverYPintar();
}

// --- resolver
let pendiente = 0;
const pedir = () => { cancelAnimationFrame(pendiente); pendiente = requestAnimationFrame(resolverYPintar); };
function resolverYPintar() {
  const no = new Set([...document.querySelectorAll('#dias input:checked')].map((i) => +i.value)), desde = +$('#desde').value, hasta = +$('#hasta').value;
  const ok = (c) => c.bloques.every(([d, a, z, s]) => !no.has(d) && a >= desde && (!hasta || z <= hasta) && !sedeNo.has(sede(s)));
  const elegidas = [...marcadas];
  if (!elegidas.length) return pintar(null, 'Marca al menos una materia para ver horarios.');
  const opciones = elegidas.map((m) => porMat[m].filter(ok));
  const r = resolver(opciones, { k: 30, tope: 400_000, maxDias: +$('#maxDias').value, maxHueco: +$('#maxHueco').value, ...PESOS[document.querySelector('[name=prio]:checked').value] });
  r.sin = r.sinOpciones.map((i) => D.materias[elegidas[i]]); pintar(r, '');
}

// --- pintar
function pintar(r, vacio) {
  const cuenta = $('#count'), res = $('#res');
  if (!r) { cuenta.textContent = ''; res.innerHTML = `<p class="empty">${vacio}</p>`; return; }
  if (r.sin.length) { cuenta.textContent = ''; res.innerHTML = `<p class="empty">Con esas preferencias no queda ninguna clase de ${r.sin.map(bonito).map((s) => `<b>${s}</b>`).join(', ')}. Afloja los días, las horas o los salones.</p>`; return; }
  if (!r.total) { cuenta.textContent = '0 combinaciones sin cruce'; res.innerHTML = '<p class="empty">Ninguna combinación cumple: se cruzan o no respetan tus límites. Quita una materia o afloja un límite.</p>'; return; }
  const n = r.total.toLocaleString('es-CO');
  cuenta.innerHTML = (r.truncado ? `<b>Más de ${n}</b> combinaciones sin cruce (revisé las primeras).` : `<b>${n}</b> ${r.total === 1 ? 'combinación sin cruce' : 'combinaciones sin cruce'}.`) + (r.horarios.length > 1 ? ` La opción 1 es la mejor según lo que priorizas; las demás están abajo, ordenadas.` : '');
  R = r; pag = 0; mostrar();
}
let R = null, pag = 0;
function comentarios() {
  const ctx = `Programa: ${$('#plan').value} · semestre ${$('#sem').value} · opción ${pag + 1} de ${R.horarios.length} · ${R.total} combinaciones`;
  const preguntas = ['1. ¿Qué querías lograr?', '2. ¿Lo lograste? (sí / más o menos / no)', '3. ¿Qué no entendiste o te confundió?', '4. ¿Qué te faltó (filtros, materias, tu programa)?', '5. ¿El horario que te salió coincide con uno real que hayas tenido? ¿En qué se diferencia?', '6. ¿Lo usarías al matricularte? ¿Por qué sí o no?'].join('\n');
  $('#fbBox').hidden = false;
  $('#fb').href = FORM_URL || `mailto:${CORREO}?subject=${encodeURIComponent('Comentarios sincruce (piloto)')}&body=${encodeURIComponent(`${preguntas}\n\n(Contexto, no lo borres: ${ctx})`)}`;
}
function mostrar() {
  comentarios();
  $('#res').innerHTML = horario(R.horarios[pag], pag) + paginador();
}
// 1 2 3 … 30: siempre el primero, el último y los vecinos de la página actual
function paginador() {
  const n = R.horarios.length; if (n < 2) return '';
  const set = [...new Set([0, n - 1, pag - 1, pag, pag + 1, pag < 2 ? 2 : -1, pag > n - 3 ? n - 3 : -1])].filter((i) => i >= 0 && i < n).sort((x, y) => x - y);
  const items = set.flatMap((i, k) => [...(k && i - set[k - 1] > 1 ? ['<span class="gap" aria-hidden="true">…</span>'] : []), `<button type="button" data-p="${i}"${i === pag ? ' aria-current="page"' : ''} aria-label="Opción ${i + 1}">${i + 1}</button>`]);
  return `<nav class="pager" aria-label="Otras opciones de horario"><button type="button" data-p="${pag - 1}" ${pag ? '' : 'disabled'} aria-label="Opción anterior">‹</button>${items.join('')}<button type="button" data-p="${pag + 1}" ${pag < n - 1 ? '' : 'disabled'} aria-label="Opción siguiente">›</button></nav>`;
}
function horario(h, i) {
  const col = new Map(h.clases.map((c, k) => [c.id, k]));
  const usados = h.clases.some((c) => c.bloques.some((b) => b[0] === 5)) ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];
  const a = Math.floor(Math.min(...h.clases.flatMap((c) => c.bloques.map((b) => b[1]))) / 60) * 60, z = Math.ceil(Math.max(...h.clases.flatMap((c) => c.bloques.map((b) => b[2]))) / 60) * 60;
  const horas = []; for (let m = a; m < z; m += 60) horas.push(m);
  const alto = `calc(var(--h) * ${(z - a) / 60})`;
  const cols = usados.map((d) => `<div class="col"><div class="dn">${DIAS[d]}</div><div class="cuerpo" style="height:${alto}">${h.clases.flatMap((c) => c.bloques.filter((b) => b[0] === d).map((b) => `<div class="blk c${col.get(c.id) % 6}" style="top:${((b[1] - a) / (z - a)) * 100}%;height:${((b[2] - b[1]) / (z - a)) * 100}%;--i:${col.get(c.id)}"><b>${bonito(D.materias[c.mat])}</b><span>${hhmm(b[1])} a ${hhmm(b[2])}</span><span>Clase ${c.codigo}${b[3] ? ` · ${b[3]}` : ''}</span></div>`)).join('')}</div></div>`).join('');
  const filas = [...h.clases].sort((x, y) => D.materias[x.mat].localeCompare(D.materias[y.mat], 'es')).map((c) => `<tr><th scope="row">${bonito(D.materias[c.mat])}</th><td class="cod">${c.codigo}</td><td>${[...c.bloques].sort((p, q) => p[0] - q[0]).map((b) => `${DIAS[b[0]]} ${hhmm(b[1])}–${hhmm(b[2])}${b[3] ? ` · <span class="cod">${b[3]}</span>` : ''}`).join('<br>')}</td></tr>`).join('');
  return `<article class="hor"><h2>Opción ${i + 1} de ${R.horarios.length}<small>${h.dias} ${h.dias === 1 ? 'día' : 'días'} · ${h.huecos ? `${h.huecos} min de huecos` : 'sin huecos'}</small></h2>
  <div class="scroll"><div class="semana" aria-hidden="true" style="--n:${usados.length}"><div class="horas"><div class="dn"></div><div class="cuerpo" style="height:${alto}">${horas.map((m) => `<i style="top:${((m - a) / (z - a)) * 100}%">${hhmm(m)}</i>`).join('')}</div></div>${cols}</div></div>
  <table class="lista"><caption class="sr">Clases a inscribir de la opción ${i + 1}</caption><thead><tr><th>Materia</th><th>Clase</th><th>Horario y salón</th></tr></thead><tbody>${filas}</tbody></table></article>`;
}

// --- eventos
$('#plan').addEventListener('change', cargarSemestres); $('#sem').addEventListener('change', cargarMaterias);
$('#sedes').addEventListener('change', (e) => { e.target.checked ? sedeNo.add(e.target.value) : sedeNo.delete(e.target.value); pedir(); });
$('#extra').addEventListener('change', (e) => {
  const sin = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(), q = sin(e.target.value), m = Object.entries(D.materias).find(([, n]) => sin(n) === q);
  e.target.value = ''; if (!m) return; extras.add(m[0]); marcadas.add(m[0]); cargarMaterias();
});
$('#mats').addEventListener('change', (e) => { e.target.checked ? marcadas.add(e.target.value) : marcadas.delete(e.target.value); pedir(); });
$('#f').addEventListener('change', (e) => { if (!e.target.closest('#mats,#sedes') && !e.target.matches('#plan,#sem,#extra')) pedir(); });
$('#res').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]'); if (!b || b.disabled) return;
  pag = +b.dataset.p; mostrar();
  const t = $('#res .hor').getBoundingClientRect().top; if (t < 0 || t > innerHeight * 0.6) $('#res .hor').scrollIntoView({ block: 'start' });
  $('#res .pager [aria-current]')?.focus({ preventScroll: true });
});
$('#f').addEventListener('submit', (e) => e.preventDefault());
const sw = planes.find(([k]) => k === 'TDSOF_2022'); if (sw) $('#plan').value = sw[0];
cargarSemestres();
