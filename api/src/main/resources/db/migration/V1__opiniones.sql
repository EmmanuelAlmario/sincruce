-- Opiniones del piloto. El contacto (dato personal) va en su propia tabla para poder borrarlo sin tocar la opinión.
CREATE TABLE opinion (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  creado        TIMESTAMPTZ NOT NULL DEFAULT now(),
  logro         VARCHAR(1000) NOT NULL DEFAULT '',
  confuso       VARCHAR(1000) NOT NULL DEFAULT '',
  falto         VARCHAR(1000) NOT NULL DEFAULT '',
  usarias       VARCHAR(1000) NOT NULL DEFAULT '',
  coincide      VARCHAR(1000) NOT NULL DEFAULT '',
  programa      VARCHAR(40),
  semestre      VARCHAR(4),
  opcion        INTEGER CHECK (opcion >= 0),
  combinaciones INTEGER CHECK (combinaciones >= 0),
  CHECK (logro <> '' OR confuso <> '' OR falto <> '' OR usarias <> '' OR coincide <> '')
);
CREATE INDEX opinion_creado ON opinion (creado DESC);
CREATE TABLE opinion_contacto (
  opinion_id BIGINT PRIMARY KEY REFERENCES opinion (id) ON DELETE CASCADE,
  valor      VARCHAR(120) NOT NULL
);
