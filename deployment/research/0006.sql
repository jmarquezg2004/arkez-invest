-- Planes mensuales Básico y Plus (Stripe Sandbox).
-- D1/SQLite no cambia un CHECK existente: se reconstruyen las dos tablas con los planes nuevos.
-- research_payments guarda una fila por cobro: la sesión de Checkout (pago único) o la factura mensual (in_…).
PRAGMA defer_foreign_keys = true;

-- research_deliveries apunta a research_payments: al borrar la tabla, SQLite cuenta cada entrega como
-- violación diferida y el cambio de nombre no la descuenta. Se apartan las entregas y se devuelven al final.
CREATE TABLE research_deliveries_keep AS SELECT * FROM research_deliveries;
DELETE FROM research_deliveries;

CREATE TABLE research_payments_new (
  checkout_session TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('guia', 'taller', 'basico', 'plus')),
  created_at INTEGER NOT NULL
);
INSERT INTO research_payments_new SELECT checkout_session, account, plan, created_at FROM research_payments;
DROP TABLE research_payments;
ALTER TABLE research_payments_new RENAME TO research_payments;
CREATE INDEX research_payments_account ON research_payments(account);
INSERT INTO research_deliveries SELECT * FROM research_deliveries_keep;
DROP TABLE research_deliveries_keep;

CREATE TABLE research_checkout_refs_new (
  reference TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('guia', 'taller', 'basico', 'plus')),
  expires INTEGER NOT NULL,
  email TEXT,
  checkout_session TEXT,
  customer TEXT
);
INSERT INTO research_checkout_refs_new (reference, account, plan, expires, email, checkout_session)
  SELECT reference, account, plan, expires, email, checkout_session FROM research_checkout_refs;
DROP TABLE research_checkout_refs;
ALTER TABLE research_checkout_refs_new RENAME TO research_checkout_refs;
CREATE INDEX research_checkout_refs_account ON research_checkout_refs(account);
