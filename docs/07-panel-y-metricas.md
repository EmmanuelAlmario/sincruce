# Panel de administración y métricas

Dos cosas separadas, cada una con la herramienta que le toca:

| Qué | Dónde | Para qué |
|---|---|---|
| Personas en la página ahora; leer, exportar y borrar opiniones | Panel local: `npm run admin` en `web/` → `http://localhost:4801/admin.html` | Es dato personal: el panel no se publica, corre en tu máquina y entra con login |
| Visitas y métricas de uso | Grafana Cloud sobre la base de Neon | Gráficos y filtros por fecha sin programarlos |

## Cómo se cuentan las visitas
- La pantalla envía a `POST /api/eventos` un tipo de la lista (`visita`, `horarios`, `recorrido_fin`, `recorrido_salto`, `copiar`) y, en `horarios`, el programa, el semestre y cuántas combinaciones salieron. Nada de texto libre.
- **Sin cookies y sin guardar la IP.** «Visitante» es un hash de día + IP + navegador con un secreto del servidor, cortado a 16 caracteres. Cuenta visitantes distintos dentro de un día; al día siguiente la misma persona da otro valor, así que no se puede seguir en el tiempo. Por eso «visitantes» se suma por día: no es la cantidad de personas distintas de todo el periodo.
- Se respeta «No rastrear» y «Global Privacy Control»: el navegador con alguna activada no envía nada.
- Los eventos se borran solos a los 180 días. Las opiniones no.
- **En vivo:** mientras la pestaña se ve, la app manda `POST /api/latido` cada minuto con el programa y el semestre que está mirando. La API guarda solo el último latido de cada visitante (el mismo hash anónimo), **en memoria y no en la base**; quien no late en 2,5 minutos deja de contar. El panel lo lee de `GET /api/admin/presencia` cada 15 s. Si la API se reinicia, el contador vuelve a 0 hasta el siguiente latido.

## Abrir el panel en tu máquina
1. Una sola vez: crea `web/.env.admin.local` (no se sube) con `VITE_API_URL=https://<tu-api>.onrender.com`. Sin ese archivo, el panel usa la API local (`http://localhost:8080`).
2. `cd web && npm run admin`: se abre `http://localhost:4801/admin.html`. Entra con la clave y el código de 6 dígitos.
3. En Render, `SINCRUCE_ADMIN_ORIGIN` debe ser `http://localhost:4801` (es el valor por defecto si no la defines).

## Seguridad del panel
- **Clave de al menos 12 caracteres** (`SINCRUCE_ADMIN_PASSWORD`). Si es más corta, el panel queda apagado.
- **Verificación en dos pasos opcional** (`SINCRUCE_ADMIN_TOTP_SECRET`): códigos de 6 dígitos de una app (Google Authenticator, Authy, 1Password...). Un código ya usado no vuelve a valer.
- **Sesión firmada de 60 minutos** (HMAC-SHA256) en la cabecera `Authorization`, sin cookies, así que no hay CSRF. El navegador la guarda en `sessionStorage` y se borra al cerrar la pestaña. Con `SINCRUCE_SESSION_SECRET` las sesiones sobreviven a un reinicio del servidor.
- **Bloqueo:** 5 intentos fallidos seguidos de una misma IP bloquean 15 minutos; cada fallo tarda 0,4 s y la respuesta no dice si falló la clave o el código. Además, 30 intentos por hora por IP.
- **CORS:** la encuesta, los eventos y el latido solo aceptan el sitio (`SINCRUCE_CORS_ORIGIN`); `/api/admin` solo acepta el panel local (`SINCRUCE_ADMIN_ORIGIN`, por defecto `http://localhost:4801`). El panel no está en el build publicado (`vite build` solo incluye `index.html`). Las rutas `/api/admin/*` sí siguen en internet, protegidas por clave, 2FA y bloqueo; cabeceras `nosniff`, `X-Frame-Options: DENY`, HSTS, CSP restrictiva y `Cache-Control: no-store` en el panel.
- El sitio (Vercel) lleva su propia CSP: solo carga código y fuentes propios y solo habla con `*.onrender.com`. El panel no está publicado.
- El texto de las opiniones se muestra como texto (React lo escapa) y el CSV neutraliza fórmulas de hoja de cálculo.
- Cada entrada, intento fallido y borrado queda en el log del servidor (sin claves).
- **Límite conocido:** bloqueos, tope por IP y código 2FA ya usado viven en la memoria de una sola instancia. Con varias instancias hay que pasarlos a la base.

### Activar la verificación en dos pasos
1. Genera un secreto: `python3 -c "import base64,os;print(base64.b32encode(os.urandom(20)).decode())"`
2. Ponlo en Render como `SINCRUCE_ADMIN_TOTP_SECRET`.
3. En tu app de autenticación elige «ingresar una clave de configuración» y pega ese mismo secreto (cuenta `sincruce`, basada en tiempo).
4. Desde ahí, el login pide clave y código.

## Variables nuevas en Render
| Variable | Para qué |
|---|---|
| `SINCRUCE_ADMIN_PASSWORD` | Clave del panel, mínimo 12 caracteres |
| `SINCRUCE_ADMIN_TOTP_SECRET` | Opcional: secreto de la verificación en dos pasos |
| `SINCRUCE_SESSION_SECRET` | Opcional: una cadena larga al azar para que las sesiones sobrevivan reinicios |
| `SINCRUCE_HASH_SECRET` | Opcional: una cadena larga al azar para el conteo de visitantes |

El usuario ya no existe: se entra solo con la clave (y el código, si lo activaste).

## Grafana
1. **Rol de solo lectura en Neon.** En el editor SQL de Neon (con tu rol de siempre), cambia la clave por una larga que inventes:
   ```sql
   CREATE ROLE grafana_ro LOGIN PASSWORD 'PON_AQUI_UNA_CLAVE_LARGA';
   GRANT USAGE ON SCHEMA public TO grafana_ro;
   GRANT SELECT ON evento, opinion TO grafana_ro;
   ```
   Así Grafana ve visitas y opiniones, pero no la tabla de contactos y no puede escribir nada.
2. En grafana.com crea una cuenta (hay plan gratuito) y activa la verificación en dos pasos de esa cuenta.
3. **Connections → Add new connection → PostgreSQL.** Host: el de Neon con `:5432`; base: `neondb`; usuario: `grafana_ro`; TLS/SSL mode: `require`. Guarda y prueba.
4. **Dashboards → New → Import** y sube `grafana/sincruce-piloto.json`; cuando pida la fuente de datos, elige la que acabas de crear.
5. Opcional: pon la dirección del tablero como `VITE_GRAFANA_URL` en `web/.env.admin.local` y el panel local mostrará un botón «Visitas y métricas».

El tablero trae: visitas, horarios generados, opiniones y % que terminó el recorrido; visitas y visitantes por día; programas más usados; opiniones por día; y una tabla por programa y semestre. **No lo probé en un Grafana real**: si alguna consulta falla, se edita desde el propio panel.
