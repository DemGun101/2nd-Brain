/**
 * ContextUpdateHandler - Handles context.md file changes and cache invalidation
 */

import type { Logger } from 'pino'
import type { Event, EventType, EventPriority } from '../types'
import type { VaultReader } from '@/vault'
import { BaseHandler } from './base-handler'
import type { EventBus } from '../event-emitter'

export class ContextUpdateHandler extends BaseHandler {
  name = 'context-update-handler'
  types: EventType[] = ['file:modified']
  priority: EventPriority = 'low'

  private vaultReader: VaultReader
  private eventBus: EventBus | null = null

  constructor(logger: Logger, vaultReader: VaultReader) {
    super(logger)
    this.initLogger(logger)
    this.vaultReader = vaultReader
  }

  /**
   * Set the event bus for emitting context events
   */
  setEventBus(eventBus: EventBus): void {
    this.eventBus = eventBus
  }

  async handle(event: Event): Promise<void> {
    this.logHandling(event)

    const filePath = event.payload.path as string

    // Only process context.md files
    if (!this.shouldHandleFile(filePath, ['context.md'])) {
      return
    }

    try {
      // Invalidate cache for this file
      this.vaultReader.invalidateCache(filePath)

      this.logger.info(
        { filePath },
        'Project context updated, cache invalidated'
      )

      // Emit context update event if event bus is available
      if (this.eventBus) {
        // Try to extract project name from path
        const projectMatch = filePath.match(/Projects[\/\\]([^\/\\]+)[\/\\]/)
        const project = projectMatch ? projectMatch[1] : undefined

        this.eventBus.emitEvent(
          'project:updated',
          {
            type: 'context-update',
            filePath,
            project
          },
          this.name
        )
      }

      this.logSuccess(event, { filePath })
    } catch (error) {
      this.logError(event, error)
    }
  }
}
