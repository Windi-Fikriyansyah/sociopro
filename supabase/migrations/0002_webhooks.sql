-- add webhook tracking columns to api_keys

alter table public.api_keys
  add column if not exists webhook_id text,
  add column if not exists webhook_secret_encrypted text;
