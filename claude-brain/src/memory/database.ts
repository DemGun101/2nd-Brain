/**
 * Database Connection Manager
 * Phase 3: Memory and Embedding System
 *
 * Manages SQLite database connection for memory storage
 */

import { Database } from 'bun:sqlite'
import path from 'node:path'
import fs from 'node:fs/promises'
import type { Logger } from 'pino'
import { MEMORY_SCHEMA } from './schema'
import type { DatabaseStats } from './types'

export class MemoryDatabase {
  private db: Database | null = null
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

      // Enable foreign keys
      this.db.run('PRAGMA foreign_keys = ON')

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
      this.db = null
      this.logger.info('Database closed')
    }
  }

  /**
   * Get database statistics
   */
  getStats(): DatabaseStats {
    if (!this.db) {
      throw new Error('Database not initialized')
    }

    const memoriesCount = this.db.query('SELECT COUNT(*) as count FROM memories').get() as {
      count: number
    }
    const decisionsCount = this.db.query('SELECT COUNT(*) as count FROM decisions').get() as {
      count: number
    }
    const dbSize = this.db
      .query(
        'SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()'
      )
      .get() as { size: number }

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
      if (!this.db) {
        return false
      }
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
      if (!this.db) {
        throw new Error('Database not initialized')
      }
      this.db.run('VACUUM')
      this.logger.info('Database vacuumed')
    } catch (error) {
      this.logger.error({ error }, 'Failed to vacuum database')
      throw error
    }
  }

  /**
   * Begin a transaction
   */
  beginTransaction(): void {
    if (!this.db) {
      throw new Error('Database not initialized')
    }
    this.db.run('BEGIN TRANSACTION')
  }

  /**
   * Commit a transaction
   */
  commit(): void {
    if (!this.db) {
      throw new Error('Database not initialized')
    }
    this.db.run('COMMIT')
  }

  /**
   * Rollback a transaction
   */
  rollback(): void {
    if (!this.db) {
      throw new Error('Database not initialized')
    }
    this.db.run('ROLLBACK')
  }

  /**
   * Check if database is initialized
   */
  isInitialized(): boolean {
    return this.db !== null
  }
}
