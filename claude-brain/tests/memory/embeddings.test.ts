/**
 * Embedding Service Tests
 *
 * Note: These tests require downloading the embedding model on first run.
 * Model is cached after first download.
 */

import { describe, test, expect, beforeAll } from 'bun:test'
import { EmbeddingService } from '@/memory/embeddings'
import { createLogger } from '@/utils/logger'
import type { Logger } from 'pino'

describe('EmbeddingService', () => {
  let service: EmbeddingService
  let logger: Logger

  beforeAll(async () => {
    logger = createLogger('debug', './logs/test.log')
    service = new EmbeddingService(logger)
    // Initialize once - this downloads the model if needed
    await service.initialize()
  }, 120000) // 2 minute timeout for model download

  describe('initialize', () => {
    test('should initialize successfully', () => {
      expect(service.isReady()).toBe(true)
    })

    test('should handle multiple initialize calls', async () => {
      // Should not throw
      await service.initialize()
      expect(service.isReady()).toBe(true)
    })
  })

  describe('generateEmbedding', () => {
    test('should generate embedding for text', async () => {
      const text = 'This is a test sentence for embedding generation.'
      const embedding = await service.generateEmbedding(text)

      expect(embedding).toBeDefined()
      expect(embedding.length).toBe(384) // all-MiniLM-L6-v2 dimensions
      expect(embedding.every((n) => typeof n === 'number')).toBe(true)
    })

    test('should generate different embeddings for different texts', async () => {
      const text1 = 'The quick brown fox jumps over the lazy dog.'
      const text2 = 'Machine learning is a subset of artificial intelligence.'

      const embedding1 = await service.generateEmbedding(text1)
      const embedding2 = await service.generateEmbedding(text2)

      // Embeddings should be different
      expect(embedding1).not.toEqual(embedding2)

      // Calculate similarity - should be relatively low
      const similarity = EmbeddingService.cosineSimilarity(embedding1, embedding2)
      expect(similarity).toBeLessThan(0.8)
    })

    test('should generate similar embeddings for similar texts', async () => {
      const text1 = 'I love programming in TypeScript.'
      const text2 = 'TypeScript is my favorite programming language.'

      const embedding1 = await service.generateEmbedding(text1)
      const embedding2 = await service.generateEmbedding(text2)

      // Calculate similarity - should be relatively high
      const similarity = EmbeddingService.cosineSimilarity(embedding1, embedding2)
      expect(similarity).toBeGreaterThan(0.5)
    })

    test('should handle long text by truncating', async () => {
      const longText = 'A'.repeat(2000)
      const embedding = await service.generateEmbedding(longText)

      expect(embedding).toBeDefined()
      expect(embedding.length).toBe(384)
    })

    test('should handle empty text', async () => {
      const embedding = await service.generateEmbedding('')

      expect(embedding).toBeDefined()
      expect(embedding.length).toBe(384)
    })
  })

  describe('generateEmbeddings', () => {
    test('should generate embeddings for multiple texts', async () => {
      const texts = ['First sentence.', 'Second sentence.', 'Third sentence.']

      const embeddings = await service.generateEmbeddings(texts)

      expect(embeddings.length).toBe(3)
      expect(embeddings.every((e) => e.length === 384)).toBe(true)
    })

    test('should batch process large arrays', async () => {
      const texts = Array.from({ length: 15 }, (_, i) => `Sentence number ${i + 1}`)

      const embeddings = await service.generateEmbeddings(texts)

      expect(embeddings.length).toBe(15)
    })
  })

  describe('caching', () => {
    test('should cache embeddings', async () => {
      // Clear cache first
      service.clearCache()

      const text = 'Cached test sentence'

      // First call
      await service.generateEmbedding(text)

      // Check cache
      const stats = service.getCacheStats()
      expect(stats.size).toBeGreaterThan(0)
    })

    test('should return cached embedding', async () => {
      service.clearCache()
      const text = 'Another cached sentence'

      // First call - generates embedding
      const embedding1 = await service.generateEmbedding(text)

      // Second call - should use cache
      const embedding2 = await service.generateEmbedding(text)

      expect(embedding1).toEqual(embedding2)
    })

    test('should clear cache', () => {
      service.clearCache()
      const stats = service.getCacheStats()

      expect(stats.size).toBe(0)
    })
  })

  describe('cosineSimilarity', () => {
    test('should calculate cosine similarity correctly', () => {
      const a = [1, 0, 0]
      const b = [1, 0, 0]
      const c = [0, 1, 0]

      const simAB = EmbeddingService.cosineSimilarity(a, b)
      const simAC = EmbeddingService.cosineSimilarity(a, c)

      expect(simAB).toBeCloseTo(1.0)
      expect(simAC).toBeCloseTo(0.0)
    })

    test('should throw on dimension mismatch', () => {
      const a = [1, 2]
      const b = [1, 2, 3]

      expect(() => EmbeddingService.cosineSimilarity(a, b)).toThrow()
    })
  })

  describe('metadata', () => {
    test('should return correct model name', () => {
      expect(service.getModelName()).toBe('Xenova/all-MiniLM-L6-v2')
    })

    test('should return correct embedding dimensions', () => {
      expect(service.getEmbeddingDimensions()).toBe(384)
    })
  })
})
