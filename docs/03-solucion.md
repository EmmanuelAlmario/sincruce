# 3. Solución propuesta y por qué

## Arquitectura
```
PDF ──parse.py──▶ bloques.json ──load.py──▶ sincruce.db (SQLite) ──export.py──▶ web/src/datos.json
                                                                                     │
                                                              navegador: React + solver.ts (en un Worker)
```
Todo el cálculo ocurre en el navegador sobre un JSON de 112 KB. No hay servidor.

## Alternativas y por qué esta
| Decisión | Opciones | Elegida | Por qué |
|---|---|---|---|
| Extraer del PDF | texto plano (`-layout`), OCR, `-bbox` | `pdftotext -bbox` | El texto plano pierde la columna (qué día es). OCR sobra: los PDF tienen texto. Con coordenadas, el día sale de la columna. |
| Guardar | JSON, SQLite, PostgreSQL | SQLite | Relaciones reales (muchos a muchos) y consultas para verificar, sin servidor. PostgreSQL pide un servicio para 2.000 filas. |
| Resolver | fuerza bruta, backtracking con poda, SAT/CSP | Backtracking + máscaras de bits | Es un problema de satisfacción de restricciones pequeño (5 a 8 materias, 4 a 30 opciones). Se poda al primer cruce. Un solver CSP sería una dependencia para un problema que cabe en 40 líneas. |
| Detectar cruce | comparar intervalos par a par, máscara | Máscara de 576 bits (6 días × 96 cuartos) | `a & b != 0` en una operación. Pegados (`fin == ini`) no cruzan. |
| Dónde corre | servidor, navegador | Navegador | Privacidad, costo cero, despliegue estático. |
| Interfaz | framework, HTML + módulos | HTML + ES modules | Una pantalla, un formulario y un render: un framework sería más código que la app. |

## Algoritmo
1. Cada materia tiene una lista de clases candidatas (todas las que la ofrecen, de cualquier grupo).
2. Se filtran por preferencias duras (días prohibidos, hora mínima).
3. Se ordenan las materias de menos a más opciones (falla antes).
4. Backtracking: se elige una clase por materia, se acumula la máscara y se descarta si choca.
5. En cada hoja se calcula el costo: `huecos×w1 + días×w2 + madrugón×w3` y se guardan los mejores 5.
6. Tope de 400.000 nodos: si se alcanza, se dice «más de N» y que los mejores son de lo revisado.

Complejidad: peor caso producto de las opciones; la poda lo baja mucho. Medido sobre Software: sem 1 = 5 materias → 74.918 combinaciones en 137 ms; sem 3 = 6 materias → 519.030 en 851 ms.

## Límites conocidos
- Si se alcanza el tope, el «mejor» no es garantizado óptimo. Mejora posible: poda por cota del costo (branch and bound).
- La coincidencia de materias es por nombre normalizado; «Física eléctrica y lab» y «Física eléctrica y laboratorio» serían distintas.
- No sabe de cupos ni de prerrequisitos.
