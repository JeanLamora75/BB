REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA bb_game;
REVOKE ALL ON SCHEMA bb_game FROM PUBLIC;

CREATE TABLE bb_game.accounts (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(email) AND length(email) <= 254),
  password_hash text NOT NULL,
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE bb_game.managers (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL UNIQUE REFERENCES bb_game.accounts(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) > 0)
);
CREATE TABLE bb_game.clubs (
  id uuid PRIMARY KEY,
  manager_id uuid NOT NULL UNIQUE REFERENCES bb_game.managers(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  initialized_at timestamptz
);
CREATE TABLE bb_game.sessions (
  token_hash text PRIMARY KEY CHECK (length(token_hash) = 64),
  account_id uuid NOT NULL REFERENCES bb_game.accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at AND expires_at <= created_at + interval '168 hours')
);
CREATE INDEX sessions_account_idx ON bb_game.sessions(account_id);
CREATE INDEX sessions_expiration_idx ON bb_game.sessions(expires_at);
CREATE TABLE bb_game.password_reset_tokens (
  token_hash text PRIMARY KEY CHECK (length(token_hash) = 64),
  account_id uuid NOT NULL REFERENCES bb_game.accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at AND expires_at <= created_at + interval '30 minutes')
);
CREATE INDEX reset_account_idx ON bb_game.password_reset_tokens(account_id);
CREATE INDEX reset_expiration_idx ON bb_game.password_reset_tokens(expires_at);
