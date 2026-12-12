// node solver/solver.test.mjs — falla si el solucionador deja de ser correcto.
import assert from 'node:assert/strict';
import { mascara, resolver, costo } from '../web/src/solver.ts';
const c = (id, ...b) => ({ id, bloques: b });
// pegados no cruzan; solapados sí
assert.equal(mascara([[0, 420, 510]]) & mascara([[0, 510, 600]]), 0n);
assert.notEqual(mascara([[0, 420, 510]]) & mascara([[0, 500, 600]]), 0n);
assert.equal(mascara([[0, 420, 510]]) & mascara([[1, 420, 510]]), 0n); // otro día
// dos materias: la 2ª opción de A cruza con B, así que solo queda una combinación
const A = [c('a1', [0, 420, 510]), c('a2', [1, 420, 510])], B = [c('b1', [0, 480, 570])];
const r = resolver([A, B]); assert.equal(r.total, 1); assert.deepEqual(r.horarios[0].clases.map((x) => x.id).sort(), ['a2', 'b1']);
// una materia sin opciones se reporta
assert.deepEqual(resolver([A, []]).sinOpciones, [1]);
// costo: minutos muertos y días
assert.deepEqual(costo([c('x', [0, 420, 510], [0, 600, 690])]), { huecos: 90, dias: 1, mayorHueco: 90, total: 90 + 60 });
// límites duros: con hueco máximo de 60 no hay forma de combinar a1 con un bloque que deja 90 min
assert.equal(resolver([[c('p', [0, 420, 510])], [c('q', [0, 600, 690])]], { maxHueco: 60 }).total, 0);
assert.equal(resolver([[c('p', [0, 420, 510])], [c('q', [0, 600, 690])]], { maxHueco: 90 }).total, 1);
assert.equal(resolver([[c('p', [0, 420, 510])], [c('q', [1, 420, 510])]], { maxDias: 1 }).total, 0);
// contra fuerza bruta en una instancia pseudoaleatoria
let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const inst = Array.from({ length: 5 }, (_, m) => Array.from({ length: 4 }, (_, o) => c(`${m}${o}`, [Math.floor(rnd() * 3), 420 + 45 * Math.floor(rnd() * 8), 0].map((v, i, a) => i === 2 ? a[1] + 90 : v))));
let fb = 0; (function f(i, ch) { if (i === inst.length) { fb++; return; } for (const x of inst[i]) { if (ch.every((y) => (mascara(y.bloques) & mascara(x.bloques)) === 0n)) f(i + 1, [...ch, x]); } })(0, []);
assert.equal(resolver(inst).total, fb); console.log('ok · combinaciones comprobadas contra fuerza bruta:', fb);
