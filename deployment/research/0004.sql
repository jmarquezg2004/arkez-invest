-- 0004: amplía los tipos de solicitud de consultoría.
-- 0003 solo aceptaba consultoria, estructuracion y a-medida; el formulario ya ofrecía "aliado"
-- y ahora ofrece "personas" y "empresas". SQLite no permite cambiar un CHECK: se reconstruye la tabla.
CREATE TABLE consult_requests_new (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  ip_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  project_type TEXT NOT NULL CHECK (project_type IN ('personas', 'empresas', 'consultoria', 'estructuracion', 'a-medida', 'aliado')),
  budget TEXT NOT NULL CHECK (budget IN ('<1000', '1000-5000', '5000+')),
  description TEXT NOT NULL,
  notified_at INTEGER,
  notify_email_id TEXT
);
INSERT INTO consult_requests_new SELECT id, created_at, ip_hash, name, email, company, project_type, budget, description, notified_at, notify_email_id FROM consult_requests;
DROP TABLE consult_requests;
ALTER TABLE consult_requests_new RENAME TO consult_requests;
CREATE INDEX consult_requests_created ON consult_requests(created_at);
