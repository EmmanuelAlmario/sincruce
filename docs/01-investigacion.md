# 1. Investigación

Fuente: la página de horarios del Tecnológico Comfenalco enlaza una carpeta de Drive por programa (31 carpetas, periodo 2026-2). Descargué los 60 archivos y los leí.

## Qué hay
| Formato | Archivos | Uso |
|---|---|---|
| PDF con grilla «# CLASE» | 33 | Entran al MVP |
| PDF de malla curricular (Civil, Construcciones, Control Electrónico) | 4 | Fuera: no son horarios |
| RTF (Psicología, Licenciatura) | 15 | Fuera: sin posiciones, otro formato |
| DOCX (Seguridad e Higiene, Control de Calidad) | 7 | Fuera |
| XLSX (Ambiental) | 1 | Fuera: otra estructura |

Los 33 PDF de grilla salen casi todos de Word; cuatro, de Excel.

## Lo que se repite
- Encabezado `CICLO / PROGRAMA / PLAN / SEMESTRE / CURSO` (o `JORNADA`) y grilla lunes a sábado.
- Celda: `# CLASE nnnn`, materia, `HH:MM - HH:MM`, salón.
- Rejilla de 45 min: de unos 2.800 rangos horarios, 1.703 duran 90 min, 785 duran 135, 236 duran 45 y 70 duran 180.
- Inicios típicos: 07:00, 07:45, 08:30, 09:15, 10:00, 10:45 (día); 18:45, 19:30, 20:15, 21:00 (noche).
- Salón `PREFIJO_CÓDIGO` (`AULSA`, `AULSB`, `LABSB`...), más «SALA DE SISTEMAS» y «VIRTUAL» sin código.
- El ciclo `2663` equivale al periodo `2026-2`.

## Lo que cambia
- El grupo se nombra por `CURSO`, por `JORNADA` o por `SEMESTRE_n CASD`.
- La jornada se escribe MAÑANA, NOCHE, NOCTURNA o DIURNA, con «SECCIÓN n».
- El código de plan no tiene un formato único (`TDSOF_2022`, `TGNIN2021`, `UCPBCSETGC`, `EGRESADOS...`).
- Hay una columna `HORA` en unos PDF y no en otros.
- En algunos, el docente aparece bajo el salón (ignorado por decisión de diseño).
- Algunas celdas traen `CLASE PARALELA 3844`.

## Hallazgo que cambió el modelo
281 códigos de clase aparecen en **más de un grupo**, y en 261 casos con exactamente los mismos bloques: una clase es compartida entre grupos y planes (por ejemplo, Cálculo para varias ingenierías). Por eso `clase` es única por periodo y `grupo_clase` es una relación muchos a muchos.

## Trabajo previo
El prototipo `uni-scheduler` y el parser de Software (`.oil-ui/datos-horario/parse.py`) ya extraían bloques con `pdftotext -bbox`. Este parser generaliza esa idea.
