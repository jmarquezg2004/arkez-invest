-- 0003: guía gratuita (leads con consentimiento) y solicitudes de consultoría.
CREATE TABLE research_leads (
  account TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  marketing_consent INTEGER NOT NULL DEFAULT 0 CHECK (marketing_consent IN (0, 1)),
  consent_at INTEGER,
  created_at INTEGER NOT NULL,
  guide_first_attempt INTEGER,
  guide_sent_at INTEGER,
  guide_email_id TEXT
);
CREATE INDEX research_leads_email ON research_leads(email);

CREATE TABLE consult_requests (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  ip_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  project_type TEXT NOT NULL CHECK (project_type IN ('consultoria', 'estructuracion', 'a-medida')),
  budget TEXT NOT NULL CHECK (budget IN ('<1000', '1000-5000', '5000+')),
  description TEXT NOT NULL,
  notified_at INTEGER,
  notify_email_id TEXT
);
CREATE INDEX consult_requests_created ON consult_requests(created_at);

CREATE TABLE consult_requests_rate (
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX consult_requests_rate_ip ON consult_requests_rate(ip_hash, created_at);
