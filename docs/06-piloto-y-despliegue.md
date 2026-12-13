# 6. Piloto, comentarios y despliegue

## Recorrido y opiniones
- **Recorrido** (`web/src/Tour.tsx`): 8 pasos que resaltan una parte de la pantalla y explican para qué sirve. Se abre solo la primera visita (queda guardado en el navegador) y se reabre con «¿Cómo se usa?».
- **Opinión** (`web/src/Opinion.tsx`): sección «Tu opinión» debajo del horario, con 5 preguntas abiertas y un contacto opcional. Cada envío lleva el programa, el semestre, la opción y cuántas combinaciones veía. La pantalla confirma al instante y entrega en segundo plano: reintenta con pausas (hasta unos 2 minutos, para cubrir el despertar de Render), guarda la opinión en el navegador mientras no llegue y la reenvía en la próxima visita. Al abrir la página también despierta la API. Si no logra entregarla avisa y ofrece el correo. Límite: si la respuesta se pierde después de que el servidor guardó, un reintento puede duplicar una opinión.

## API de opiniones (`api/`)
Java 21, Spring Boot 4.2 y PostgreSQL. Guarda las opiniones; la pantalla sigue siendo estática.

| Ruta | Para qué |
|---|---|
| `POST /api/opiniones` | Recibe una opinión. Valida largo (1000 por respuesta) y exige al menos una respuesta. Tope de 5 envíos por IP por hora. |
| `POST /api/eventos` | Cuenta una visita o un uso, sin cookies ni IP (ver `docs/07`). |
| `POST /api/admin/login` | Clave (y código 2FA) a cambio de una sesión de 60 minutos. |
| `GET /api/admin/opiniones` | Lista paginada. Solo con sesión. |
| `DELETE /api/admin/opiniones/{id}` | Borra una opinión y su contacto. Solo con sesión. |
| `POST /api/latido` | «Sigo en la página»: lo manda la app cada minuto. Solo en memoria, no se guarda. |
| `GET /api/admin/presencia` | Personas en la página ahora, por programa y semestre. Solo con sesión. |
| `GET /api/admin/opiniones.csv` | Exporta todo; neutraliza celdas que empiecen por `=`, `+`, `-` o `@` para que Excel no las ejecute como fórmula. |
| `GET /api/salud` | Para que la plataforma sepa que está viva. |

- **Base de datos:** el esquema vive en `api/src/main/resources/db/migration` (Flyway). El contacto (dato personal) va en su propia tabla, `opinion_contacto`, para poder borrarlo sin tocar la opinión.
- **Variables:** `SPRING_DATASOURCE_URL` (`jdbc:postgresql://host/base?sslmode=require`), `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SINCRUCE_ADMIN_PASSWORD` (mínimo 12 caracteres; sin ella el panel responde 503; el resto de variables del panel está en `docs/07`), `SINCRUCE_CORS_ORIGIN` (la dirección de la pantalla; admite varias separadas por coma) y `SINCRUCE_RATE_LIMIT`.
- **Local:** `SINCRUCE_ADMIN_PASSWORD=algo docker compose up --build` levanta base, API y pantalla en `http://localhost:4800`. Pruebas: `make test-api` (usan un PostgreSQL real en contenedor).
- **Medido en local:** arranca en unos 5 s y usa unos 250 MiB con un tope de 512 MB. No medido: el arranque en frío en Render, que además se duerme tras 15 minutos sin tráfico.
- **Límite conocido:** el tope por IP vive en la memoria de una instancia; con varias instancias hay que pasarlo a la base.

## Despliegue sugerido
1. **Neon:** crear un proyecto, copiar la cadena de conexión y separar usuario, clave y host para las variables de arriba.
2. **Render:** nuevo Web Service desde el repositorio, carpeta `api`, entorno Docker; poner las variables. Revisar que `/api/salud` responda.
3. **Vercel:** importar el repositorio (en Settings > General pon **Root Directory** = `web`; el `web/vercel.json` ya trae los comandos de construcción). En Settings > Environment Variables poner `VITE_API_URL` con la dirección de Render (sin `/` al final) y volver a desplegar; en Render poner `SINCRUCE_CORS_ORIGIN` con la dirección de Vercel.
4. Leer las respuestas en el panel local: `cd web && npm run admin` (ver `07-panel-y-metricas.md`).

## Piloto
- Empieza con 3 a 5 estudiantes de Software (único programa comprobado contra su PDF).
- Tarea de validación: «arma el horario que realmente tuviste» y compara.
- Antes de ampliar: confirmar que se pueden mezclar clases de grupos distintos y que en Campus se inscribe el código de clase.
- Los datos son de 2026-2 (terminado): sirve para ensayar, no para matricular.

## Despliegue (Vercel, sitio estático)
El sitio es la carpeta `web/` y no necesita compilar. `vercel.json` ya apunta a ella. La página lleva `noindex` para que no salga en buscadores durante el piloto.

1. `npx vercel login` (lo haces tú: abre el navegador).
2. Desde esta carpeta: `npx vercel` (vista previa) y, si todo se ve bien, `npx vercel --prod`.
3. Al terminar, pon el enlace de producción en tu mensaje a los estudiantes.

Antes de publicar, decide el destino de las opiniones (ver arriba) y revisa que `CORREO` en `web/src/Opinion.tsx` sea el que quieres.
