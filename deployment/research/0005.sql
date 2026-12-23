-- 0005: consumo diario de ISA por persona (tokens). No guarda preguntas ni direcciones IP:
-- "who" es "u:<id de Google>", "ip:<hash del día + IP>" o "*shared" (total de visitantes y cuentas gratis).
-- El worker también crea la tabla si falta; esta migración la deja documentada.
CREATE TABLE IF NOT EXISTS isa_usage (
  day TEXT NOT NULL,
  who TEXT NOT NULL,
  tokens INTEGER NOT NULL,
  PRIMARY KEY (day, who)
);
