# 2. Requisitos

## Quién y para qué
Estudiante del Tecnológico, casi siempre en celular, en época de matrícula. Quiere saber qué clases inscribir para no tener cruces y con un horario cómodo. Hoy lo hace a mano contra PDF.

## Funcionales (MVP)
- RF1. Elegir programa (plan) y semestre.
- RF2. Ver las materias de ese semestre y marcar las que cursa.
- RF3. Ver cuántas combinaciones de clases existen sin cruce.
- RF4. Ver las mejores 5 como semana gráfica y como lista de clases a inscribir (código de clase, hora, salón).
- RF5. Preferencias: menos huecos, menos días, o equilibrado; días en que no puede ir; hora mínima de inicio.
- RF6. Explicar cuando no hay resultado (sin opciones tras filtrar, o todo se cruza).

## No funcionales
- RNF1. Correcto: nunca mostrar un horario con cruce (comprobado contra fuerza bruta).
- RNF2. Rápido: 520.000 combinaciones en menos de 1 s (medido: 0,85 s).
- RNF3. Funciona en 390 px de ancho y en escritorio; teclado y lector de pantalla; contraste ≥ 4,5:1.
- RNF4. Honesto: aviso de «no oficial, periodo ya terminado», y de resultados parciales cuando se corta la búsqueda.
- RNF5. Privado: el cálculo es local; no se envían datos.
- RNF6. Sin docentes en los datos publicados.

## Fuera del MVP (decisiones)
Docentes, créditos, mallas, prerrequisitos, programas con RTF/DOCX/XLSX, cuenta de usuario, guardar horarios, exportar a calendario, cupos en tiempo real (el PDF no los trae).

## Riesgos
- El PDF cambia de formato cada semestre → el parser debe fallar con ruido, no en silencio (informa archivos con 0 bloques).
- Nombres de materia distintos entre programas → agrupar por nombre normalizado puede unir o separar mal.
- Datos de un periodo ya terminado: sirven para preparar, no para matricular.
