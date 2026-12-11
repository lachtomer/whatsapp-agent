-- Run this once in your Supabase SQL Editor
-- Creates the conversation history table with webhook deduplication.

CREATE TABLE IF NOT EXISTS public.messages (
  id BIGSERIAL PRIMARY KEY,
  chat_id TEXT NOT NULL,
  wa_message_id TEXT UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('user', 'model')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_chat_created
  ON public.messages (chat_id, created_at DESC, id DESC);

-- Enable Row Level Security (the backend connects with SUPABASE_SERVICE_ROLE_KEY,
-- which bypasses RLS while keeping public anon access completely locked down).
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
