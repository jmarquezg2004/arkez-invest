CREATE TABLE research_claims (
  account TEXT NOT NULL,
  ticker TEXT NOT NULL,
  reservation TEXT NOT NULL,
  expires INTEGER,
  PRIMARY KEY (account, ticker)
);
CREATE TABLE research_payments (
  checkout_session TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('guia', 'taller')),
  created_at INTEGER NOT NULL
);
CREATE INDEX research_payments_account ON research_payments(account);
CREATE TABLE research_checkout_refs (
  reference TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('guia', 'taller')),
  expires INTEGER NOT NULL
);
CREATE TABLE research_stories (
  version TEXT NOT NULL,
  ticker TEXT NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (version, ticker)
);
