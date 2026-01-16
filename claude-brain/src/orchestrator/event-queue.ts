/**
 * EventQueue - Priority-based event queue with retry support
 */

import type { Logger } from 'pino'
import type { Event, EventQueueItem, QueueStatus, EventPriority } from './types'

const PRIORITY_ORDER: Record<EventPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3
}

export class EventQueue {
  private queue: EventQueueItem[]
  private processing: boolean = false
  private logger: Logger

  constructor(logger: Logger) {
    this.logger = logger.child({ component: 'event-queue' })
    this.queue = []
  }

  /**
   * Add event to queue with priority ordering
   */
  enqueue(event: Event, maxRetries: number = 3): void {
    const item: EventQueueItem = {
      event,
      retries: 0,
      maxRetries
    }

    // Insert based on priority
    const insertIndex = this.queue.findIndex(
      i => PRIORITY_ORDER[i.event.priority] > PRIORITY_ORDER[event.priority]
    )

    if (insertIndex === -1) {
      this.queue.push(item)
    } else {
      this.queue.splice(insertIndex, 0, item)
    }

    this.logger.debug(
      { eventId: event.id, priority: event.priority, queueSize: this.queue.length },
      'Event enqueued'
    )
  }

  /**
   * Get next ready event from queue
   */
  dequeue(): EventQueueItem | undefined {
    // Filter out items scheduled for future
    const now = new Date()
    const readyIndex = this.queue.findIndex(
      item => !item.scheduledFor || item.scheduledFor <= now
    )

    if (readyIndex === -1) {
      return undefined
    }

    return this.queue.splice(readyIndex, 1)[0]
  }

  /**
   * Peek at next event without removing it
   */
  peek(): EventQueueItem | undefined {
    const now = new Date()
    return this.queue.find(item => !item.scheduledFor || item.scheduledFor <= now)
  }

  /**
   * Reschedule failed event with exponential backoff
   */
  reschedule(item: EventQueueItem, delayMs: number): boolean {
    item.retries++
    item.scheduledFor = new Date(Date.now() + delayMs)

    if (item.retries < item.maxRetries) {
      // Add back to queue (at end, will be sorted by time)
      this.queue.push(item)
      this.logger.info(
        { eventId: item.event.id, retries: item.retries, delayMs },
        'Event rescheduled'
      )
      return true
    } else {
      this.logger.error(
        { eventId: item.event.id, retries: item.retries },
        'Event exceeded max retries'
      )
      return false
    }
  }

  /**
   * Get queue size
   */
  size(): number {
    return this.queue.length
  }

  /**
   * Get count of ready (not scheduled) items
   */
  readyCount(): number {
    const now = new Date()
    return this.queue.filter(item => !item.scheduledFor || item.scheduledFor <= now).length
  }

  /**
   * Check if queue is empty
   */
  isEmpty(): boolean {
    return this.queue.length === 0
  }

  /**
   * Clear queue
   */
  clear(): void {
    const previousSize = this.queue.length
    this.queue = []
    this.logger.debug({ previousSize }, 'Queue cleared')
  }

  /**
   * Set processing state
   */
  setProcessing(value: boolean): void {
    this.processing = value
  }

  /**
   * Check if currently processing
   */
  isProcessing(): boolean {
    return this.processing
  }

  /**
   * Get queue status
   */
  getStatus(): QueueStatus {
    return {
      size: this.queue.length,
      processing: this.processing,
      events: this.queue.map(item => ({
        id: item.event.id,
        type: item.event.type,
        priority: item.event.priority,
        retries: item.retries,
        scheduledFor: item.scheduledFor
      }))
    }
  }

  /**
   * Get events by type
   */
  getEventsByType(type: Event['type']): EventQueueItem[] {
    return this.queue.filter(item => item.event.type === type)
  }

  /**
   * Remove events matching a predicate
   */
  removeWhere(predicate: (item: EventQueueItem) => boolean): number {
    const initialLength = this.queue.length
    this.queue = this.queue.filter(item => !predicate(item))
    const removed = initialLength - this.queue.length

    if (removed > 0) {
      this.logger.debug({ removed }, 'Events removed from queue')
    }

    return removed
  }
}
