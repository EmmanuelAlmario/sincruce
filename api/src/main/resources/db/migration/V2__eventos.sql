-- Métricas de uso sin cookies y sin guardar la IP: «visitante» es un hash que cambia cada día (ver EventoService).
CREATE TABLE evento (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  creado        TIMESTAMPTZ NOT NULL DEFAULT now(),
  tipo          VARCHAR(20) NOT NULL CHECK (tipo IN ('visita','horarios','recorrido_fin','recorrido_salto','copiar')),
  visitante     CHAR(16) NOT NULL,
  programa      VARCHAR(40),
  semestre      VARCHAR(4),
  combinaciones INTEGER CHECK (combinaciones >= 0)
);
CREATE INDEX evento_creado ON evento (creado DESC);
CREATE INDEX evento_tipo_creado ON evento (tipo, creado DESC);
