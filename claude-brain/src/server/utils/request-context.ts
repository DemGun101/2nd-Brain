/**
 * Request Context
 * Utilities for tracking request context and timing
 */

import { randomUUID } from 'crypto'

/**
 * RequestContext tracks information about a single request
 */
export class RequestContext {
  /** Unique identifier for this request */
  readonly id: string

  /** Timestamp when request started */
  readonly startTime: number

  /** Name of the tool being called (if applicable) */
  readonly toolName?: string

  /** Additional metadata for this request */
  readonly metadata: Record<string, unknown>

  /**
   * Create a new RequestContext
   * @param toolName - Optional tool name for this request
   * @param metadata - Optional additional metadata
   */
  constructor(toolName?: string, metadata: Record<string, unknown> = {}) {
    this.id = randomUUID()
    this.startTime = Date.now()
    this.toolName = toolName
    this.metadata = metadata
  }

  /**
   * Get the duration since request started
   * @returns Duration in milliseconds
   */
  getDuration(): number {
    return Date.now() - this.startTime
  }

  /**
   * Get context information suitable for logging
   * @returns Object with request context for logs
   */
  toLogContext(): Record<string, unknown> {
    return {
      requestId: this.id,
      toolName: this.toolName,
      durationMs: this.getDuration(),
      ...this.metadata
    }
  }

  /**
   * Create a child context with additional metadata
   * @param additionalMetadata - Additional metadata to include
   * @returns New context object for logging
   */
  withMetadata(additionalMetadata: Record<string, unknown>): Record<string, unknown> {
    return {
      ...this.toLogContext(),
      ...additionalMetadata
    }
  }
}

/**
 * Timer for measuring operation duration
 */
export class Timer {
  private readonly startTime: number
  private endTime?: number

  constructor() {
    this.startTime = performance.now()
  }

  /**
   * Stop the timer
   * @returns Duration in milliseconds
   */
  stop(): number {
    this.endTime = performance.now()
    return this.getDuration()
  }

  /**
   * Get current duration (without stopping)
   * @returns Duration in milliseconds
   */
  getDuration(): number {
    const end = this.endTime ?? performance.now()
    return Math.round(end - this.startTime)
  }

  /**
   * Check if timer has been stopped
   * @returns true if stopped
   */
  isStopped(): boolean {
    return this.endTime !== undefined
  }
}

/**
 * Create a new timer
 * @returns Timer instance
 */
export function createTimer(): Timer {
  return new Timer()
}

/**
 * Generate a short request ID
 * @returns Short unique ID string
 */
export function generateShortId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}
