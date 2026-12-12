-- sincruce: horarios publicados (grilla «# CLASE»). SQLite. Tiempos en minutos desde 00:00; día 0=lunes..5=sábado.
PRAGMA foreign_keys = ON;
CREATE TABLE periodo (id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE);            -- '2026-2' (el PDF dice 2663)
CREATE TABLE plan    (id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, programa TEXT NOT NULL); -- 'TDSOF_2022'
CREATE TABLE grupo   (id INTEGER PRIMARY KEY,
  periodo_id INTEGER NOT NULL REFERENCES periodo, plan_id INTEGER NOT NULL REFERENCES plan,
  semestre INTEGER, curso TEXT NOT NULL DEFAULT '', jornada TEXT NOT NULL DEFAULT '',
  UNIQUE (periodo_id, plan_id, semestre, curso, jornada));
CREATE TABLE materia (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL UNIQUE, etiqueta TEXT NOT NULL); -- nombre = clave sin tildes; etiqueta = como se muestra
CREATE TABLE salon   (id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, sede TEXT NOT NULL); -- sede = prefijo
CREATE TABLE clase   (id INTEGER PRIMARY KEY, periodo_id INTEGER NOT NULL REFERENCES periodo, codigo TEXT NOT NULL, -- «# CLASE 2506»: la sección que se matricula
  materia_id INTEGER NOT NULL REFERENCES materia, UNIQUE (periodo_id, codigo));
CREATE TABLE grupo_clase (grupo_id INTEGER NOT NULL REFERENCES grupo, clase_id INTEGER NOT NULL REFERENCES clase,  -- una clase se comparte entre grupos y planes
  PRIMARY KEY (grupo_id, clase_id));
CREATE TABLE bloque  (id INTEGER PRIMARY KEY, clase_id INTEGER NOT NULL REFERENCES clase,
  dia INTEGER NOT NULL CHECK (dia BETWEEN 0 AND 5), ini INTEGER NOT NULL, fin INTEGER NOT NULL CHECK (fin > ini),
  salon_id INTEGER REFERENCES salon,
  UNIQUE (clase_id, dia, ini));
CREATE INDEX bloque_clase ON bloque(clase_id);
CREATE INDEX clase_materia ON clase(materia_id);
