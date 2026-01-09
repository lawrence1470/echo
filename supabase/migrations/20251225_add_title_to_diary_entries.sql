-- Migration: Add title column to diary_entries
-- Description: Stores AI-generated titles for diary entries

ALTER TABLE diary_entries
ADD COLUMN IF NOT EXISTS title TEXT;

-- Index for faster title searches (optional but recommended)
CREATE INDEX IF NOT EXISTS idx_diary_entries_title ON diary_entries(title);

COMMENT ON COLUMN diary_entries.title IS 'AI-generated title summarizing the diary entry';
