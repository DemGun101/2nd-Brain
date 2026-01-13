/**
 * Memory System Type Definitions
 * Phase 3: Memory and Embedding System
 */

/**
 * Core memory record stored in the database
 */
export interface Memory {
  id: string
  project: string
  content: string
  embedding: number[]
  createdAt: Date
  updatedAt: Date
  metadata?: Record<string, unknown>
}

/**
 * Decision record - a specialized type of memory
 */
export interface Decision {
  id: string
  memoryId: string
  context: string
  decision: string
  reasoning: string
  alternatives?: string
  outcome?: string
  tags?: string[]
}

/**
 * Search result with similarity score
 */
export interface MemorySearchResult {
  memory: Memory
  similarity: number
  decision?: Decision
}

/**
 * Input for storing a new memory
 */
export interface StoreMemoryInput {
  project: string
  content: string
  metadata?: Record<string, unknown>
}

/**
 * Input for storing a new decision
 */
export interface StoreDecisionInput {
  project: string
  context: string
  decision: string
  reasoning: string
  alternatives?: string
  tags?: string[]
}

/**
 * Options for semantic search
 */
export interface SearchOptions {
  project?: string
  limit?: number
  minSimilarity?: number
  tags?: string[]
}

/**
 * Database row types for SQLite results
 */
export interface MemoryRow {
  id: string
  project: string
  content: string
  embedding: Buffer | Uint8Array // Bun SQLite returns BLOB as Uint8Array
  created_at: string
  updated_at: string
  metadata: string | null
}

export interface DecisionRow {
  id: string
  memory_id: string
  context: string
  decision: string
  reasoning: string
  alternatives: string | null
  outcome: string | null
  tags: string | null
}

/**
 * Database statistics
 */
export interface DatabaseStats {
  memories: number
  decisions: number
  sizeBytes: number
  sizeMB: string
}

/**
 * Embedding cache statistics
 */
export interface EmbeddingCacheStats {
  size: number
  keys: string[]
}

/**
 * Memory system statistics
 */
export interface MemorySystemStats {
  database: DatabaseStats
  embeddings: EmbeddingCacheStats
}
