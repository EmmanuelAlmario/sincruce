# 4. Modelo de datos

Entidades elegidas por lo que el producto necesita decidir: qué clases ofrece cada materia y a qué horas. Ver `db/schema.sql`.

```mermaid
erDiagram
  PERIODO ||--o{ GRUPO : tiene
  PLAN ||--o{ GRUPO : tiene
  PERIODO ||--o{ CLASE : ofrece
  MATERIA ||--o{ CLASE : es_de
  GRUPO ||--o{ GRUPO_CLASE : incluye
  CLASE ||--o{ GRUPO_CLASE : esta_en
  CLASE ||--|{ BLOQUE : se_dicta_en
  SALON |o--o{ BLOQUE : aloja
```

| Tabla | Qué es | Clave natural |
|---|---|---|
| periodo | `2026-2` (el PDF dice 2663) | codigo |
| plan | plan de estudios; el nombre del programa es un atributo | codigo (`TDSOF_2022`) |
| grupo | cohorte de un plan en un periodo: semestre, curso, jornada | (periodo, plan, semestre, curso, jornada) |
| materia | nombre normalizado (clave) y etiqueta con tildes | nombre |
| clase | sección que se matricula | (periodo, codigo) |
| grupo_clase | qué grupos ven esa clase | (grupo, clase) |
| bloque | día 0–5, inicio y fin en minutos, salón opcional | (clase, dia, ini) |
| salon | código y sede (prefijo) | codigo |

## Decisiones
- **Plan, no programa, como clave.** El mismo programa aparece con nombres distintos en los PDF; el código de plan es lo estable (aunque no uniforme).
- **Clase única por periodo.** Se descubrió con los datos: 281 clases están en varios grupos. Un `grupo_id` dentro de `clase` duplicaría filas y rompería el conteo de opciones.
- **Minutos desde 00:00.** Comparar y restar horas es aritmética; con texto `07:00` no.
- **Salón opcional.** 44 bloques no traen código (VIRTUAL o sala sin código).
- **Sin docente.** No aporta al cruce y es dato personal.
- **`CHECK (fin > ini)`.** Un bloque invertido se descarta y se cuenta (1 en la carga actual).

## Cifras de la carga (2026-2)
1 periodo · 39 planes · 287 grupos · 394 materias · 195 salones · 1.426 clases (281 compartidas) · 1.758 bloques.
