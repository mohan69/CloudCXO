CREATE TABLE email_accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  recovery_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE email_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES email_accounts(id),
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX email_sessions_account ON email_sessions(account_id);
--> statement-breakpoint
CREATE INDEX email_sessions_expiry ON email_sessions(expires_at);
--> statement-breakpoint
CREATE TABLE auth_attempts (
  key TEXT NOT NULL,
  bucket INTEGER NOT NULL,
  attempts INTEGER NOT NULL,
  PRIMARY KEY (key, bucket)
);
--> statement-breakpoint
CREATE INDEX auth_attempts_bucket ON auth_attempts(bucket);
