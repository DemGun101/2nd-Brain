/**
 * Memory System - Main Module
 * Phase 3: Memory and Embedding System
 *
 * Unified memory system manager that combines all components
 */

import type { Logger } from 'pino'
import { MemoryDatabase } from './database'
import { EmbeddingService } from './embeddings'
import { MemoryStore } from './store'
import { SemanticSearch } from './search'
import { MemoryContextBuilder } from './context-builder'
import type { MemorySystemStats } from './types'

// Re-export all types and classes for external use
export * from './types'
export { MemoryDatabase } from './database'
export { EmbeddingService } from './embeddings'
export { MemoryStore } from './store'
export { SemanticSearch } from './search'
export { MemoryContextBuilder, type ContextOptions } from './context-builder'
export {
  embeddingToBuffer,
  bufferToEmbedding,
  normalizeEmbedding,
  euclideanDistance,
  cosineSimilarity,
  dotProduct,
  magnitude,
  averageEmbeddings,
  topKSimilar
} from './embedding-utils'

/**
 * Unified memory system manager
 * Combines database, embeddings, store, search, and context building
 */
export class MemoryManager {
  readonly database: MemoryDatabase
  readonly embeddings: EmbeddingService
  readonly contextBuilder: MemoryContextBuilder

  // Store and search are initialized after database is ready
  private _store: MemoryStore | null = null
  private _search: SemanticSearch | null = null

  private logger: Logger
  private initialized: boolean = false

  constructor(dbPath: string, logger: Logger) {
    this.logger = logger.child({ component: 'memory-manager' })

    // Initialize components that don't need database
    this.database = new MemoryDatabase(dbPath, logger)
    this.embeddings = new EmbeddingService(logger)
    this.contextBuilder = new MemoryContextBuilder(logger)
  }

  /**
   * Initialize memory system
   * Must be called before using store or search
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      this.logger.warn('Memory system already initialized')
      return
    }

    try {
      this.logger.info('Initializing memory system...')

      // Initialize database
      await this.database.initialize()

      // Initialize embeddings (downloads model if needed)
      await this.embeddings.initialize()

      // Create store and search now that dependencies are ready
      const db = this.database.getDb()
      this._store = new MemoryStore(db, this.embeddings, this.logger)
      this._search = new SemanticSearch(db, this.embeddings, this.logger)

      this.initialized = true
      this.logger.info('Memory system initialized successfully')
    } catch (error) {
      this.logger.error({ error }, 'Failed to initialize memory system')
      throw error
    }
  }

  /**
   * Get the memory store (throws if not initialized)
   */
  get store(): MemoryStore {
    if (!this._store) {
      throw new Error('Memory system not initialized. Call initialize() first.')
    }
    return this._store
  }

  /**
   * Get the semantic search engine (throws if not initialized)
   */
  get search(): SemanticSearch {
    if (!this._search) {
      throw new Error('Memory system not initialized. Call initialize() first.')
    }
    return this._search
  }

  /**
   * Check if memory system is initialized
   */
  isInitialized(): boolean {
    return this.initialized
  }

  /**
   * Close memory system
   */
  close(): void {
    this.database.close()
    this._store = null
    this._search = null
    this.initialized = false
    this.logger.info('Memory system closed')
  }

  /**
   * Get system statistics
   */
  getStats(): MemorySystemStats {
    if (!this.initialized) {
      throw new Error('Memory system not initialized')
    }

    return {
      database: this.database.getStats(),
      embeddings: this.embeddings.getCacheStats()
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    if (!this.initialized) {
      return false
    }
    return this.database.healthCheck()
  }

  /**
   * Convenience method: Store a decision
   */
  async rememberDecision(
    project: string,
    context: string,
    decision: string,
    reasoning: string,
    options?: { alternatives?: string; tags?: string[] }
  ): Promise<string> {
    return this.store.storeDecision({
      project,
      context,
      decision,
      reasoning,
      alternatives: options?.alternatives,
      tags: options?.tags
    })
  }

  /**
   * Convenience method: Find similar decisions
   */
  async recallSimilar(
    query: string,
    options?: { project?: string; limit?: number; minSimilarity?: number }
  ): Promise<string> {
    const results = await this.search.search(query, {
      project: options?.project,
      limit: options?.limit || 5,
      minSimilarity: options?.minSimilarity || 0.5
    })

    return this.contextBuilder.buildDecisionContext(results)
  }

  /**
   * Convenience method: Get recommendations
   */
  async getRecommendations(
    currentContext: string,
    project: string,
    limit: number = 3
  ): Promise<string> {
    const results = await this.search.getRecommendations(currentContext, project, limit)
    return this.contextBuilder.buildRecommendationContext(results)
  }
}

/**
 * Create a memory manager instance
 */
export function createMemoryManager(dbPath: string, logger: Logger): MemoryManager {
  return new MemoryManager(dbPath, logger)
}
