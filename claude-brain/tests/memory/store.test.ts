/**
 * Memory Store Tests
 */

import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { MemoryDatabase } from '@/memory/database'
import { EmbeddingService } from '@/memory/embeddings'
import { MemoryStore } from '@/memory/store'
import { createLogger } from '@/utils/logger'
import fs from 'node:fs/promises'
import path from 'node:path'
import type { Logger } from 'pino'

describe('MemoryStore', () => {
  let db: MemoryDatabase
  let embeddings: EmbeddingService
  let store: MemoryStore
  let logger: Logger
  const testDbPath = path.join(__dirname, '../fixtures/test-store.db')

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
  }, 120000) // 2 minute timeout for model download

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

  describe('storeMemory', () => {
    test('should store a memory', async () => {
      const id = await store.storeMemory({
        project: 'test-project',
        content: 'This is a test memory about TypeScript development.'
      })

      expect(id).toBeDefined()
      expect(typeof id).toBe('string')
    })

    test('should store memory with metadata', async () => {
      const id = await store.storeMemory({
        project: 'test-project',
        content: 'Memory with metadata',
        metadata: { type: 'test', priority: 'high' }
      })

      const memory = store.getMemory(id)
      expect(memory?.metadata).toEqual({ type: 'test', priority: 'high' })
    })
  })

  describe('storeDecision', () => {
    test('should store a decision', async () => {
      const id = await store.storeDecision({
        project: 'test-project',
        context: 'Need to choose a database for the project',
        decision: 'Chose SQLite',
        reasoning: 'Simple, portable, no external dependencies',
        alternatives: 'PostgreSQL, MongoDB',
        tags: ['database', 'architecture']
      })

      expect(id).toBeDefined()
      expect(typeof id).toBe('string')
    })

    test('should store decision without optional fields', async () => {
      const id = await store.storeDecision({
        project: 'test-project',
        context: 'Minimal decision context',
        decision: 'Made a choice',
        reasoning: 'Good reason'
      })

      const decision = store.getDecision(id)
      expect(decision).toBeDefined()
      expect(decision?.alternatives).toBeUndefined()
      expect(decision?.tags).toBeUndefined()
    })
  })

  describe('getMemory', () => {
    test('should retrieve memory by ID', async () => {
      const id = await store.storeMemory({
        project: 'test-project',
        content: 'Retrievable memory'
      })

      const memory = store.getMemory(id)

      expect(memory).toBeDefined()
      expect(memory?.id).toBe(id)
      expect(memory?.project).toBe('test-project')
      expect(memory?.content).toBe('Retrievable memory')
      expect(memory?.embedding.length).toBe(384)
      expect(memory?.createdAt).toBeInstanceOf(Date)
      expect(memory?.updatedAt).toBeInstanceOf(Date)
    })

    test('should return null for non-existent ID', () => {
      const memory = store.getMemory('non-existent-id')
      expect(memory).toBeNull()
    })
  })

  describe('getDecision', () => {
    test('should retrieve decision by ID', async () => {
      const id = await store.storeDecision({
        project: 'test-project',
        context: 'Decision context',
        decision: 'The decision',
        reasoning: 'The reasoning',
        tags: ['tag1', 'tag2']
      })

      const decision = store.getDecision(id)

      expect(decision).toBeDefined()
      expect(decision?.id).toBe(id)
      expect(decision?.context).toBe('Decision context')
      expect(decision?.decision).toBe('The decision')
      expect(decision?.reasoning).toBe('The reasoning')
      expect(decision?.tags).toEqual(['tag1', 'tag2'])
    })

    test('should return null for non-existent ID', () => {
      const decision = store.getDecision('non-existent-id')
      expect(decision).toBeNull()
    })
  })

  describe('updateMemory', () => {
    test('should update memory content', async () => {
      const id = await store.storeMemory({
        project: 'test-project',
        content: 'Original content'
      })

      await store.updateMemory(id, 'Updated content')

      const memory = store.getMemory(id)
      expect(memory?.content).toBe('Updated content')
    })

    test('should regenerate embedding on update', async () => {
      const id = await store.storeMemory({
        project: 'test-project',
        content: 'Content about apples'
      })

      const originalMemory = store.getMemory(id)
      const originalEmbedding = [...(originalMemory?.embedding || [])]

      await store.updateMemory(id, 'Content about oranges')

      const updatedMemory = store.getMemory(id)
      expect(updatedMemory?.embedding).not.toEqual(originalEmbedding)
    })
  })

  describe('updateDecisionOutcome', () => {
    test('should update decision outcome', async () => {
      const id = await store.storeDecision({
        project: 'test-project',
        context: 'Context',
        decision: 'Decision',
        reasoning: 'Reasoning'
      })

      store.updateDecisionOutcome(id, 'The outcome was successful')

      const decision = store.getDecision(id)
      expect(decision?.outcome).toBe('The outcome was successful')
    })
  })

  describe('deleteMemory', () => {
    test('should delete memory', async () => {
      const id = await store.storeMemory({
        project: 'test-project',
        content: 'Memory to delete'
      })

      store.deleteMemory(id)

      const memory = store.getMemory(id)
      expect(memory).toBeNull()
    })

    test('should cascade delete to decisions', async () => {
      const decisionId = await store.storeDecision({
        project: 'test-project',
        context: 'Context',
        decision: 'Decision',
        reasoning: 'Reasoning'
      })

      const decision = store.getDecision(decisionId)
      const memoryId = decision?.memoryId

      store.deleteMemory(memoryId!)

      const deletedDecision = store.getDecision(decisionId)
      expect(deletedDecision).toBeNull()
    })
  })

  describe('getProjectMemories', () => {
    test('should get all memories for a project', async () => {
      // Store some memories for a specific project
      await store.storeMemory({
        project: 'project-a',
        content: 'Memory 1 for project A'
      })
      await store.storeMemory({
        project: 'project-a',
        content: 'Memory 2 for project A'
      })
      await store.storeMemory({
        project: 'project-b',
        content: 'Memory for project B'
      })

      const memories = store.getProjectMemories('project-a')

      expect(memories.length).toBe(2)
      expect(memories.every((m) => m.project === 'project-a')).toBe(true)
    })

    test('should return empty array for non-existent project', () => {
      const memories = store.getProjectMemories('non-existent-project')
      expect(memories).toEqual([])
    })
  })

  describe('getProjectDecisions', () => {
    test('should get all decisions for a project', async () => {
      await store.storeDecision({
        project: 'decision-project',
        context: 'Context 1',
        decision: 'Decision 1',
        reasoning: 'Reasoning 1'
      })
      await store.storeDecision({
        project: 'decision-project',
        context: 'Context 2',
        decision: 'Decision 2',
        reasoning: 'Reasoning 2'
      })

      const decisions = store.getProjectDecisions('decision-project')

      expect(decisions.length).toBe(2)
    })
  })

  describe('getMemoryCount', () => {
    test('should count all memories', () => {
      const count = store.getMemoryCount()
      expect(count).toBeGreaterThan(0)
    })

    test('should count memories by project', () => {
      const count = store.getMemoryCount('project-a')
      expect(count).toBe(2)
    })
  })

  describe('getProjects', () => {
    test('should get unique project names', () => {
      const projects = store.getProjects()

      expect(projects).toContain('test-project')
      expect(projects).toContain('project-a')
      expect(projects).toContain('project-b')
    })
  })
})
