/**
 * Embedding Generation Service
 * Phase 3: Memory and Embedding System
 *
 * Uses transformers.js for local embedding generation
 * Model: all-MiniLM-L6-v2 (384 dimensions)
 */

import { pipeline, env } from '@xenova/transformers'
import type { Logger } from 'pino'
import type { EmbeddingCacheStats } from './types'
import { cosineSimilarity } from './embedding-utils'

// Configure transformers.js
// Allow local models (cached after first download)
env.allowLocalModels = true

// Disable progress callbacks in production
env.allowRemoteModels = true

// Type for the feature extraction pipeline
type FeatureExtractionPipeline = Awaited<ReturnType<typeof pipeline>>

export class EmbeddingService {
  private embeddingPipeline: FeatureExtractionPipeline | null = null
  private modelName: string
  private isInitialized: boolean = false
  private logger: Logger
  private cache: Map<string, number[]>
  private maxCacheSize: number

  constructor(
    logger: Logger,
    modelName: string = 'Xenova/all-MiniLM-L6-v2',
    maxCacheSize: number = 1000
  ) {
    this.modelName = modelName
    this.logger = logger.child({ component: 'embedding-service' })
    this.cache = new Map()
    this.maxCacheSize = maxCacheSize
  }

  /**
   * Initialize the embedding pipeline
   * Downloads model on first run, then uses cache
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return
    }

    try {
      this.logger.info({ model: this.modelName }, 'Loading embedding model...')

      // Load the feature extraction pipeline
      this.embeddingPipeline = await pipeline('feature-extraction', this.modelName)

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
    const cached = this.cache.get(cacheKey)
    if (cached) {
      this.logger.debug({ cacheKey }, 'Embedding cache hit')
      return cached
    }

    try {
      const startTime = Date.now()

      // Preprocess text
      const preprocessed = this.preprocessText(text)

      // Generate embedding
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const output = await (this.embeddingPipeline as any)(preprocessed, {
        pooling: 'mean',
        normalize: true
      })

      // Extract embedding vector from tensor
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const embedding = Array.from((output as any).data as Float32Array)

      const duration = Date.now() - startTime
      this.logger.debug(
        { textLength: text.length, duration, dimensions: embedding.length },
        'Embedding generated'
      )

      // Cache the result (with LRU eviction)
      this.addToCache(cacheKey, embedding)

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
      const batchResults = await Promise.all(batch.map((text) => this.generateEmbedding(text)))
      results.push(...batchResults)

      this.logger.debug(
        { progress: `${Math.min(i + batchSize, texts.length)}/${texts.length}` },
        'Batch embedding progress'
      )
    }

    return results
  }

  /**
   * Preprocess text before embedding
   */
  private preprocessText(text: string): string {
    // Remove excessive whitespace
    let processed = text.replace(/\s+/g, ' ').trim()

    // Truncate to max length (256 tokens ~ 1024 chars)
    if (processed.length > 1024) {
      processed = processed.slice(0, 1024)
      this.logger.debug('Text truncated to 1024 characters')
    }

    return processed
  }

  /**
   * Generate cache key from text
   * Uses a simple hash for fast lookup
   */
  private getCacheKey(text: string): string {
    let hash = 0
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return hash.toString()
  }

  /**
   * Add embedding to cache with LRU eviction
   */
  private addToCache(key: string, embedding: number[]): void {
    // Simple LRU: if at max size, delete oldest entry
    if (this.cache.size >= this.maxCacheSize) {
      const firstKey = this.cache.keys().next().value
      if (firstKey) {
        this.cache.delete(firstKey)
      }
    }
    this.cache.set(key, embedding)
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
  getCacheStats(): EmbeddingCacheStats {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }

  /**
   * Check if service is initialized
   */
  isReady(): boolean {
    return this.isInitialized
  }

  /**
   * Calculate cosine similarity between two embeddings
   * Static method for external use
   */
  static cosineSimilarity(a: number[], b: number[]): number {
    return cosineSimilarity(a, b)
  }

  /**
   * Get the model name
   */
  getModelName(): string {
    return this.modelName
  }

  /**
   * Get expected embedding dimensions
   */
  getEmbeddingDimensions(): number {
    return 384 // all-MiniLM-L6-v2 outputs 384 dimensions
  }
}
