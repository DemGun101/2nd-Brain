/**
 * EventQueue Tests
 */

import { describe, test, expect, beforeEach } from 'bun:test'
import { EventQueue } from '@/orchestrator/event-queue'
import { createLogger } from '@/utils/logger'
import type { Logger } from 'pino'
import type { Event } from '@/orchestrator/types'

function createTestEvent(
  type: Event['type'],
  priority: Event['priority'] = 'normal'
): Event {
  return {
    id: Math.random().toString(36).slice(2),
    type,
    priority,
    timestamp: new Date(),
    payload: { test: true },
    source: 'test'
  }
}

describe('EventQueue', () => {
  let queue: EventQueue
  let logger: Logger

  beforeEach(() => {
    logger = createLogger('debug', './logs/test.log')
    queue = new EventQueue(logger)
  })

  describe('enqueue', () => {
    test('should add events to queue', () => {
      const event = createTestEvent('file:created')

      queue.enqueue(event)

      expect(queue.size()).toBe(1)
      expect(queue.isEmpty()).toBe(false)
    })

    test('should order by priority', () => {
      const lowEvent = createTestEvent('file:created', 'low')
      const highEvent = createTestEvent('file:modified', 'high')
      const urgentEvent = createTestEvent('file:deleted', 'urgent')
      const normalEvent = createTestEvent('task:created', 'normal')

      queue.enqueue(lowEvent)
      queue.enqueue(normalEvent)
      queue.enqueue(highEvent)
      queue.enqueue(urgentEvent)

      expect(queue.size()).toBe(4)

      const first = queue.dequeue()
      expect(first?.event.priority).toBe('urgent')

      const second = queue.dequeue()
      expect(second?.event.priority).toBe('high')

      const third = queue.dequeue()
      expect(third?.event.priority).toBe('normal')

      const fourth = queue.dequeue()
      expect(fourth?.event.priority).toBe('low')
    })
  })

  describe('dequeue', () => {
    test('should return undefined for empty queue', () => {
      expect(queue.dequeue()).toBeUndefined()
    })

    test('should return and remove event from queue', () => {
      const event = createTestEvent('file:created')
      queue.enqueue(event)

      const item = queue.dequeue()

      expect(item).toBeDefined()
      expect(item?.event.id).toBe(event.id)
      expect(queue.isEmpty()).toBe(true)
    })

    test('should skip scheduled events not yet due', () => {
      const event1 = createTestEvent('file:created')
      const event2 = createTestEvent('file:modified')

      queue.enqueue(event1)
      queue.enqueue(event2)

      // Schedule first event for future
      const item1 = queue.dequeue()
      if (item1) {
        queue.reschedule(item1, 60000) // 1 minute in future
      }

      // Should get the second event instead
      const item2 = queue.dequeue()
      expect(item2?.event.id).toBe(event2.id)
    })
  })

  describe('peek', () => {
    test('should return next event without removing', () => {
      const event = createTestEvent('file:created')
      queue.enqueue(event)

      const peeked = queue.peek()

      expect(peeked?.event.id).toBe(event.id)
      expect(queue.size()).toBe(1) // Still in queue
    })
  })

  describe('reschedule', () => {
    test('should reschedule event with delay', () => {
      const event = createTestEvent('file:created')
      queue.enqueue(event)

      const item = queue.dequeue()
      expect(item).toBeDefined()

      if (item) {
        const rescheduled = queue.reschedule(item, 1000)
        expect(rescheduled).toBe(true)
        expect(item.retries).toBe(1)
        expect(item.scheduledFor).toBeInstanceOf(Date)
      }
    })

    test('should fail when max retries exceeded', () => {
      const event = createTestEvent('file:created')
      queue.enqueue(event, 2) // Max 2 retries

      let item = queue.dequeue()

      // First reschedule
      queue.reschedule(item!, 0)
      item = queue.dequeue()

      // Second reschedule (should still work)
      const result = queue.reschedule(item!, 0)
      expect(result).toBe(false) // At max retries now
    })
  })

  describe('readyCount', () => {
    test('should count only ready events', async () => {
      const event1 = createTestEvent('file:created')
      const event2 = createTestEvent('file:modified')

      queue.enqueue(event1)
      queue.enqueue(event2)

      expect(queue.readyCount()).toBe(2)

      // Dequeue and reschedule one for future
      const item = queue.dequeue()
      if (item) {
        queue.reschedule(item, 60000)
      }

      expect(queue.readyCount()).toBe(1) // Only one ready now
    })
  })

  describe('clear', () => {
    test('should clear all events', () => {
      queue.enqueue(createTestEvent('file:created'))
      queue.enqueue(createTestEvent('file:modified'))
      queue.enqueue(createTestEvent('task:created'))

      expect(queue.size()).toBe(3)

      queue.clear()

      expect(queue.size()).toBe(0)
      expect(queue.isEmpty()).toBe(true)
    })
  })

  describe('getStatus', () => {
    test('should return queue status', () => {
      const event = createTestEvent('file:created', 'high')
      queue.enqueue(event)

      const status = queue.getStatus()

      expect(status.size).toBe(1)
      expect(status.processing).toBe(false)
      expect(status.events.length).toBe(1)
      expect(status.events[0].id).toBe(event.id)
      expect(status.events[0].priority).toBe('high')
    })
  })

  describe('getEventsByType', () => {
    test('should filter events by type', () => {
      queue.enqueue(createTestEvent('file:created'))
      queue.enqueue(createTestEvent('file:modified'))
      queue.enqueue(createTestEvent('file:created'))
      queue.enqueue(createTestEvent('task:created'))

      const fileCreatedEvents = queue.getEventsByType('file:created')

      expect(fileCreatedEvents.length).toBe(2)
    })
  })

  describe('removeWhere', () => {
    test('should remove events matching predicate', () => {
      queue.enqueue(createTestEvent('file:created'))
      queue.enqueue(createTestEvent('file:modified'))
      queue.enqueue(createTestEvent('file:created'))

      const removed = queue.removeWhere(item => item.event.type === 'file:created')

      expect(removed).toBe(2)
      expect(queue.size()).toBe(1)
    })
  })

  describe('processing state', () => {
    test('should track processing state', () => {
      expect(queue.isProcessing()).toBe(false)

      queue.setProcessing(true)
      expect(queue.isProcessing()).toBe(true)

      queue.setProcessing(false)
      expect(queue.isProcessing()).toBe(false)
    })
  })
})
