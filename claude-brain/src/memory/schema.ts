/**
 * Database Schema for Memory System
 * Phase 3: Memory and Embedding System
 *
 * Uses SQLite with vectors stored as BLOBs (float32 arrays)
 */

export const MEMORY_SCHEMA = `
-- Main memories table
-- Stores content with vector embeddings for semantic search
CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,
  project TEXT NOT NULL,
  content TEXT NOT NULL,
  embedding BLOB NOT NULL,  -- Vector stored as BLOB (float32 array)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  metadata TEXT  -- JSON metadata
);

-- Indexes for efficient filtering
CREATE INDEX IF NOT EXISTS idx_memories_project
  ON memories(project);
CREATE INDEX IF NOT EXISTS idx_memories_created
  ON memories(created_at);

-- Decisions table (specific type of memory)
-- Links to memories for full embedding support
CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  memory_id TEXT NOT NULL,
  context TEXT NOT NULL,
  decision TEXT NOT NULL,
  reasoning TEXT NOT NULL,
  alternatives TEXT,
  outcome TEXT,
  tags TEXT,  -- JSON array of tags
  FOREIGN KEY (memory_id) REFERENCES memories(id) ON DELETE CASCADE
);

-- Index for decision lookups
CREATE INDEX IF NOT EXISTS idx_decisions_memory
  ON decisions(memory_id);
`

/**
 * Schema version for migrations
 */
export const SCHEMA_VERSION = 1

/**
 * Check if schema needs migration
 */
export const MIGRATION_CHECK = `
SELECT name FROM sqlite_master WHERE type='table' AND name='memories';
`
