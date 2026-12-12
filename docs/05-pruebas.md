# 5. Pruebas y qué no se verificó

## Automáticas (`make test`)
- `solver/solver.test.mjs`: máscaras (pegados no cruzan, solapados sí, otro día no), caso mínimo con una sola combinación, materia sin opciones, costo, y **comparación contra fuerza bruta** en una instancia pseudoaleatoria (276 combinaciones, mismas que el solver).
- `db/load.py`: afirma que Precálculo del curso 142 de Software es lunes 07:00–08:30 `ADPSB_D401` y miércoles 10:45–12:15 `AULSB_C301` (dato verificado contra el PDF original), y que no existe un bloque con `fin <= ini`.
- Revisión visual a 1280 y 390 px: sin errores de consola y sin desbordamiento horizontal.

## Medidas
Software semestre 1: 74.918 combinaciones, 137 ms. Semestre 3: 519.030, 851 ms (Chromium de escritorio y Node; no un celular real).

## Sin verificar
- Que los 33 PDF se lean sin error: el parser solo avisa de archivos con 0 bloques; el contenido se comprobó con un dato de Software, no celda por celda en los demás.
- 44 bloques sin salón y 1 descartado: se contaron, no se revisaron uno a uno.
- La coincidencia de materias entre programas (nombres normalizados).
- Rendimiento y teclado en un celular real y con lector de pantalla.
- La cifra de 60.006 combinaciones de la página de sincruce del portafolio no se reprodujo: esta carga da 74.918 para Software semestre 1 con otro conjunto de PDF; no son comparables sin revisar de dónde salió cada una.
