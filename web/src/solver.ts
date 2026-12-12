// Combina una clase por materia sin cruces. Una clase = {id, bloques:[[dia, iniMin, finMin, salon?], ...]}.
// Cada bloque se vuelve una máscara de cuartos de hora (6 días x 96): cruce = (a & b) != 0. Pegados (fin == ini) no cruzan.
export type Bloque = [dia: number, ini: number, fin: number, salon?: string];
export type Clase = { id: string; codigo: string; mat: string; bloques: Bloque[] };
export type Pesos = { pesoHueco?: number; pesoDia?: number; pesoMadrugon?: number; desde?: number };
export type Costo = { huecos: number; dias: number; mayorHueco: number; total: number };
export type Horario = Costo & { clases: Clase[] };
export type Resultado = { horarios: Horario[]; total: number; truncado: boolean; sinOpciones: number[] };
export type Opciones = Pesos & { k?: number; tope?: number; maxDias?: number; maxHueco?: number };

const Q = 15, QD = 96;
export const mascara = (bloques: Bloque[]): bigint => bloques.reduce((m, [d, a, b]) => {
  for (let q = Math.floor(a / Q); q < Math.ceil(b / Q); q++) m |= 1n << BigInt(d * QD + q);
  return m;
}, 0n);

// Costo de un horario (menor es mejor): minutos muertos entre clases, días que hay que ir, y madrugar.
export function costo(clases: Clase[], p: Pesos = {}): Costo {
  const { pesoHueco = 1, pesoDia = 60, pesoMadrugon = 2, desde = 7 * 60 } = p;
  const porDia = new Map<number, [number, number][]>();
  for (const c of clases) for (const [d, a, b] of c.bloques) (porDia.get(d) ?? porDia.set(d, []).get(d)!).push([a, b]);
  let huecos = 0, mad = 0, mayorHueco = 0;
  for (const v of porDia.values()) {
    v.sort((x, y) => x[0] - y[0]);
    for (let i = 1; i < v.length; i++) { const g = Math.max(0, v[i][0] - v[i - 1][1]); huecos += g; mayorHueco = Math.max(mayorHueco, g); }
    mad += Math.max(0, desde - v[0][0]);
  }
  return { huecos, dias: porDia.size, mayorHueco, total: pesoHueco * huecos + pesoDia * porDia.size + pesoMadrugon * mad };
}

// opciones[i] = clases candidatas de la materia i. maxDias / maxHueco (min) son límites duros opcionales.
// Devuelve los mejores `k` horarios y cuántos hay (hasta `tope` nodos visitados).
export function resolver(opciones: Clase[][], { k = 10, tope = 2_000_000, maxDias = 0, maxHueco = 0, ...prefs }: Opciones = {}): Resultado {
  const ops = opciones.map((cs, i) => ({ i, cs: cs.map((c) => ({ c, m: mascara(c.bloques) })) })).sort((a, b) => a.cs.length - b.cs.length);
  if (ops.some((o) => o.cs.length === 0)) return { horarios: [], total: 0, truncado: false, sinOpciones: ops.filter((o) => !o.cs.length).map((o) => o.i) };
  const mejores: Horario[] = []; let total = 0, nodos = 0, truncado = false; const elegido: { c: Clase; m: bigint }[] = new Array(ops.length);
  (function ir(n: number, acc: bigint) {
    if (truncado) return;
    if (n === ops.length) {
      const clases = elegido.map((e) => e.c); const s = costo(clases, prefs);
      if ((maxDias && s.dias > maxDias) || (maxHueco && s.mayorHueco > maxHueco)) return; // límites duros: no cuentan
      total++;
      if (mejores.length < k || s.total < mejores.at(-1)!.total) { mejores.push({ ...s, clases: [...clases] }); mejores.sort((a, b) => a.total - b.total); if (mejores.length > k) mejores.pop(); }
      return;
    }
    for (const e of ops[n].cs) {
      if (++nodos > tope) { truncado = true; return; }
      if (e.m & acc) continue;
      elegido[n] = e; ir(n + 1, acc | e.m);
    }
  })(0, 0n);
  return { horarios: mejores, total, truncado, sinOpciones: [] };
}
