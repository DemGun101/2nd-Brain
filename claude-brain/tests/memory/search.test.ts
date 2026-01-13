/**
 * Semantic Search Tests
 */

import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { MemoryDatabase } from '@/memory/database'
import { EmbeddingService } from '@/memory/embeddings'
import { MemoryStore } from '@/memory/store'
import { SemanticSearch } from '@/memory/search'
import { createLogger } from '@/utils/logger'
import fs from 'node:fs/promises'
import path from 'node:path'
import type { Logger } from 'pino'

describe('SemanticSearch', () => {
  let db: MemoryDatabase
  let embeddings: EmbeddingService
  let store: MemoryStore
  let search: SemanticSearch
  let logger: Logger
  const testDbPath = path.join(__dirname, '../fixtures/test-search.db')

  beforeAll(async () => {
    // Clean up any existing test database
    try {
      await fs.unlink(testDbPath)
    } catch {
      // File doesn't exist, ignore
    }

    logger = createLogger('debug', './logs/test.log')
    db = new MemoryDatabase(testDbPath, logger)
    embeddings = new EmbeddingService(logger)

    await db.initialize()
    await embeddings.initialize()

    store = new MemoryStore(db.getDb(), embeddings, logger)
    search = new SemanticSearch(db.getDb(), embeddings, logger)

    // Seed test data
    await store.storeMemory({
      project: 'search-test',
      content: 'TypeScript is a statically typed superset of JavaScript'
    })
    await store.storeMemory({
      project: 'search-test',
      content: 'React is a JavaScript library for building user interfaces'
    })
    await store.storeMemory({
      project: 'search-test',
      content: 'Node.js is a JavaScript runtime built on Chrome V8 engine'
    })
    await store.storeDecision({
      project: 'search-test',
      context: 'Need to choose a frontend framework',
      decision: 'Chose React',
      reasoning: 'Large ecosystem, team experience, good performance',
      tags: ['frontend', 'framework']
    })
    await store.storeDecision({
      project: 'search-test',
      context: 'Need to choose a backend framework',
      decision: 'Chose Express',
      reasoning: 'Simple, flexible, good middleware support',
      tags: ['backend', 'framework']
    })
  }, 120000)

  afterAll(async () => {
    db.close()
    // Clean up test database
    try {
      await fs.unlink(testDbPath)
      await fs.unlink(testDbPath + '-wal')
      await fs.unlink(testDbPath + '-shm')
    } catch {
      // Files don't exist, ignore
    }
  })

  describe('search', () => {
    test('should find similar memories', async () => {
      const results = await search.search('JavaScript programming', {
        limit: 5
      })

      expect(results.length).toBeGreaterThan(0)
      expect(results[0]!.similarity).toBeGreaterThan(0)
    })

    test('should filter by project', async () => {
      const results = await search.search('TypeScript', {
        project: 'search-test',
        limit: 10
      })

      expect(results.every((r) => r.memory.project === 'search-test')).toBe(true)
    })

    test('should respect limit parameter', async () => {
      const results = await search.search('JavaScript', {
        limit: 2
      })

      expect(results.length).toBeLessThanOrEqual(2)
    })

    test('should filter by minimum similarity', async () => {
      const results = await search.search('TypeScript programming', {
        minSimilarity: 0.5
      })

      expect(results.every((r) => r.similarity >= 0.5)).toBe(true)
    })

    test('should sort by similarity descending', async () => {
      const results = await search.search('React JavaScript', {
        limit: 10
      })

      for (let i = 1; i < results.length; i++) {
        expect(results[i]!.similarity).toBeLessThanOrEqual(results[i - 1]!.similarity)
      }
    })

    test('should include decision data when present', async () => {
      const results = await search.search('frontend framework choice', {
        project: 'search-test',
        limit: 10
      })

      const decisionsWithData = results.filter((r) => r.decision)
      expect(decisionsWithData.length).toBeGreaterThan(0)

      const frontendDecision = decisionsWithData.find(
        (r) => r.decision?.decision === 'Chose React'
      )
      expect(frontendDecision).toBeDefined()
      expect(frontendDecision?.decision?.reasoning).toContain('ecosystem')
    })
  })

  describe('findSimilarDecisions', () => {
    test('should find similar decisions', async () => {
      const results = await search.findSimilarDecisions(
        'Which framework should I use?',
        'search-test',
        5
      )

      expect(results.length).toBeGreaterThan(0)
      expect(results.every((r) => r.decision)).toBe(true)
    })

    test('should only return results with decisions', async () => {
      const results = await search.findSimilarDecisions('JavaScript runtime', 'search-test', 10)

      expect(results.every((r) => r.decision !== undefined)).toBe(true)
    })
  })

  describe('getRecommendations', () => {
    test('should get recommendations with high similarity threshold', async () => {
      const results = await search.getRecommendations(
        'building a frontend application with React',
        'search-test',
        3
      )

      // All results should have similarity >= 0.7
      expect(results.every((r) => r.similarity >= 0.7)).toBe(true)
    })
  })

  describe('findByTags', () => {
    test('should find memories by tags', async () => {
      const results = await search.findByTags(['frontend'], 'search-test', 10)

      expect(results.length).toBeGreaterThan(0)
      expect(results.some((r) => r.decision?.tags?.includes('frontend'))).toBe(true)
    })

    test('should find memories matching any tag', async () => {
      const results = await search.findByTags(['frontend', 'backend'], 'search-test', 10)

      expect(results.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('hybridSearch', () => {
    test('should combine semantic and text search', async () => {
      const results = await search.hybridSearch('TypeScript', {
        project: 'search-test',
        limit: 5
      })

      expect(results.length).toBeGreaterThan(0)
    })

    test('should boost results that match both semantic and text', async () => {
      // Store a memory that should match both
      await store.storeMemory({
        project: 'hybrid-test',
        content: 'TypeScript provides static typing for JavaScript'
      })

      const results = await search.hybridSearch('TypeScript JavaScript', {
        project: 'hybrid-test',
        limit: 5
      })

      // The exact text match should have high similarity
      expect(results[0]!.similarity).toBeGreaterThan(0.7)
    })
  })
})
