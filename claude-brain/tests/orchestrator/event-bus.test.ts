/**
 * EventBus Tests
 */

import { describe, test, expect, beforeEach } from 'bun:test'
import { EventBus } from '@/orchestrator/event-emitter'
import { createLogger } from '@/utils/logger'
import type { Logger } from 'pino'
import type { Event, EventHandler } from '@/orchestrator/types'

describe('EventBus', () => {
  let eventBus: EventBus
  let logger: Logger

  beforeEach(() => {
    logger = createLogger('debug', './logs/test.log')
    eventBus = new EventBus(logger)
  })

  describe('registerHandler', () => {
    test('should register a handler', () => {
      const handler: EventHandler = {
        name: 'test-handler',
        types: ['file:created'],
        priority: 'normal',
        handle: async () => {}
      }

      eventBus.registerHandler(handler)

      expect(eventBus.hasHandler('test-handler')).toBe(true)
      expect(eventBus.getHandlerNames()).toContain('test-handler')
    })

    test('should register handler for multiple event types', () => {
      const handler: EventHandler = {
        name: 'multi-handler',
        types: ['file:created', 'file:modified', 'file:deleted'],
        priority: 'high',
        handle: async () => {}
      }

      eventBus.registerHandler(handler)

      expect(eventBus.hasHandler('multi-handler')).toBe(true)
    })
  })

  describe('unregisterHandler', () => {
    test('should unregister a handler', () => {
      const handler: EventHandler = {
        name: 'removable-handler',
        types: ['file:created'],
        priority: 'normal',
        handle: async () => {}
      }

      eventBus.registerHandler(handler)
      expect(eventBus.hasHandler('removable-handler')).toBe(true)

      eventBus.unregisterHandler('removable-handler')
      expect(eventBus.hasHandler('removable-handler')).toBe(false)
    })
  })

  describe('emitEvent', () => {
    test('should emit and receive events', async () => {
      let received = false
      let receivedEvent: Event | null = null

      eventBus.registerHandler({
        name: 'receiver-handler',
        types: ['file:created'],
        priority: 'normal',
        handle: async (event) => {
          received = true
          receivedEvent = event
        }
      })

      eventBus.emitEvent('file:created', { path: '/test' }, 'test', 'normal')

      // Wait for async handler
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(received).toBe(true)
      expect(receivedEvent).not.toBeNull()
      expect(receivedEvent?.type).toBe('file:created')
      expect(receivedEvent?.payload.path).toBe('/test')
      expect(receivedEvent?.source).toBe('test')
    })

    test('should return the emitted event', () => {
      const event = eventBus.emitEvent(
        'task:created',
        { task: 'test' },
        'test',
        'high'
      )

      expect(event).toBeDefined()
      expect(event.id).toBeDefined()
      expect(event.type).toBe('task:created')
      expect(event.priority).toBe('high')
      expect(event.source).toBe('test')
      expect(event.timestamp).toBeInstanceOf(Date)
    })

    test('should use default priority when not specified', () => {
      const event = eventBus.emitEvent(
        'file:modified',
        { path: '/test' },
        'test'
      )

      expect(event.priority).toBe('normal')
    })
  })

  describe('getHistory', () => {
    test('should track event history', () => {
      eventBus.emitEvent('task:created', { task: 'test1' }, 'test', 'high')
      eventBus.emitEvent('task:updated', { task: 'test2' }, 'test', 'normal')
      eventBus.emitEvent('file:modified', { path: '/test' }, 'test', 'low')

      const history = eventBus.getHistory()

      expect(history.length).toBe(3)
    })

    test('should filter history by type', () => {
      eventBus.emitEvent('task:created', { task: 'test1' }, 'test', 'high')
      eventBus.emitEvent('task:updated', { task: 'test2' }, 'test', 'normal')
      eventBus.emitEvent('task:created', { task: 'test3' }, 'test', 'low')

      const history = eventBus.getHistory({ type: 'task:created' })

      expect(history.length).toBe(2)
      history.forEach(e => expect(e.type).toBe('task:created'))
    })

    test('should filter history by source', () => {
      eventBus.emitEvent('task:created', { task: 'test1' }, 'source1', 'high')
      eventBus.emitEvent('task:created', { task: 'test2' }, 'source2', 'normal')
      eventBus.emitEvent('task:created', { task: 'test3' }, 'source1', 'low')

      const history = eventBus.getHistory({ source: 'source1' })

      expect(history.length).toBe(2)
      history.forEach(e => expect(e.source).toBe('source1'))
    })

    test('should limit history results', () => {
      for (let i = 0; i < 10; i++) {
        eventBus.emitEvent('task:created', { task: `test${i}` }, 'test', 'normal')
      }

      const history = eventBus.getHistory({ limit: 5 })

      expect(history.length).toBe(5)
    })

    test('should filter history since a date', async () => {
      eventBus.emitEvent('task:created', { task: 'old' }, 'test', 'normal')

      await new Promise(resolve => setTimeout(resolve, 50))
      const since = new Date()
      await new Promise(resolve => setTimeout(resolve, 50))

      eventBus.emitEvent('task:created', { task: 'new' }, 'test', 'normal')

      const history = eventBus.getHistory({ since })

      expect(history.length).toBe(1)
      expect(history[0].payload.task).toBe('new')
    })
  })

  describe('clearHistory', () => {
    test('should clear event history', () => {
      eventBus.emitEvent('task:created', { task: 'test' }, 'test', 'normal')
      eventBus.emitEvent('task:updated', { task: 'test' }, 'test', 'normal')

      expect(eventBus.getHistory().length).toBe(2)

      eventBus.clearHistory()

      expect(eventBus.getHistory().length).toBe(0)
    })
  })

  describe('getStats', () => {
    test('should return correct statistics', () => {
      eventBus.registerHandler({
        name: 'handler1',
        types: ['file:created'],
        priority: 'normal',
        handle: async () => {}
      })

      eventBus.registerHandler({
        name: 'handler2',
        types: ['task:created'],
        priority: 'high',
        handle: async () => {}
      })

      eventBus.emitEvent('task:created', { task: 'test1' }, 'test', 'high')
      eventBus.emitEvent('task:created', { task: 'test2' }, 'test', 'normal')
      eventBus.emitEvent('file:modified', { path: '/test' }, 'test', 'low')

      const stats = eventBus.getStats()

      expect(stats.totalEvents).toBe(3)
      expect(stats.registeredHandlers).toBe(2)
      expect(stats.eventsByType['task:created']).toBe(2)
      expect(stats.eventsByType['file:modified']).toBe(1)
      expect(stats.oldestEvent).toBeInstanceOf(Date)
      expect(stats.newestEvent).toBeInstanceOf(Date)
    })
  })

  describe('error handling', () => {
    test('should handle handler errors gracefully', async () => {
      let errorEventEmitted = false

      eventBus.registerHandler({
        name: 'error-handler',
        types: ['file:created'],
        priority: 'normal',
        handle: async () => {
          throw new Error('Handler error')
        }
      })

      eventBus.registerHandler({
        name: 'error-listener',
        types: ['system:error'],
        priority: 'high',
        handle: async () => {
          errorEventEmitted = true
        }
      })

      eventBus.emitEvent('file:created', { path: '/test' }, 'test', 'normal')

      // Wait for async handlers
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(errorEventEmitted).toBe(true)
    })
  })

  describe('max history size', () => {
    test('should limit history size', () => {
      const smallBus = new EventBus(logger, 5) // Max 5 events

      for (let i = 0; i < 10; i++) {
        smallBus.emitEvent('task:created', { task: `test${i}` }, 'test', 'normal')
      }

      const history = smallBus.getHistory()

      expect(history.length).toBe(5)
      // Should have the most recent events
      expect(history[history.length - 1].payload.task).toBe('test9')
    })
  })
})
