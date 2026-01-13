/**
 * Memory Database Tests
 */

import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { MemoryDatabase } from '@/memory/database'
import { createLogger } from '@/utils/logger'
import fs from 'node:fs/promises'
import path from 'node:path'

describe('MemoryDatabase', () => {
  let db: MemoryDatabase
  const testDbPath = path.join(__dirname, '../fixtures/test-memory.db')

  beforeAll(async () => {
    // Clean up any existing test database
    try {
      await fs.unlink(testDbPath)
    } catch {
      // File doesn't exist, ignore
    }

    const logger = createLogger('debug', './logs/test.log')
    db = new MemoryDatabase(testDbPath, logger)
  })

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

  describe('initialize', () => {
    test('should initialize database successfully', async () => {
      await db.initialize()

      expect(db.isInitialized()).toBe(true)
    })

    test('should create tables', async () => {
      const sqlite = db.getDb()

      // Check memories table exists
      const memoriesTable = sqlite
        .query("SELECT name FROM sqlite_master WHERE type='table' AND name='memories'")
        .get()
      expect(memoriesTable).toBeDefined()

      // Check decisions table exists
      const decisionsTable = sqlite
        .query("SELECT name FROM sqlite_master WHERE type='table' AND name='decisions'")
        .get()
      expect(decisionsTable).toBeDefined()
    })

    test('should enable WAL mode', async () => {
      const sqlite = db.getDb()
      const result = sqlite.query('PRAGMA journal_mode').get() as { journal_mode: string }

      expect(result.journal_mode.toLowerCase()).toBe('wal')
    })
  })

  describe('getDb', () => {
    test('should return database instance', () => {
      const sqlite = db.getDb()

      expect(sqlite).toBeDefined()
    })

    test('should throw if not initialized', async () => {
      const logger = createLogger('debug', './logs/test.log')
      const newDb = new MemoryDatabase('./nonexistent.db', logger)

      expect(() => newDb.getDb()).toThrow('Database not initialized')
    })
  })

  describe('getStats', () => {
    test('should return database statistics', () => {
      const stats = db.getStats()

      expect(stats.memories).toBe(0)
      expect(stats.decisions).toBe(0)
      expect(stats.sizeBytes).toBeGreaterThan(0)
      expect(stats.sizeMB).toBeDefined()
    })
  })

  describe('healthCheck', () => {
    test('should return true for healthy database', async () => {
      const isHealthy = await db.healthCheck()

      expect(isHealthy).toBe(true)
    })
  })

  describe('transactions', () => {
    test('should support transactions', () => {
      db.beginTransaction()

      const sqlite = db.getDb()
      sqlite.run(
        `INSERT INTO memories (id, project, content, embedding, created_at, updated_at)
         VALUES ('test-1', 'test', 'test content', X'00', datetime('now'), datetime('now'))`
      )

      db.rollback()

      const count = sqlite.query('SELECT COUNT(*) as count FROM memories').get() as {
        count: number
      }
      expect(count.count).toBe(0)
    })

    test('should commit transactions', () => {
      db.beginTransaction()

      const sqlite = db.getDb()
      sqlite.run(
        `INSERT INTO memories (id, project, content, embedding, created_at, updated_at)
         VALUES ('test-2', 'test', 'test content', X'00', datetime('now'), datetime('now'))`
      )

      db.commit()

      const count = sqlite.query('SELECT COUNT(*) as count FROM memories').get() as {
        count: number
      }
      expect(count.count).toBe(1)

      // Clean up
      sqlite.run("DELETE FROM memories WHERE id = 'test-2'")
    })
  })

  describe('vacuum', () => {
    test('should vacuum database without error', async () => {
      await expect(db.vacuum()).resolves.toBeUndefined()
    })
  })
})
