-- ================================================================
-- Migration 001: Add embeddings to messages for RAG context retrieval
-- Run this in Supabase SQL Editor
-- ================================================================

-- 1. Add embedding column to messages table
ALTER TABLE messages ADD COLUMN IF NOT EXISTS embedding vector(768);

-- 2. HNSW index for fast similarity search on message embeddings
CREATE INDEX IF NOT EXISTS idx_messages_embedding
  ON messages USING hnsw (embedding vector_cosine_ops);

-- 3. RPC function: search semantically similar messages WITHIN a specific chat
--    Used to retrieve only the relevant past messages instead of the full history
CREATE OR REPLACE FUNCTION search_chat_messages(
  p_chat_id     UUID,
  p_embedding   vector(768),
  p_limit       INT,
  p_exclude_ids UUID[]        -- IDs of recent messages to exclude (they're already included)
)
RETURNS TABLE(id UUID, role TEXT, content TEXT, created_at TIMESTAMPTZ, distance FLOAT)
LANGUAGE sql STABLE
AS $$
  SELECT
    m.id,
    m.role,
    m.content,
    m.created_at,
    (m.embedding <=> p_embedding) AS distance
  FROM messages m
  WHERE m.chat_id = p_chat_id
    AND m.embedding IS NOT NULL
    AND (
      p_exclude_ids IS NULL
      OR array_length(p_exclude_ids, 1) IS NULL
      OR m.id != ALL(p_exclude_ids)
    )
  ORDER BY m.embedding <=> p_embedding
  LIMIT p_limit;
$$;
