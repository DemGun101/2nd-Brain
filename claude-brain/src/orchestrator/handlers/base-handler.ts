/**
 * BaseHandler - Abstract base class for event handlers
 */

import type { Logger } from 'pino'
import type { Event, EventHandler, EventType, EventPriority } from '../types'

export abstract class BaseHandler implements EventHandler {
  abstract name: string
  abstract types: EventType[]
  abstract priority: EventPriority

  protected logger: Logger

  constructor(logger: Logger) {
    // Logger child will be created in subclasses after name is defined
    this.logger = logger
  }

  /**
   * Initialize logger with component name
   * Call this in subclass constructor after setting name
   */
  protected initLogger(logger: Logger): void {
    this.logger = logger.child({ component: this.name })
  }

  abstract handle(event: Event): Promise<void>

  /**
   * Log that we're handling an event
   */
  protected logHandling(event: Event): void {
    this.logger.info(
      { eventId: event.id, type: event.type },
      'Handling event'
    )
  }

  /**
   * Log a successful handling
   */
  protected logSuccess(event: Event, details?: Record<string, unknown>): void {
    this.logger.info(
      { eventId: event.id, type: event.type, ...details },
      'Event handled successfully'
    )
  }

  /**
   * Log a failed handling
   */
  protected logError(event: Event, error: unknown): void {
    this.logger.error(
      {
        eventId: event.id,
        type: event.type,
        error: error instanceof Error ? error.message : String(error)
      },
      'Event handling failed'
    )
  }

  /**
   * Check if the event should be handled based on file path
   */
  protected shouldHandleFile(filePath: string, patterns: string[]): boolean {
    return patterns.some(pattern => filePath.endsWith(pattern))
  }
}
