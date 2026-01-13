/**
 * Memory Store - CRUD Operations
 * Phase 3: Memory and Embedding System
 *
 * Handles storing and retrieving memories with embeddings
 */

import { randomUUID } from 'crypto'
import type { Database } from 'bun:sqlite'
import type { Logger } from 'pino'
import type {
  Memory,
  Decision,
  StoreMemoryInput,
  StoreDecisionInput,
  MemoryRow,
  DecisionRow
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

      const row = stmt.get(id) as MemoryRow | null

      if (!row) {
        return null
      }

      return this.rowToMemory(row)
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

      const row = stmt.get(id) as DecisionRow | null

      if (!row) {
        return null
      }

      return this.rowToDecision(row)
    } catch (error) {
      this.logger.error({ error, id }, 'Failed to get decision')
      return null
    }
  }

  /**
   * Get decision by memory ID
   */
  getDecisionByMemoryId(memoryId: string): Decision | null {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM decisions WHERE memory_id = ?
      `)

      const row = stmt.get(memoryId) as DecisionRow | null

      if (!row) {
        return null
      }

      return this.rowToDecision(row)
    } catch (error) {
      this.logger.error({ error, memoryId }, 'Failed to get decision by memory ID')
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

      stmt.run(content, embeddingToBuffer(embedding), new Date().toISOString(), id)

      this.logger.info({ id }, 'Memory updated')
    } catch (error) {
      this.logger.error({ error, id }, 'Failed to update memory')
      throw error
    }
  }

  /**
   * Update decision outcome
   */
  updateDecisionOutcome(id: string, outcome: string): void {
    try {
      const stmt = this.db.prepare(`
        UPDATE decisions
        SET outcome = ?
        WHERE id = ?
      `)

      stmt.run(outcome, id)

      this.logger.info({ id }, 'Decision outcome updated')
    } catch (error) {
      this.logger.error({ error, id }, 'Failed to update decision outcome')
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

      const rows = stmt.all(project) as MemoryRow[]

      return rows.map((row) => this.rowToMemory(row))
    } catch (error) {
      this.logger.error({ error, project }, 'Failed to get project memories')
      return []
    }
  }

  /**
   * Get all decisions for a project
   */
  getProjectDecisions(project: string): Decision[] {
    try {
      const stmt = this.db.prepare(`
        SELECT d.* FROM decisions d
        JOIN memories m ON d.memory_id = m.id
        WHERE m.project = ?
        ORDER BY m.created_at DESC
      `)

      const rows = stmt.all(project) as DecisionRow[]

      return rows.map((row) => this.rowToDecision(row))
    } catch (error) {
      this.logger.error({ error, project }, 'Failed to get project decisions')
      return []
    }
  }

  /**
   * Get memory count by project
   */
  getMemoryCount(project?: string): number {
    try {
      let query = 'SELECT COUNT(*) as count FROM memories'
      const params: string[] = []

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

  /**
   * Get all unique project names
   */
  getProjects(): string[] {
    try {
      const stmt = this.db.prepare(`
        SELECT DISTINCT project FROM memories ORDER BY project
      `)

      const rows = stmt.all() as Array<{ project: string }>

      return rows.map((row) => row.project)
    } catch (error) {
      this.logger.error({ error }, 'Failed to get projects')
      return []
    }
  }

  /**
   * Convert database row to Memory object
   */
  private rowToMemory(row: MemoryRow): Memory {
    return {
      id: row.id,
      project: row.project,
      content: row.content,
      embedding: bufferToEmbedding(row.embedding),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined
    }
  }

  /**
   * Convert database row to Decision object
   */
  private rowToDecision(row: DecisionRow): Decision {
    return {
      id: row.id,
      memoryId: row.memory_id,
      context: row.context,
      decision: row.decision,
      reasoning: row.reasoning,
      alternatives: row.alternatives || undefined,
      outcome: row.outcome || undefined,
      tags: row.tags ? JSON.parse(row.tags) : undefined
    }
  }
}
