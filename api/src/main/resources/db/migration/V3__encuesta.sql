-- Preguntas cerradas de la encuesta (todas opcionales) y los filtros que la persona tenía puestos al opinar.
-- Columnas planas y no JSON: así se filtran y cuentan directo en SQL o en la hoja del CSV.
ALTER TABLE opinion
  ADD COLUMN es_suyo    VARCHAR(2)  CHECK (es_suyo    IN ('si','no')),
  ADD COLUMN jornada    VARCHAR(8)  CHECK (jornada    IN ('diurna','nocturna','nose')),
  ADD COLUMN trabaja    VARCHAR(6)  CHECK (trabaja    IN ('no','dia','noche','turnos')),
  ADD COLUMN logro_ok   VARCHAR(9)  CHECK (logro_ok   IN ('si','masomenos','no')),
  ADD COLUMN facil      INTEGER     CHECK (facil BETWEEN 1 AND 5),
  ADD COLUMN usaria_ok  VARCHAR(6)  CHECK (usaria_ok  IN ('si','talvez','no')),
  ADD COLUMN antes      VARCHAR(5)  CHECK (antes      IN ('lt30','30a60','1a2h','gt2h')),
  ADD COLUMN fuente     VARCHAR(9)  CHECK (fuente     IN ('estado','companero','grupo','otro')),
  -- filtros de la app (mismas unidades que Panel.tsx: minutos desde 00:00, días 0=lunes)
  ADD COLUMN prio       VARCHAR(2)  CHECK (prio IN ('eq','hu','di','ta')),
  ADD COLUMN dias_no    VARCHAR(11) CHECK (dias_no ~ '^([0-5](,[0-5])*)?$'),
  ADD COLUMN desde      INTEGER     CHECK (desde BETWEEN 0 AND 1440),
  ADD COLUMN hasta      INTEGER     CHECK (hasta BETWEEN 0 AND 1440),
  ADD COLUMN max_dias   INTEGER     CHECK (max_dias BETWEEN 0 AND 6),
  ADD COLUMN max_hueco  INTEGER     CHECK (max_hueco BETWEEN 0 AND 1440),
  ADD COLUMN sede_no    VARCHAR(60);

-- Ahora basta con una respuesta cerrada: el CHECK de V1 no tiene nombre, se busca y se reemplaza.
DO $$ DECLARE c text; BEGIN
  SELECT conname INTO c FROM pg_constraint
   WHERE conrelid = 'opinion'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%logro%confuso%falto%';
  EXECUTE format('ALTER TABLE opinion DROP CONSTRAINT %I', c);
END $$;
ALTER TABLE opinion ADD CONSTRAINT opinion_alguna_respuesta CHECK (
  logro <> '' OR confuso <> '' OR falto <> '' OR usarias <> '' OR coincide <> ''
  OR es_suyo IS NOT NULL OR jornada IS NOT NULL OR trabaja IS NOT NULL OR logro_ok IS NOT NULL
  OR facil IS NOT NULL OR usaria_ok IS NOT NULL OR antes IS NOT NULL OR fuente IS NOT NULL);
