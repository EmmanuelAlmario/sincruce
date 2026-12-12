# 6. Piloto, comentarios y despliegue

## Recorrido y opiniones
- **Recorrido** (`web/tour.js`): 8 pasos que resaltan una parte de la pantalla y explican para qué sirve. Se abre solo la primera visita (queda guardado en el navegador) y se reabre con «¿Cómo se usa?».
- **Opinión** (`web/opinion.js`): sección «Tu opinión» debajo del horario, con 5 preguntas abiertas y un contacto opcional. Cada envío lleva el programa, el semestre, la opción y cuántas combinaciones veía.
- **Dónde llegan las respuestas.** Una página estática no guarda nada sola, así que hay que elegir un destino:
  - `ENDPOINT` vacío (hoy): se abre el correo del estudiante con la opinión ya redactada para `CORREO`. Funciona sin cuentas, pero depende de que el estudiante le dé enviar.
  - `ENDPOINT` con la dirección de un servicio que reciba un POST con JSON (por ejemplo un formulario de Formspree, que se crea con una cuenta gratis y entrega las respuestas a un correo). Sirve para que llegue sin pasos extra. Ese servicio guarda las respuestas en sus servidores: está dicho en la sección, y no hay que pedir datos sensibles.
- Mostrar las opiniones de otros estudiantes en la página necesitaría una base de datos y moderación; queda fuera del piloto.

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

Antes de publicar, decide el destino de las opiniones (ver arriba) y revisa que `CORREO` en `web/opinion.js` sea el que quieres.
