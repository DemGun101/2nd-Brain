/**
 * Claude Brain MCP Server
 * Main MCP server implementation using the Model Context Protocol SDK
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from '@modelcontextprotocol/sdk/types.js'
import type { Logger } from 'pino'
import type { Config } from '@/config'
import type { ConnectionState, ServerStatus, ServerOptions, ServerEvents } from './types'

export class ClaudeBrainMCPServer {
  private server: Server
  private logger: Logger
  private config: Config
  private isRunning: boolean = false
  private connectionState: ConnectionState = 'disconnected'
  private startedAt?: Date
  private requestCount: number = 0
  private events: ServerEvents

  constructor(config: Config, logger: Logger, options: ServerOptions = {}) {
    this.config = config
    this.logger = logger.child({ component: 'mcp-server' })
    this.events = options.events || {}

    // Initialize MCP Server with metadata
    this.server = new Server(
      {
        name: config.serverName,
        version: config.serverVersion
      },
      {
        capabilities: {
          tools: {}
          // resources and prompts will be added in later phases
        }
      }
    )

    // Setup request handlers
    this.setupHandlers()

    // Setup error handling
    this.setupErrorHandling()

    this.logger.debug('MCP server instance created')
  }

  /**
   * Setup MCP request handlers for tools/list and tools/call
   */
  private setupHandlers(): void {
    // Handle tools/list request
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      this.logger.debug('Handling tools/list request')

      // Import dynamically to avoid circular dependencies
      const { handleListTools } = await import('./handlers/list-tools')
      return await handleListTools()
    })

    // Handle tools/call request
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const toolName = request.params.name
      const args = request.params.arguments || {}

      this.requestCount++
      const requestId = `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`

      this.logger.debug({
        tool: toolName,
        args,
        requestId
      }, 'Handling tools/call request')

      // Emit request event
      this.events.onRequest?.(toolName, requestId)

      const startTime = Date.now()

      try {
        // Import dynamically to avoid circular dependencies
        const { handleCallTool } = await import('./handlers/call-tool')
        const result = await handleCallTool(toolName, args, this.logger)

        const duration = Date.now() - startTime
        this.logger.debug({
          tool: toolName,
          requestId,
          durationMs: duration
        }, 'Tool call completed')

        // Emit response event
        this.events.onResponse?.(toolName, requestId, duration)

        return result
      } catch (error) {
        const duration = Date.now() - startTime
        this.logger.error({
          tool: toolName,
          requestId,
          durationMs: duration,
          error: error instanceof Error ? error.message : String(error)
        }, 'Tool call failed')

        throw error
      }
    })

    this.logger.debug('Request handlers configured')
  }

  /**
   * Setup error handling for the server
   */
  private setupErrorHandling(): void {
    this.server.onerror = (error) => {
      this.logger.error({
        error: error instanceof Error ? {
          message: error.message,
          stack: error.stack,
          name: error.name
        } : error
      }, 'MCP server error')

      this.events.onError?.(error instanceof Error ? error : new Error(String(error)))
    }
  }

  /**
   * Update connection state and emit events
   */
  private setConnectionState(state: ConnectionState): void {
    const previousState = this.connectionState
    this.connectionState = state

    if (previousState !== state) {
      this.logger.info({
        previousState,
        newState: state
      }, 'Connection state changed')

      this.events.onConnectionStateChange?.(state)
    }
  }

  /**
   * Start the MCP server and connect via stdio transport
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Server already running')
      return
    }

    try {
      this.logger.info('Starting MCP server...')
      this.setConnectionState('connecting')

      const transport = new StdioServerTransport()
      await this.server.connect(transport)

      this.isRunning = true
      this.startedAt = new Date()
      this.setConnectionState('connected')

      this.logger.info({
        name: this.config.serverName,
        version: this.config.serverVersion,
        startedAt: this.startedAt.toISOString()
      }, 'MCP server started successfully')

    } catch (error) {
      this.setConnectionState('disconnected')
      this.logger.error({
        error: error instanceof Error ? {
          message: error.message,
          stack: error.stack
        } : error
      }, 'Failed to start MCP server')
      throw error
    }
  }

  /**
   * Stop the MCP server gracefully
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      this.logger.debug('Server not running, skip stop')
      return
    }

    try {
      this.logger.info('Stopping MCP server...')
      await this.server.close()

      this.isRunning = false
      this.setConnectionState('disconnected')

      this.logger.info({
        totalRequests: this.requestCount,
        uptimeMs: this.startedAt ? Date.now() - this.startedAt.getTime() : 0
      }, 'MCP server stopped')

    } catch (error) {
      this.logger.error({
        error: error instanceof Error ? {
          message: error.message,
          stack: error.stack
        } : error
      }, 'Error stopping MCP server')
      throw error
    }
  }

  /**
   * Get current server status
   */
  getStatus(): ServerStatus {
    return {
      running: this.isRunning,
      name: this.config.serverName,
      version: this.config.serverVersion,
      connectionState: this.connectionState,
      startedAt: this.startedAt,
      requestCount: this.requestCount
    }
  }

  /**
   * Health check method
   */
  isHealthy(): boolean {
    return this.isRunning && this.connectionState === 'connected'
  }
}
