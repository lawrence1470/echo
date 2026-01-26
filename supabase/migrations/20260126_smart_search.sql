-- Smart Search Migration: Enable pgvector and hybrid search
-- This migration adds semantic search capabilities to diary entries

-- Enable pgvector extension for vector similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- Add full-text search column (generated from title + transcription)
-- Weight A for title (more important), Weight B for body text
ALTER TABLE diary_entries
ADD COLUMN IF NOT EXISTS fts tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(transcription, '')), 'B')
) STORED;

-- Add embedding column for semantic search (512 dimensions for efficiency)
ALTER TABLE diary_entries
ADD COLUMN IF NOT EXISTS embedding vector(512);

-- Create GIN index for full-text search
CREATE INDEX IF NOT EXISTS idx_diary_entries_fts
ON diary_entries USING gin(fts);

-- Create HNSW index for vector search (optimized for cosine similarity)
-- m=16: connections per layer, ef_construction=64: build-time accuracy
CREATE INDEX IF NOT EXISTS idx_diary_entries_embedding
ON diary_entries
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Hybrid search function with Reciprocal Ranked Fusion (RRF)
-- Combines full-text and semantic search for best results
CREATE OR REPLACE FUNCTION hybrid_search_entries(
  query_text text,
  query_embedding vector(512),
  user_id_input uuid,
  match_count int DEFAULT 10,
  full_text_weight float DEFAULT 1.0,
  semantic_weight float DEFAULT 1.5,
  rrf_k int DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  title text,
  transcription text,
  sentiment_label text,
  sentiment_emotions jsonb,
  created_at timestamptz,
  combined_score float
)
LANGUAGE sql STABLE
AS $$
  WITH full_text AS (
    SELECT
      de.id,
      ROW_NUMBER() OVER (
        ORDER BY ts_rank_cd(de.fts, websearch_to_tsquery('english', query_text)) DESC
      ) as rank_ix
    FROM diary_entries de
    WHERE de.user_id = user_id_input
      AND de.fts @@ websearch_to_tsquery('english', query_text)
    LIMIT match_count * 2
  ),
  semantic AS (
    SELECT
      de.id,
      ROW_NUMBER() OVER (ORDER BY de.embedding <=> query_embedding) as rank_ix
    FROM diary_entries de
    WHERE de.user_id = user_id_input
      AND de.embedding IS NOT NULL
    ORDER BY de.embedding <=> query_embedding
    LIMIT match_count * 2
  )
  SELECT
    d.id,
    d.title,
    d.transcription,
    d.sentiment_label,
    d.sentiment_emotions,
    d.created_at,
    (
      COALESCE(full_text_weight / (rrf_k + ft.rank_ix), 0.0) +
      COALESCE(semantic_weight / (rrf_k + s.rank_ix), 0.0)
    ) as combined_score
  FROM full_text ft
  FULL OUTER JOIN semantic s ON ft.id = s.id
  JOIN diary_entries d ON COALESCE(ft.id, s.id) = d.id
  ORDER BY combined_score DESC
  LIMIT match_count;
$$;

-- Simple semantic-only search for cases with no text match
CREATE OR REPLACE FUNCTION semantic_search_entries(
  query_embedding vector(512),
  user_id_input uuid,
  match_count int DEFAULT 10,
  match_threshold float DEFAULT 0.3
)
RETURNS TABLE (
  id uuid,
  title text,
  transcription text,
  sentiment_label text,
  sentiment_emotions jsonb,
  created_at timestamptz,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    de.id,
    de.title,
    de.transcription,
    de.sentiment_label,
    de.sentiment_emotions,
    de.created_at,
    1 - (de.embedding <=> query_embedding) as similarity
  FROM diary_entries de
  WHERE de.user_id = user_id_input
    AND de.embedding IS NOT NULL
    AND de.embedding <=> query_embedding < 1 - match_threshold
  ORDER BY de.embedding <=> query_embedding ASC
  LIMIT match_count;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION hybrid_search_entries TO authenticated;
GRANT EXECUTE ON FUNCTION semantic_search_entries TO authenticated;
