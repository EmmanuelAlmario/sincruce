// Caso real: todas las materias del semestre de un plan, con todas las clases que las ofrecen.
import { readFileSync } from 'node:fs'; import { resolver } from '../web/src/solver.ts';
const D = JSON.parse(readFileSync(new URL('../web/src/datos.json', import.meta.url)));
const [plan, sem] = process.argv.slice(2);
const ids = D.planes[plan].sem[sem]; const porMat = new Map();
for (const cid of ids) { const c = D.clases[cid]; if (!porMat.has(c.m)) porMat.set(c.m, []); }
for (const [cid, c] of Object.entries(D.clases)) if (porMat.has(c.m)) porMat.get(c.m).push({ id: cid, codigo: c.c, bloques: c.b.map(([d, a, b]) => [d, a, b]) });
const opciones = [...porMat.values()]; console.log(plan, 'sem', sem, '| materias', opciones.length, '| opciones por materia', opciones.map((o) => o.length).join(','));
console.time('resolver'); const r = resolver(opciones, { k: 3 }); console.timeEnd('resolver');
console.log('combinaciones sin cruce:', r.total, r.truncado ? '(truncado)' : '', '| mejor costo', r.horarios[0]?.total, r.horarios[0] && { huecos: r.horarios[0].huecos, dias: r.horarios[0].dias });
