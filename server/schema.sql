-- ================================================================
-- Gemini Chatbot Schema
-- Run this ONCE in Supabase SQL Editor (Database → SQL Editor)
-- ================================================================

-- 1. Enable pgvector extension (external vector DB support)
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Users table — populated on first Google login
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id     TEXT UNIQUE NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  name          TEXT,
  picture       TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Chats table — each row is one conversation session
CREATE TABLE IF NOT EXISTS chats (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL DEFAULT 'New Chat',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Messages table — every message in every chat
CREATE TABLE IF NOT EXISTS messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id       UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role          TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content       TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Memories table — per-user semantic vector memories (pgvector)
--    We use 768 dimensions (outputDimensionality=768 in Gemini API).
--    This stays under pgvector's 2000-dim limit for indexed search.
CREATE TABLE IF NOT EXISTS memories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text          TEXT NOT NULL,
  embedding     vector(768),
  source        TEXT NOT NULL CHECK (source IN ('user', 'assistant', 'manual')),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_chats_user_id    ON chats(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);

-- 7. HNSW index for fast vector similarity search on memories
--    HNSW works better than ivfflat for smaller datasets and supports up to 2000 dims.
CREATE INDEX IF NOT EXISTS idx_memories_embedding
  ON memories USING hnsw (embedding vector_cosine_ops);

-- ================================================================
-- Sessions table (for express-session / connect-pg-simple)
-- ================================================================
CREATE TABLE IF NOT EXISTS "session" (
  "sid"    VARCHAR NOT NULL COLLATE "default",
  "sess"   JSON NOT NULL,
  "expire" TIMESTAMP(6) NOT NULL,
  CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE
) WITH (OIDS=FALSE);

CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");

-- ================================================================
-- RPC Function: search_memories (called via supabase.rpc())
-- Performs cosine distance vector search on the memories table
-- p_threshold is a DISTANCE threshold (not similarity), so lower = more similar
-- ================================================================
CREATE OR REPLACE FUNCTION search_memories(
  p_user_id  UUID,
  p_embedding vector(768),
  p_threshold FLOAT,
  p_limit     INT
)
RETURNS TABLE(id UUID, text TEXT, source TEXT, created_at TIMESTAMPTZ, distance FLOAT)
LANGUAGE sql STABLE
AS $$
  SELECT
    id,
    text,
    source,
    created_at,
    (embedding <=> p_embedding) AS distance
  FROM memories
  WHERE user_id = p_user_id
    AND (embedding <=> p_embedding) <= p_threshold
  ORDER BY embedding <=> p_embedding
  LIMIT p_limit;
$$;

