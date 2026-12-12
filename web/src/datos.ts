import raw from './datos.json';
import type { Bloque, Clase } from './solver.ts';

export type Datos = {
  periodo: string;
  materias: Record<string, string>;
  clases: Record<string, { c: string; m: string; b: Bloque[] }>;
  planes: Record<string, { nombre: string; sem: Record<string, string[]> }>;
};
export const D = raw as unknown as Datos;

export const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const DIAS_LARGO = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const hhmm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
export const bonito = (n: string) => n.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()).replace(/\b(De|Del|Y|La|Las|El|Los|En|Para)\b/g, (c) => c.toLowerCase()).replace(/\b(I{1,3}|Iv|V|Vi{1,3}|Ix|X)\b/g, (c) => c.toUpperCase());
export const sede = (s?: string) => (s && s.includes('_') ? s.split('_')[0] : '');
export const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

export const porMat: Record<string, Clase[]> = {};
for (const [id, c] of Object.entries(D.clases)) (porMat[c.m] ??= []).push({ id, codigo: c.c, mat: c.m, bloques: c.b });

export const planes = Object.entries(D.planes)
  .filter(([, p]) => Object.keys(p.sem).some((s) => s !== '0'))
  .sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, 'es'));
export const semestresDe = (plan: string) => Object.keys(D.planes[plan].sem).filter((s) => s !== '0').sort((a, b) => +a - +b);
export const materiasBase = (plan: string, sem: string) => [...new Set((D.planes[plan].sem[sem] ?? []).map((i) => D.clases[i].m))];
export const porNombre = (a: string, b: string) => D.materias[a].localeCompare(D.materias[b], 'es');
