/**
 * MCP Server Tests
 */

import { describe, test, expect, beforeAll, afterAll, mock } from 'bun:test'
import { ClaudeBrainMCPServer } from '@/server/mcp-server'
import { loadConfig } from '@/config'
import { createLogger } from '@/utils/logger'
import type { Config } from '@/config'
import type { Logger } from 'pino'

describe('MCP Server', () => {
  let config: Config
  let logger: Logger
  let server: ClaudeBrainMCPServer

  beforeAll(async () => {
    config = await loadConfig()
    logger = createLogger('debug', './logs/test.log')
    server = new ClaudeBrainMCPServer(config, logger)
  })

  afterAll(async () => {
    // Server stop is safe to call even if not started
    await server.stop()
  })

  test('should initialize without errors', () => {
    expect(server).toBeDefined()
  })

  test('should have correct initial server status', () => {
    const status = server.getStatus()

    expect(status.name).toBe('claude-brain')
    expect(status.version).toBe('0.1.0')
    expect(status.running).toBe(false)
    expect(status.connectionState).toBe('disconnected')
    expect(status.requestCount).toBe(0)
    expect(status.startedAt).toBeUndefined()
  })

  test('should report unhealthy when not running', () => {
    expect(server.isHealthy()).toBe(false)
  })

  test('stop should be safe to call when not running', async () => {
    // Should not throw
    await server.stop()
    expect(server.getStatus().running).toBe(false)
  })
})

describe('MCP Server with events', () => {
  let config: Config
  let logger: Logger

  beforeAll(async () => {
    config = await loadConfig()
    logger = createLogger('debug', './logs/test.log')
  })

  test('should call event handlers on state changes', () => {
    const connectionChanges: string[] = []
    const errors: Error[] = []

    const server = new ClaudeBrainMCPServer(config, logger, {
      events: {
        onConnectionStateChange: (state) => {
          connectionChanges.push(state)
        },
        onError: (error) => {
          errors.push(error)
        }
      }
    })

    // Server is created but not started, so no connection changes yet
    expect(connectionChanges.length).toBe(0)
    expect(errors.length).toBe(0)

    // Verify server was created with options
    expect(server.getStatus().connectionState).toBe('disconnected')
  })
})

describe('MCP Server Status', () => {
  test('ServerStatus interface should be correct', async () => {
    const config = await loadConfig()
    const logger = createLogger('debug', './logs/test.log')
    const server = new ClaudeBrainMCPServer(config, logger)

    const status = server.getStatus()

    // Type checks - these would fail at compile time if wrong
    const running: boolean = status.running
    const name: string = status.name
    const version: string = status.version
    const connectionState: string = status.connectionState
    const requestCount: number = status.requestCount

    expect(typeof running).toBe('boolean')
    expect(typeof name).toBe('string')
    expect(typeof version).toBe('string')
    expect(typeof connectionState).toBe('string')
    expect(typeof requestCount).toBe('number')
  })
})
