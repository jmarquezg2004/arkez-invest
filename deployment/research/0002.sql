ALTER TABLE research_checkout_refs ADD COLUMN email TEXT;
ALTER TABLE research_checkout_refs ADD COLUMN checkout_session TEXT;

CREATE TABLE research_deliveries (
  checkout_session TEXT PRIMARY KEY REFERENCES research_payments(checkout_session),
  invoice_url TEXT NOT NULL,
  first_attempt INTEGER NOT NULL,
  sent_at INTEGER,
  email_id TEXT
);
