# sincruce · proyecto principal

Generador de horarios sin cruce para el Tecnológico Comfenalco. Hecho por Claude como ayuda completa; el proyecto de aprendizaje de Ema vive en el vault (`40-proyectos/sincruce`). Ábrelo después de tu propio intento.

## Cómo ejecutarlo
```
make serve          # interfaz en desarrollo (Vite); primero: cd web && npm ci
make test           # solver + carga
make datos PDFS=ruta/a/pdfs   # regenera datos desde los PDF
```
Requiere `pdftotext` (poppler), Python 3 y Node 22 o más. La interfaz usa React, Motion e iconos Lucide (ver `web/package.json`).

Para levantar todo con base de datos: `SINCRUCE_ADMIN_PASSWORD=algo docker compose up --build` y abrir `http://localhost:4800`.

## Qué hay
| Carpeta | Contenido |
|---|---|
| `docs/` | Investigación, requisitos, solución con justificación, modelo de datos, pruebas |
| `parser/` | `parse.py`: PDF (grilla `# CLASE`) a bloques |
| `db/` | `schema.sql`, `load.py` (normaliza y carga SQLite), `export.py` |
| `solver/` | Pruebas del solucionador (el código vive en `web/src/solver.ts`) |
| `web/` | Interfaz en React + TypeScript (Vite): horarios, recorrido y formulario de opinión. El solucionador está en `web/src/solver.ts` |
| `api/` | API de opiniones y métricas: Java 21, Spring Boot y PostgreSQL (ver `docs/06` y `docs/07`) |
| `grafana/` | Tablero de Grafana para las métricas de uso |
| `PRODUCT.md` | Contexto de producto con los supuestos marcados |

Los PDF originales **no** están aquí (traen nombres de docentes). `web/src/datos.json` no tiene docentes.

## Alcance
Solo los 33 PDF con la grilla de Software de 2026-2. Docentes, mallas, RTF/DOCX/XLSX y cupos quedan fuera (ver `docs/02-requisitos.md`).
