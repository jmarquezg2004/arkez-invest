-- 0007: libro de créditos. Cada movimiento es una fila: gasto (delta negativo), devolución o ajuste (positivo).
-- free_part = parte del gasto que salió de los 20 créditos gratis del mes (month = 'AAAA-MM'); el resto sale de lo pagado.
-- Los abonos de Básico (+200) y Plus (+600) se leen de research_payments: no se copian aquí.
CREATE TABLE IF NOT EXISTS research_credit_ledger (
  id TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  at INTEGER NOT NULL,
  month TEXT NOT NULL,
  delta INTEGER NOT NULL,
  free_part INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL CHECK (kind IN ('spend', 'refund', 'adjust', 'legacy')),
  item TEXT NOT NULL,
  ref TEXT
);
CREATE INDEX IF NOT EXISTS research_credit_ledger_account ON research_credit_ledger(account, month);
-- Pedidos que requieren trabajo humano: los créditos quedan descontados al pedir y se devuelven si no se entrega.
CREATE TABLE IF NOT EXISTS research_credit_orders (
  id TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  email TEXT NOT NULL,
  item TEXT NOT NULL,
  credits INTEGER NOT NULL,
  details TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'delivered', 'refunded')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS research_credit_orders_account ON research_credit_orders(account);
-- Las Visual Stories ya consultadas con el sistema anterior quedan en el historial sin descontar.
INSERT OR IGNORE INTO research_credit_ledger (id, account, at, month, delta, free_part, kind, item, ref)
  SELECT 'legacy:' || account || ':' || ticker, account, 0, 'legacy', 0, 0, 'legacy', 'story', ticker
  FROM research_claims WHERE expires IS NULL;
