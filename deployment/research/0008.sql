-- 0008: Mi política de inversión. Una fila por versión guardada; data es JSON validado por el worker (sin montos).
-- El worker también la crea si esta migración aún no se aplicó.
CREATE TABLE IF NOT EXISTS research_policies (
  id TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  data TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS research_policies_account ON research_policies(account, created_at);
