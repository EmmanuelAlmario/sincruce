# 6. Piloto, comentarios y despliegue

## Comentarios
El botón «Enviar comentarios» de la pantalla abre:
- el enlace de un formulario, si se pone en `FORM_URL` (`web/app.js`, línea 3); o
- si está vacío, un correo ya redactado a `CORREO` (mismo archivo) con las preguntas y el contexto de la pantalla (programa, semestre, opción, cuántas combinaciones). Nada se guarda en el sitio.

### Preguntas para un Google Form (cópialas tal cual)
1. ¿Qué programa y semestre cursas?
2. ¿Qué querías lograr al abrir sincruce?
3. ¿Lo lograste? (sí / más o menos / no)
4. ¿Qué no entendiste o te confundió?
5. ¿Qué te faltó? (filtros, materias, tu programa, guardar el horario, exportar)
6. Reconstruye un horario que hayas tenido de verdad en 2026-2: ¿el sistema lo reproduce? ¿En qué difiere?
7. ¿Lo usarías al matricularte? ¿Por qué sí o no?
8. Del 1 al 5, ¿qué tan fácil fue de usar? (opcional: tu nombre o correo si aceptas que te escriba)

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

Antes de publicar, revisa que `CORREO` sea el que quieres que reciba los comentarios.
