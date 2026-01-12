# Claude Brain - Phase 3: Memory and Embedding System

## Phase 2 Completion Status ✅

Congratulations! Phase 2 should be complete with all components verified:
- ✅ Vault directory structure designed and documented
- ✅ File reader with caching and frontmatter parsing
- ✅ File writer with atomic writes and backups
- ✅ File watcher with real-time change detection
- ✅ Query engine for searching vault content
- ✅ VaultManager combining all functionality

**Expected Progress After Phase 2:**
- **MVP Progress**: 37.5% complete (3/8 critical phases)
- **Full Project**: 18.75% complete (3/16 total phases)

---

## Your Mission: Phase 3 - Memory and Embedding System

Phase 3 builds the **semantic memory layer** that enables Claude to learn from past decisions and find similar contexts. This is the "learning brain" that makes Claude context-aware by remembering patterns from your development history.

### What You'll Build

The memory system will:
1. Store text as vector embeddings for semantic similarity
2. Generate embeddings locally using transformers.js (no API calls)
3. Provide CRUD operations for memory management
4. Enable semantic search to find similar past decisions
5. Format retrieved memories for Claude Code consumption

### Why This Matters

Without memory, Claude Code forgets everything between sessions. With memory, Claude can:
- Recall similar problems you've solved before
- Learn from past architectural decisions
- Suggest patterns you've used successfully
- Avoid repeating past mistakes
- Provide context-aware recommendations

### Architecture for This Phase

```
┌─────────────────────────────────────────────┐
│  MCP Tools (Phase 1)                        │
│  - remember_decision                        │
│  - recall_similar                           │
└─────────────┬───────────────────────────────┘
              │
┌─────────────▼───────────────────────────────┐
│  Memory System                              │
│  ┌────────────────────────────────────────┐ │
│  │  Embedding Generator                   │ │
│  │  - Xenova/transformers.js              │ │
│  │  - all-MiniLM-L6-v2 model              │ │
│  │  - Local processing (no API)           │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Memory Storage Interface              │ │
│  │  - Store memory with embedding         │ │
│  │  - Retrieve by similarity              │ │
│  │  - Update/Delete operations            │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Semantic Search Engine                │ │
│  │  - Cosine similarity                   │ │
│  │  - Filtering by metadata               │ │
│  │  - Result ranking                      │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Context Builder                       │ │
│  │  - Format for Claude consumption       │ │
│  │  - Token budget management             │ │
│  │  - Progressive loading                 │ │
│  └────────────────────────────────────────┘ │
└──────────┬──────────────────────────────────┘
           │
┌──────────▼──────────────────────────────────┐
│  Vector Database (SQLite + sqlite-vec)     │
│  - Embeddings table                         │
│  - Metadata table                           │
│  - Single file storage                      │
└─────────────────────────────────────────────┘
```

---

## Technology Decisions for Phase 3

### Vector Storage: SQLite with sqlite-vec Extension

**Chosen:** SQLite with `sqlite-vec` extension

**Why:**
- ✅ Single file database (maximum portability)
- ✅ No external dependencies or services
- ✅ Built-in with Bun's SQLite support
- ✅ Efficient vector similarity search
- ✅ Supports metadata alongside vectors
- ✅ ACID transactions for reliability
- ✅ Familiar SQL interface

**Alternative Considered:** ChromaDB
- ❌ Requires Python runtime
- ❌ Separate service to manage
- ❌ Larger deployment footprint
- ✅ Easier API (but we don't need it)

### Embedding Model: all-MiniLM-L6-v2

**Chosen:** `Xenova/all-MiniLM-L6-v2` via transformers.js

**Why:**
- ✅ Runs completely locally in Node.js
- ✅ Fast inference (~50ms per embedding)
- ✅ Good quality for technical text
- ✅ Small model size (~23 MB)
- ✅ 384-dimensional embeddings (good balance)
- ✅ No API keys or external services needed
- ✅ Maintained by HuggingFace team

**Model Stats:**
- Dimensions: 384
- Max sequence length: 256 tokens
- Speed: ~50ms per embedding on modern CPU
- Use case: Semantic similarity search

---

## Task 3.1: Choose and Initialize Vector Storage

### Objective
Set up SQLite database with vector extension for persistent embedding storage.

### Requirements

1. **Install Dependencies**

   ```bash
   bun add @xenova/transformers
   # Bun has built-in SQLite support, no additional package needed
   ```

2. **Create Database Schema**

   Create `src/memory/schema.ts`:
   ```typescript
   export const MEMORY_SCHEMA = `
   -- Main memories table
   CREATE TABLE IF NOT EXISTS memories (
     id TEXT PRIMARY KEY,
     project TEXT NOT NULL,
     content TEXT NOT NULL,
     embedding BLOB NOT NULL,  -- Vector stored as BLOB
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     metadata TEXT  -- JSON metadata
   );

   -- Metadata index for filtering
   CREATE INDEX IF NOT EXISTS idx_memories_project 
     ON memories(project);
   CREATE INDEX IF NOT EXISTS idx_memories_created 
     ON memories(created_at);

   -- Decisions table (specific type of memory)
   CREATE TABLE IF NOT EXISTS decisions (
     id TEXT PRIMARY KEY,
     memory_id TEXT NOT NULL,
     context TEXT NOT NULL,
     decision TEXT NOT NULL,
     reasoning TEXT NOT NULL,
     alternatives TEXT,
     outcome TEXT,
     tags TEXT,  -- JSON array
     FOREIGN KEY (memory_id) REFERENCES memories(id) ON DELETE CASCADE
   );

   CREATE INDEX IF NOT EXISTS idx_decisions_memory 
     ON decisions(memory_id);
   `;
   ```

3. **Create Database Connection Manager**

   Create `src/memory/database.ts`:
   ```typescript
   import { Database } from 'bun:sqlite'
   import path from 'path'
   import fs from 'fs/promises'
   import { MEMORY_SCHEMA } from './schema'
   import type { Logger } from '@/utils/logger'

   export class MemoryDatabase {
     private db: Database
     private logger: Logger
     private dbPath: string

     constructor(dbPath: string, logger: Logger) {
       this.dbPath = dbPath
       this.logger = logger.child({ component: 'memory-database' })
     }

     /**
      * Initialize database and create schema
      */
     async initialize(): Promise<void> {
       try {
         // Ensure directory exists
         await fs.mkdir(path.dirname(this.dbPath), { recursive: true })

         // Open database
         this.db = new Database(this.dbPath)
         
         // Enable Write-Ahead Logging for better concurrency
         this.db.run('PRAGMA journal_mode = WAL')
         
         // Create schema
         this.db.exec(MEMORY_SCHEMA)

         this.logger.info({ dbPath: this.dbPath }, 'Database initialized')

       } catch (error) {
         this.logger.error({ error, dbPath: this.dbPath }, 'Failed to initialize database')
         throw error
       }
     }

     /**
      * Get the SQLite database instance
      */
     getDb(): Database {
       if (!this.db) {
         throw new Error('Database not initialized. Call initialize() first.')
       }
       return this.db
     }

     /**
      * Close database connection
      */
     close(): void {
       if (this.db) {
         this.db.close()
         this.logger.info('Database closed')
       }
     }

     /**
      * Get database statistics
      */
     getStats() {
       const memoriesCount = this.db.query('SELECT COUNT(*) as count FROM memories').get() as { count: number }
       const decisionsCount = this.db.query('SELECT COUNT(*) as count FROM decisions').get() as { count: number }
       const dbSize = this.db.query('SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()').get() as { size: number }

       return {
         memories: memoriesCount.count,
         decisions: decisionsCount.count,
         sizeBytes: dbSize.size,
         sizeMB: (dbSize.size / 1024 / 1024).toFixed(2)
       }
     }

     /**
      * Run database health check
      */
     async healthCheck(): Promise<boolean> {
       try {
         this.db.query('SELECT 1').get()
         return true
       } catch (error) {
         this.logger.error({ error }, 'Database health check failed')
         return false
       }
     }

     /**
      * Vacuum database to reclaim space
      */
     async vacuum(): Promise<void> {
       try {
         this.db.run('VACUUM')
         this.logger.info('Database vacuumed')
       } catch (error) {
         this.logger.error({ error }, 'Failed to vacuum database')
         throw error
       }
     }
   }
   ```

4. **Create Database Types**

   Create `src/memory/types.ts`:
   ```typescript
   export interface Memory {
     id: string
     project: string
     content: string
     embedding: number[]
     createdAt: Date
     updatedAt: Date
     metadata?: Record<string, any>
   }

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

   export interface MemorySearchResult {
     memory: Memory
     similarity: number
     decision?: Decision
   }

   export interface StoreMemoryInput {
     project: string
     content: string
     metadata?: Record<string, any>
   }

   export interface StoreDecisionInput {
     project: string
     context: string
     decision: string
     reasoning: string
     alternatives?: string
     tags?: string[]
   }

   export interface SearchOptions {
     project?: string
     limit?: number
     minSimilarity?: number
     tags?: string[]
   }
   ```

---

## Task 3.2: Implement Embedding Generation

### Objective
Generate vector embeddings locally using transformers.js without external API calls.

### Requirements

1. **Create Embedding Service**

   Create `src/memory/embeddings.ts`:
   ```typescript
   import { pipeline, env } from '@xenova/transformers'
   import type { Logger } from '@/utils/logger'

   // Disable remote model loading in production
   // Models will be cached locally after first download
   env.allowLocalModels = true

   export class EmbeddingService {
     private pipeline: any
     private modelName: string
     private isInitialized: boolean = false
     private logger: Logger
     private cache: Map<string, number[]>

     constructor(logger: Logger, modelName: string = 'Xenova/all-MiniLM-L6-v2') {
       this.modelName = modelName
       this.logger = logger.child({ component: 'embedding-service' })
       this.cache = new Map()
     }

     /**
      * Initialize the embedding pipeline
      */
     async initialize(): Promise<void> {
       if (this.isInitialized) {
         return
       }

       try {
         this.logger.info({ model: this.modelName }, 'Loading embedding model...')
         
         // Load the feature extraction pipeline
         this.pipeline = await pipeline(
           'feature-extraction',
           this.modelName
         )

         this.isInitialized = true
         this.logger.info({ model: this.modelName }, 'Embedding model loaded successfully')

       } catch (error) {
         this.logger.error({ error, model: this.modelName }, 'Failed to load embedding model')
         throw error
       }
     }

     /**
      * Generate embedding for a single text
      */
     async generateEmbedding(text: string): Promise<number[]> {
       if (!this.isInitialized) {
         await this.initialize()
       }

       // Check cache first
       const cacheKey = this.getCacheKey(text)
       if (this.cache.has(cacheKey)) {
         this.logger.debug({ cacheKey }, 'Embedding cache hit')
         return this.cache.get(cacheKey)!
       }

       try {
         const startTime = Date.now()

         // Preprocess text
         const preprocessed = this.preprocessText(text)

         // Generate embedding
         const output = await this.pipeline(preprocessed, {
           pooling: 'mean',
           normalize: true
         })

         // Extract embedding vector
         const embedding = Array.from(output.data) as number[]

         const duration = Date.now() - startTime
         this.logger.debug(
           { textLength: text.length, duration, dimensions: embedding.length },
           'Embedding generated'
         )

         // Cache the result
         this.cache.set(cacheKey, embedding)

         return embedding

       } catch (error) {
         this.logger.error({ error, textLength: text.length }, 'Failed to generate embedding')
         throw error
       }
     }

     /**
      * Generate embeddings for multiple texts (batched)
      */
     async generateEmbeddings(texts: string[]): Promise<number[][]> {
       if (!this.isInitialized) {
         await this.initialize()
       }

       // Process in batches to avoid memory issues
       const batchSize = 10
       const results: number[][] = []

       for (let i = 0; i < texts.length; i += batchSize) {
         const batch = texts.slice(i, i + batchSize)
         const batchResults = await Promise.all(
           batch.map(text => this.generateEmbedding(text))
         )
         results.push(...batchResults)
       }

       return results
     }

     /**
      * Preprocess text before embedding
      */
     private preprocessText(text: string): string {
       // Remove excessive whitespace
       let processed = text.replace(/\s+/g, ' ').trim()

       // Truncate to max length (256 tokens ≈ 1024 chars)
       if (processed.length > 1024) {
         processed = processed.slice(0, 1024)
         this.logger.debug('Text truncated to 1024 characters')
       }

       return processed
     }

     /**
      * Generate cache key from text
      */
     private getCacheKey(text: string): string {
       // Simple hash function for caching
       let hash = 0
       for (let i = 0; i < text.length; i++) {
         const char = text.charCodeAt(i)
         hash = ((hash << 5) - hash) + char
         hash = hash & hash // Convert to 32-bit integer
       }
       return hash.toString()
     }

     /**
      * Clear embedding cache
      */
     clearCache(): void {
       this.cache.clear()
       this.logger.debug('Embedding cache cleared')
     }

     /**
      * Get cache statistics
      */
     getCacheStats() {
       return {
         size: this.cache.size,
         keys: Array.from(this.cache.keys())
       }
     }

     /**
      * Calculate cosine similarity between two embeddings
      */
     static cosineSimilarity(a: number[], b: number[]): number {
       if (a.length !== b.length) {
         throw new Error('Embeddings must have same dimensions')
       }

       let dotProduct = 0
       let normA = 0
       let normB = 0

       for (let i = 0; i < a.length; i++) {
         dotProduct += a[i] * b[i]
         normA += a[i] * a[i]
         normB += b[i] * b[i]
       }

       return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
     }
   }
   ```

2. **Create Embedding Utilities**

   Create `src/memory/embedding-utils.ts`:
   ```typescript
   /**
    * Convert embedding array to Buffer for SQLite storage
    */
   export function embeddingToBuffer(embedding: number[]): Buffer {
     const buffer = Buffer.allocUnsafe(embedding.length * 4) // 4 bytes per float32
     for (let i = 0; i < embedding.length; i++) {
       buffer.writeFloatLE(embedding[i], i * 4)
     }
     return buffer
   }

   /**
    * Convert Buffer from SQLite to embedding array
    */
   export function bufferToEmbedding(buffer: Buffer): number[] {
     const embedding: number[] = []
     for (let i = 0; i < buffer.length; i += 4) {
       embedding.push(buffer.readFloatLE(i))
     }
     return embedding
   }

   /**
    * Normalize embedding vector
    */
   export function normalizeEmbedding(embedding: number[]): number[] {
     const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
     return embedding.map(val => val / norm)
   }

   /**
    * Calculate euclidean distance between embeddings
    */
   export function euclideanDistance(a: number[], b: number[]): number {
     if (a.length !== b.length) {
       throw new Error('Embeddings must have same dimensions')
     }

     let sum = 0
     for (let i = 0; i < a.length; i++) {
       const diff = a[i] - b[i]
       sum += diff * diff
     }

     return Math.sqrt(sum)
   }
   ```

---

## Task 3.3: Build Memory Storage Interface

### Objective
Create CRUD operations for storing and retrieving memories with embeddings.

### Requirements

1. **Create Memory Store**

   Create `src/memory/store.ts`:
   ```typescript
   import { randomUUID } from 'crypto'
   import type { Database } from 'bun:sqlite'
   import type { Logger } from '@/utils/logger'
   import type {
     Memory,
     Decision,
     StoreMemoryInput,
     StoreDecisionInput,
     MemorySearchResult
   } from './types'
   import { EmbeddingService } from './embeddings'
   import { embeddingToBuffer, bufferToEmbedding } from './embedding-utils'

   export class MemoryStore {
     private db: Database
     private embeddings: EmbeddingService
     private logger: Logger

     constructor(db: Database, embeddings: EmbeddingService, logger: Logger) {
       this.db = db
       this.embeddings = embeddings
       this.logger = logger.child({ component: 'memory-store' })
     }

     /**
      * Store a new memory with embedding
      */
     async storeMemory(input: StoreMemoryInput): Promise<string> {
       try {
         // Generate embedding
         const embedding = await this.embeddings.generateEmbedding(input.content)

         // Create memory record
         const id = randomUUID()
         const now = new Date().toISOString()

         const stmt = this.db.prepare(`
           INSERT INTO memories (id, project, content, embedding, created_at, updated_at, metadata)
           VALUES (?, ?, ?, ?, ?, ?, ?)
         `)

         stmt.run(
           id,
           input.project,
           input.content,
           embeddingToBuffer(embedding),
           now,
           now,
           input.metadata ? JSON.stringify(input.metadata) : null
         )

         this.logger.info({ id, project: input.project }, 'Memory stored')
         return id

       } catch (error) {
         this.logger.error({ error, input }, 'Failed to store memory')
         throw error
       }
     }

     /**
      * Store a decision (creates memory + decision record)
      */
     async storeDecision(input: StoreDecisionInput): Promise<string> {
       try {
         // Combine context, decision, and reasoning for embedding
         const content = `Context: ${input.context}\nDecision: ${input.decision}\nReasoning: ${input.reasoning}`

         // Store as memory
         const memoryId = await this.storeMemory({
           project: input.project,
           content,
           metadata: {
             type: 'decision',
             tags: input.tags || []
           }
         })

         // Store decision details
         const decisionId = randomUUID()
         const stmt = this.db.prepare(`
           INSERT INTO decisions (id, memory_id, context, decision, reasoning, alternatives, tags)
           VALUES (?, ?, ?, ?, ?, ?, ?)
         `)

         stmt.run(
           decisionId,
           memoryId,
           input.context,
           input.decision,
           input.reasoning,
           input.alternatives || null,
           input.tags ? JSON.stringify(input.tags) : null
         )

         this.logger.info({ decisionId, memoryId, project: input.project }, 'Decision stored')
         return decisionId

       } catch (error) {
         this.logger.error({ error, input }, 'Failed to store decision')
         throw error
       }
     }

     /**
      * Retrieve memory by ID
      */
     getMemory(id: string): Memory | null {
       try {
         const stmt = this.db.prepare(`
           SELECT * FROM memories WHERE id = ?
         `)

         const row = stmt.get(id) as any

         if (!row) {
           return null
         }

         return {
           id: row.id,
           project: row.project,
           content: row.content,
           embedding: bufferToEmbedding(row.embedding),
           createdAt: new Date(row.created_at),
           updatedAt: new Date(row.updated_at),
           metadata: row.metadata ? JSON.parse(row.metadata) : undefined
         }

       } catch (error) {
         this.logger.error({ error, id }, 'Failed to get memory')
         return null
       }
     }

     /**
      * Retrieve decision by ID
      */
     getDecision(id: string): Decision | null {
       try {
         const stmt = this.db.prepare(`
           SELECT * FROM decisions WHERE id = ?
         `)

         const row = stmt.get(id) as any

         if (!row) {
           return null
         }

         return {
           id: row.id,
           memoryId: row.memory_id,
           context: row.context,
           decision: row.decision,
           reasoning: row.reasoning,
           alternatives: row.alternatives,
           outcome: row.outcome,
           tags: row.tags ? JSON.parse(row.tags) : undefined
         }

       } catch (error) {
         this.logger.error({ error, id }, 'Failed to get decision')
         return null
       }
     }

     /**
      * Update memory content (regenerates embedding)
      */
     async updateMemory(id: string, content: string): Promise<void> {
       try {
         // Generate new embedding
         const embedding = await this.embeddings.generateEmbedding(content)

         const stmt = this.db.prepare(`
           UPDATE memories
           SET content = ?, embedding = ?, updated_at = ?
           WHERE id = ?
         `)

         stmt.run(
           content,
           embeddingToBuffer(embedding),
           new Date().toISOString(),
           id
         )

         this.logger.info({ id }, 'Memory updated')

       } catch (error) {
         this.logger.error({ error, id }, 'Failed to update memory')
         throw error
       }
     }

     /**
      * Delete memory (cascades to decisions)
      */
     deleteMemory(id: string): void {
       try {
         const stmt = this.db.prepare('DELETE FROM memories WHERE id = ?')
         stmt.run(id)
         this.logger.info({ id }, 'Memory deleted')

       } catch (error) {
         this.logger.error({ error, id }, 'Failed to delete memory')
         throw error
       }
     }

     /**
      * Get all memories for a project
      */
     getProjectMemories(project: string): Memory[] {
       try {
         const stmt = this.db.prepare(`
           SELECT * FROM memories WHERE project = ? ORDER BY created_at DESC
         `)

         const rows = stmt.all(project) as any[]

         return rows.map(row => ({
           id: row.id,
           project: row.project,
           content: row.content,
           embedding: bufferToEmbedding(row.embedding),
           createdAt: new Date(row.created_at),
           updatedAt: new Date(row.updated_at),
           metadata: row.metadata ? JSON.parse(row.metadata) : undefined
         }))

       } catch (error) {
         this.logger.error({ error, project }, 'Failed to get project memories')
         return []
       }
     }

     /**
      * Get memory count by project
      */
     getMemoryCount(project?: string): number {
       try {
         let query = 'SELECT COUNT(*) as count FROM memories'
         let params: any[] = []

         if (project) {
           query += ' WHERE project = ?'
           params.push(project)
         }

         const stmt = this.db.prepare(query)
         const result = stmt.get(...params) as { count: number }

         return result.count

       } catch (error) {
         this.logger.error({ error, project }, 'Failed to get memory count')
         return 0
       }
     }
   }
   ```

---

## Task 3.4: Implement Semantic Search

### Objective
Enable finding similar memories using vector similarity.

### Requirements

1. **Create Semantic Search Engine**

   Create `src/memory/search.ts`:
   ```typescript
   import type { Database } from 'bun:sqlite'
   import type { Logger } from '@/utils/logger'
   import type { MemorySearchResult, SearchOptions } from './types'
   import { EmbeddingService } from './embeddings'
   import { bufferToEmbedding } from './embedding-utils'

   export class SemanticSearch {
     private db: Database
     private embeddings: EmbeddingService
     private logger: Logger

     constructor(db: Database, embeddings: EmbeddingService, logger: Logger) {
       this.db = db
       this.embeddings = embeddings
       this.logger = logger.child({ component: 'semantic-search' })
     }

     /**
      * Search for similar memories using semantic similarity
      */
     async search(
       query: string,
       options: SearchOptions = {}
     ): Promise<MemorySearchResult[]> {
       try {
         const startTime = Date.now()

         // Generate query embedding
         const queryEmbedding = await this.embeddings.generateEmbedding(query)

         // Build SQL query with filters
         let sql = 'SELECT * FROM memories WHERE 1=1'
         const params: any[] = []

         if (options.project) {
           sql += ' AND project = ?'
           params.push(options.project)
         }

         // Get all matching memories
         const stmt = this.db.prepare(sql)
         const rows = stmt.all(...params) as any[]

         // Calculate similarity for each memory
         const results: MemorySearchResult[] = []

         for (const row of rows) {
           const embedding = bufferToEmbedding(row.embedding)
           const similarity = EmbeddingService.cosineSimilarity(
             queryEmbedding,
             embedding
           )

           // Filter by minimum similarity
           if (options.minSimilarity && similarity < options.minSimilarity) {
             continue
           }

           // Get associated decision if exists
           let decision = undefined
           if (row.metadata) {
             const metadata = JSON.parse(row.metadata)
             if (metadata.type === 'decision') {
               const decisionStmt = this.db.prepare(
                 'SELECT * FROM decisions WHERE memory_id = ?'
               )
               const decisionRow = decisionStmt.get(row.id) as any
               
               if (decisionRow) {
                 decision = {
                   id: decisionRow.id,
                   memoryId: decisionRow.memory_id,
                   context: decisionRow.context,
                   decision: decisionRow.decision,
                   reasoning: decisionRow.reasoning,
                   alternatives: decisionRow.alternatives,
                   outcome: decisionRow.outcome,
                   tags: decisionRow.tags ? JSON.parse(decisionRow.tags) : undefined
                 }
               }
             }
           }

           results.push({
             memory: {
               id: row.id,
               project: row.project,
               content: row.content,
               embedding: embedding,
               createdAt: new Date(row.created_at),
               updatedAt: new Date(row.updated_at),
               metadata: row.metadata ? JSON.parse(row.metadata) : undefined
             },
             similarity,
             decision
           })
         }

         // Sort by similarity (descending)
         results.sort((a, b) => b.similarity - a.similarity)

         // Apply limit
         const limit = options.limit || 10
         const limitedResults = results.slice(0, limit)

         const duration = Date.now() - startTime
         this.logger.info(
           { query, resultCount: limitedResults.length, duration },
           'Semantic search completed'
         )

         return limitedResults

       } catch (error) {
         this.logger.error({ error, query, options }, 'Semantic search failed')
         return []
       }
     }

     /**
      * Find similar decisions to a given context
      */
     async findSimilarDecisions(
       context: string,
       project?: string,
       limit: number = 5
     ): Promise<MemorySearchResult[]> {
       // Filter for decision-type memories
       const results = await this.search(context, {
         project,
         limit: limit * 2, // Get more to filter
         minSimilarity: 0.5
       })

       // Keep only results with decisions
       return results
         .filter(r => r.decision !== undefined)
         .slice(0, limit)
     }

     /**
      * Get recommendations based on current context
      */
     async getRecommendations(
       currentContext: string,
       project: string,
       limit: number = 3
     ): Promise<MemorySearchResult[]> {
       return this.search(currentContext, {
         project,
         limit,
         minSimilarity: 0.7 // Higher threshold for recommendations
       })
     }
   }
   ```

---

## Task 3.5: Create Memory Context Builder

### Objective
Format retrieved memories for Claude Code consumption with token budget management.

### Requirements

1. **Create Context Builder**

   Create `src/memory/context-builder.ts`:
   ```typescript
   import type { MemorySearchResult } from './types'
   import type { Logger } from '@/utils/logger'

   export interface ContextOptions {
     maxTokens?: number
     includeMetadata?: boolean
     format?: 'detailed' | 'concise' | 'summary'
   }

   export class MemoryContextBuilder {
     private logger: Logger

     constructor(logger: Logger) {
       this.logger = logger.child({ component: 'memory-context-builder' })
     }

     /**
      * Build formatted context from search results
      */
     buildContext(
       results: MemorySearchResult[],
       options: ContextOptions = {}
     ): string {
       if (results.length === 0) {
         return 'No relevant memories found.'
       }

       const format = options.format || 'detailed'
       const includeMetadata = options.includeMetadata ?? true

       let context = `## Relevant Past Context (${results.length} items)\n\n`

       for (let i = 0; i < results.length; i++) {
         const result = results[i]
         const index = i + 1

         if (format === 'detailed') {
           context += this.formatDetailed(result, index, includeMetadata)
         } else if (format === 'concise') {
           context += this.formatConcise(result, index)
         } else {
           context += this.formatSummary(result, index)
         }

         context += '\n'
       }

       // Estimate token count (rough: 1 token ≈ 4 characters)
       const estimatedTokens = Math.ceil(context.length / 4)

       if (options.maxTokens && estimatedTokens > options.maxTokens) {
         this.logger.warn(
           { estimatedTokens, maxTokens: options.maxTokens },
           'Context exceeds token budget, truncating'
         )
         
         // Truncate context
         const maxChars = options.maxTokens * 4
         context = context.slice(0, maxChars) + '\n\n[Context truncated due to length]'
       }

       return context
     }

     /**
      * Format detailed context entry
      */
     private formatDetailed(
       result: MemorySearchResult,
       index: number,
       includeMetadata: boolean
     ): string {
       let text = `### ${index}. `

       if (result.decision) {
         text += `Decision (Similarity: ${(result.similarity * 100).toFixed(1)}%)\n\n`
         text += `**Context:** ${result.decision.context}\n\n`
         text += `**Decision:** ${result.decision.decision}\n\n`
         text += `**Reasoning:** ${result.decision.reasoning}\n\n`

         if (result.decision.alternatives) {
           text += `**Alternatives Considered:** ${result.decision.alternatives}\n\n`
         }

         if (result.decision.outcome) {
           text += `**Outcome:** ${result.decision.outcome}\n\n`
         }

         if (includeMetadata && result.decision.tags && result.decision.tags.length > 0) {
           text += `**Tags:** ${result.decision.tags.join(', ')}\n\n`
         }
       } else {
         text += `Memory (Similarity: ${(result.similarity * 100).toFixed(1)}%)\n\n`
         text += result.memory.content + '\n\n'
       }

       if (includeMetadata) {
         text += `*Project: ${result.memory.project}, Created: ${result.memory.createdAt.toLocaleDateString()}*\n\n`
       }

       return text
     }

     /**
      * Format concise context entry
      */
     private formatConcise(result: MemorySearchResult, index: number): string {
       if (result.decision) {
         return `${index}. **${result.decision.decision}** (${(result.similarity * 100).toFixed(0)}% match)\n` +
                `   Context: ${result.decision.context.slice(0, 100)}${result.decision.context.length > 100 ? '...' : ''}\n\n`
       } else {
         const preview = result.memory.content.slice(0, 150)
         return `${index}. ${preview}${result.memory.content.length > 150 ? '...' : ''} (${(result.similarity * 100).toFixed(0)}% match)\n\n`
       }
     }

     /**
      * Format summary context entry
      */
     private formatSummary(result: MemorySearchResult, index: number): string {
       if (result.decision) {
         return `${index}. ${result.decision.decision} (${result.memory.project})\n`
       } else {
         return `${index}. ${result.memory.content.slice(0, 80)}... (${result.memory.project})\n`
       }
     }

     /**
      * Build context for decision recall
      */
     buildDecisionContext(results: MemorySearchResult[]): string {
       const decisions = results.filter(r => r.decision)

       if (decisions.length === 0) {
         return 'No similar past decisions found.'
       }

       return this.buildContext(decisions, {
         format: 'detailed',
         includeMetadata: true,
         maxTokens: 2000
       })
     }

     /**
      * Build context for recommendations
      */
     buildRecommendationContext(results: MemorySearchResult[]): string {
       if (results.length === 0) {
         return 'No recommendations available based on past context.'
       }

       let context = `## Recommendations Based on Past Experience\n\n`
       context += `Found ${results.length} relevant past experiences:\n\n`

       context += this.buildContext(results, {
         format: 'concise',
         includeMetadata: false,
         maxTokens: 1000
       })

       return context
     }

     /**
      * Estimate token count for text
      */
     estimateTokens(text: string): number {
       // Rough estimate: 1 token ≈ 4 characters
       return Math.ceil(text.length / 4)
     }
   }
   ```

---

## Integration and Orchestration

### Create Memory Manager

Create `src/memory/index.ts`:
```typescript
import type { Logger } from '@/utils/logger'
import { MemoryDatabase } from './database'
import { EmbeddingService } from './embeddings'
import { MemoryStore } from './store'
import { SemanticSearch } from './search'
import { MemoryContextBuilder } from './context-builder'

export * from './types'
export * from './database'
export * from './embeddings'
export * from './store'
export * from './search'
export * from './context-builder'

/**
 * Unified memory system manager
 */
export class MemoryManager {
  readonly database: MemoryDatabase
  readonly embeddings: EmbeddingService
  readonly store: MemoryStore
  readonly search: SemanticSearch
  readonly contextBuilder: MemoryContextBuilder

  private logger: Logger

  constructor(dbPath: string, logger: Logger) {
    this.logger = logger

    // Initialize components
    this.database = new MemoryDatabase(dbPath, logger)
    this.embeddings = new EmbeddingService(logger)
    this.contextBuilder = new MemoryContextBuilder(logger)

    // Will be initialized after database is ready
    this.store = null as any
    this.search = null as any
  }

  /**
   * Initialize memory system
   */
  async initialize(): Promise<void> {
    try {
      this.logger.info('Initializing memory system...')

      // Initialize database
      await this.database.initialize()

      // Initialize embeddings
      await this.embeddings.initialize()

      // Create store and search now that dependencies are ready
      const db = this.database.getDb()
      this.store = new MemoryStore(db, this.embeddings, this.logger)
      this.search = new SemanticSearch(db, this.embeddings, this.logger)

      this.logger.info('Memory system initialized successfully')

    } catch (error) {
      this.logger.error({ error }, 'Failed to initialize memory system')
      throw error
    }
  }

  /**
   * Close memory system
   */
  close(): void {
    this.database.close()
    this.logger.info('Memory system closed')
  }

  /**
   * Get system statistics
   */
  getStats() {
    return {
      database: this.database.getStats(),
      embeddings: this.embeddings.getCacheStats()
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    return this.database.healthCheck()
  }
}
```

---

## Testing Phase 3

### Create Test Files

Create `tests/memory/embeddings.test.ts`:
```typescript
import { describe, test, expect, beforeAll } from 'bun:test'
import { EmbeddingService } from '@/memory/embeddings'
import { createLogger } from '@/utils/logger'

describe('EmbeddingService', () => {
  let service: EmbeddingService
  let logger: Logger

  beforeAll(async () => {
    logger = createLogger('debug', './logs/test.log')
    service = new EmbeddingService(logger)
    await service.initialize()
  })

  test('should generate embedding for text', async () => {
    const text = 'This is a test sentence for embedding generation.'
    const embedding = await service.generateEmbedding(text)

    expect(embedding).toBeDefined()
    expect(embedding.length).toBe(384) // all-MiniLM-L6-v2 dimensions
    expect(embedding.every(n => typeof n === 'number')).toBe(true)
  })

  test('should cache embeddings', async () => {
    const text = 'Cached test sentence'
    
    // First call
    await service.generateEmbedding(text)
    
    // Check cache
    const stats = service.getCacheStats()
    expect(stats.size).toBeGreaterThan(0)
  })

  test('should calculate cosine similarity', () => {
    const a = [1, 0, 0]
    const b = [1, 0, 0]
    const c = [0, 1, 0]

    const simAB = EmbeddingService.cosineSimilarity(a, b)
    const simAC = EmbeddingService.cosineSimilarity(a, c)

    expect(simAB).toBeCloseTo(1.0)
    expect(simAC).toBeCloseTo(0.0)
  })
})
```

Create `tests/memory/store.test.ts`, `tests/memory/search.test.ts` similarly.

### Manual Testing

Create a test script `tests/manual/test-memory.ts`:
```typescript
import { MemoryManager } from '@/memory'
import { createLogger } from '@/utils/logger'

async function testMemorySystem() {
  const logger = createLogger('debug', './logs/test.log')
  const memory = new MemoryManager('./data/test-memory.db', logger)

  try {
    // Initialize
    await memory.initialize()
    console.log('✓ Memory system initialized')

    // Store a decision
    const decisionId = await memory.store.storeDecision({
      project: 'test-project',
      context: 'Need to choose between REST and GraphQL for API',
      decision: 'Chose REST API',
      reasoning: 'Simpler to implement, better caching, team is more familiar',
      alternatives: 'GraphQL was considered but added complexity',
      tags: ['api', 'architecture']
    })
    console.log('✓ Decision stored:', decisionId)

    // Search for similar
    const results = await memory.search.search('API design choices', {
      project: 'test-project',
      limit: 5
    })
    console.log('✓ Found', results.length, 'similar memories')

    // Build context
    const context = memory.contextBuilder.buildContext(results)
    console.log('✓ Context built:', context.slice(0, 200) + '...')

    // Get stats
    const stats = memory.getStats()
    console.log('✓ Stats:', stats)

    memory.close()
    console.log('✓ Memory system closed')

  } catch (error) {
    console.error('✗ Error:', error)
  }
}

testMemorySystem()
```

Run with: `bun run tests/manual/test-memory.ts`

---

## Acceptance Criteria for Phase 3

Before proceeding to Phase 4, verify:

### Database
- [ ] SQLite database initializes without errors
- [ ] Schema is created properly
- [ ] Can store and retrieve data
- [ ] WAL mode is enabled
- [ ] Database stats are accurate
- [ ] Health check works

### Embeddings
- [ ] Embedding model loads successfully
- [ ] Can generate embeddings for text
- [ ] Embedding dimensions are correct (384)
- [ ] Caching works
- [ ] Batch processing works
- [ ] Cosine similarity calculation is correct

### Memory Storage
- [ ] Can store memories with embeddings
- [ ] Can store decisions
- [ ] Can retrieve by ID
- [ ] Can update memories
- [ ] Can delete memories
- [ ] Transactions work properly

### Semantic Search
- [ ] Can search by text query
- [ ] Similarity scores are accurate
- [ ] Filtering by project works
- [ ] Limit parameter works
- [ ] Min similarity threshold works
- [ ] Decision-specific search works

### Context Building
- [ ] Can format results for Claude
- [ ] Token estimation works
- [ ] Truncation works when needed
- [ ] Different formats work (detailed, concise, summary)
- [ ] Metadata inclusion works

### Integration
- [ ] MemoryManager combines all components
- [ ] Initialization sequence works
- [ ] All tests pass
- [ ] Manual testing successful

---

## Common Issues and Solutions

### Issue: Model download fails
**Solution**: Ensure internet connection. Models are cached after first download. Check transformers.js documentation.

### Issue: Embedding generation is slow
**Solution**: Expected ~50ms per embedding. Check CPU usage. Consider batch processing multiple texts.

### Issue: Similarity scores seem random
**Solution**: Verify embeddings are normalized. Check cosine similarity calculation. Test with known similar/dissimilar texts.

### Issue: Database grows too large
**Solution**: Implement periodic vacuum. Consider archiving old memories. Add cleanup for unused embeddings.

---

## File Structure After Phase 3

```
claude-brain/
├── src/
│   ├── memory/
│   │   ├── types.ts
│   │   ├── schema.ts
│   │   ├── database.ts
│   │   ├── embeddings.ts
│   │   ├── embedding-utils.ts
│   │   ├── store.ts
│   │   ├── search.ts
│   │   ├── context-builder.ts
│   │   └── index.ts
│   ├── server/
│   ├── tools/
│   ├── vault/
│   ├── config/
│   └── utils/
├── tests/
│   ├── memory/
│   │   ├── embeddings.test.ts
│   │   ├── store.test.ts
│   │   └── search.test.ts
│   └── manual/
│       └── test-memory.ts
├── data/
│   └── memory.db (created)
└── ...
```

---

## Next Steps After Phase 3

Once Phase 3 is complete and verified:
1. Test memory storage with real decisions
2. Verify semantic search returns relevant results
3. Test with different query types
4. Check performance with 100+ memories
5. Commit: `git commit -m "Phase 3: Memory and Embedding System complete"`
6. Tag: `git tag v0.3.0-phase3`
7. Proceed to **Phase 4: Orchestration Engine**

---

## Summary

Phase 3 creates:
- ✅ SQLite database with vector storage
- ✅ Local embedding generation (transformers.js)
- ✅ Memory storage with CRUD operations
- ✅ Semantic similarity search
- ✅ Context formatting for Claude Code

**Time Estimate**: 10-12 hours

**Completion Signal**: When you can store decisions, search for similar ones, and get formatted context back.

**This is huge!** You now have a system that can learn from past experience and recall relevant context. This is what makes Claude Brain truly intelligent! 🧠✨

Ready to build the learning layer! Start with Task 3.1 and work sequentially. 🚀
