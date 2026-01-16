/**
 * StatusChangeHandler - Detects status changes in project files
 */

import type { Logger } from 'pino'
import type { Event, EventType, EventPriority } from '../types'
import type { VaultReader } from '@/vault'
import { BaseHandler } from './base-handler'
import type { EventBus } from '../event-emitter'

export interface StatusChange {
  filePath: string
  previousStatus: string
  currentStatus: string
  project?: string
}

export class StatusChangeHandler extends BaseHandler {
  name = 'status-change-handler'
  types: EventType[] = ['file:modified']
  priority: EventPriority = 'normal'

  private vaultReader: VaultReader
  private previousStatuses: Map<string, string>
  private eventBus: EventBus | null = null

  constructor(logger: Logger, vaultReader: VaultReader) {
    super(logger)
    this.initLogger(logger)
    this.vaultReader = vaultReader
    this.previousStatuses = new Map()
  }

  /**
   * Set the event bus for emitting status change events
   */
  setEventBus(eventBus: EventBus): void {
    this.eventBus = eventBus
  }

  async handle(event: Event): Promise<void> {
    this.logHandling(event)

    const filePath = event.payload.path as string

    try {
      // Read file and check for status changes
      const file = await this.vaultReader.readMarkdownFile(filePath, false)
      const currentStatus = file.frontmatter.status as string | undefined

      if (!currentStatus) {
        return
      }

      const previousStatus = this.previousStatuses.get(filePath)

      if (previousStatus && previousStatus !== currentStatus) {
        const statusChange: StatusChange = {
          filePath,
          previousStatus,
          currentStatus,
          project: file.frontmatter.project as string | undefined
        }

        this.logger.info(
          { filePath, from: previousStatus, to: currentStatus },
          'Status changed'
        )

        // Emit status change event if event bus is available
        if (this.eventBus) {
          this.eventBus.emitEvent(
            'project:updated',
            {
              statusChange,
              filePath,
              project: file.frontmatter.project
            },
            this.name
          )
        }

        this.logSuccess(event, { from: previousStatus, to: currentStatus })
      }

      // Update cached status
      this.previousStatuses.set(filePath, currentStatus)
    } catch (error) {
      this.logError(event, error)
    }
  }

  /**
   * Initialize status tracking for a file
   */
  async initializeStatus(filePath: string): Promise<void> {
    try {
      const file = await this.vaultReader.readMarkdownFile(filePath, false)
      const status = file.frontmatter.status as string | undefined

      if (status) {
        this.previousStatuses.set(filePath, status)
        this.logger.debug({ filePath, status }, 'Status initialized')
      }
    } catch (error) {
      this.logger.warn({ filePath, error }, 'Failed to initialize status')
    }
  }

  /**
   * Get cached status for a file
   */
  getCachedStatus(filePath: string): string | undefined {
    return this.previousStatuses.get(filePath)
  }

  /**
   * Clear status cache
   */
  clearStatusCache(): void {
    this.previousStatuses.clear()
    this.logger.debug('Status cache cleared')
  }

  /**
   * Get all tracked file paths
   */
  getTrackedFiles(): string[] {
    return Array.from(this.previousStatuses.keys())
  }
}
