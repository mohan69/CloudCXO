CREATE TABLE customer_accounts (
  owner TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  consent INTEGER NOT NULL CHECK (consent IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE requirements (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL REFERENCES customer_accounts(owner),
  title TEXT NOT NULL,
  role TEXT NOT NULL,
  sector TEXT NOT NULL,
  skills TEXT NOT NULL,
  experience INTEGER NOT NULL,
  mode TEXT NOT NULL,
  city TEXT NOT NULL,
  engagement TEXT NOT NULL,
  start TEXT NOT NULL,
  summary TEXT NOT NULL,
  budget TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','declined','closed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX requirements_board ON requirements(status, created_at DESC, id DESC);
--> statement-breakpoint
CREATE INDEX requirements_owner ON requirements(owner, created_at DESC);
--> statement-breakpoint
CREATE TABLE candidates (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  role TEXT NOT NULL,
  skills TEXT NOT NULL,
  experience INTEGER NOT NULL,
  mode TEXT NOT NULL,
  city TEXT NOT NULL,
  start TEXT NOT NULL,
  summary TEXT NOT NULL,
  rate TEXT NOT NULL DEFAULT '',
  portfolio TEXT NOT NULL DEFAULT '',
  consent INTEGER NOT NULL CHECK (consent IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined','withdrawn')),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX candidates_role ON candidates(status, role, id);
--> statement-breakpoint
CREATE TABLE introductions (
  requirement_id TEXT NOT NULL REFERENCES requirements(id),
  candidate_id TEXT NOT NULL REFERENCES candidates(id),
  requested_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by TEXT,
  reviewed_at TEXT,
  PRIMARY KEY(requirement_id, candidate_id)
);
--> statement-breakpoint
CREATE INDEX introductions_pending ON introductions(status, created_at);
