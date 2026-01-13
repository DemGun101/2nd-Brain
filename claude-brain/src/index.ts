#!/usr/bin/env bun

import { loadConfig } from '@/config'
import { createLogger, createComponentLogger } from '@/utils'
import { ClaudeBrainMCPServer } from '@/server'
import { initializeServices, shutdownServices } from '@/server/services'

const BANNER = `
╔═══════════════════════════════════════════════════════╗
║                    CLAUDE BRAIN                        ║
║     Local Development Assistant with Memory           ║
╚═══════════════════════════════════════════════════════╝
`

async function main() {
  // Only show banner in development (not when running as MCP server)
  // Use stderr to not interfere with MCP stdio communication
  if (process.env.NODE_ENV !== 'production') {
    console.error(BANNER)
  }

  // Load and validate configuration
  const config = await loadConfig()

  // Initialize logger with configuration
  const logger = createLogger(config.logLevel, config.logFilePath)
  const mainLogger = createComponentLogger(logger, 'main')

  // Log startup information
  mainLogger.info({
    serverName: config.serverName,
    serverVersion: config.serverVersion,
    vaultPath: config.vaultPath,
    nodeEnv: config.nodeEnv
  }, 'Claude Brain starting...')

  mainLogger.info({
    logLevel: config.logLevel,
    enableFileWatch: config.enableFileWatch,
    cacheSize: config.cacheSize
  }, 'Configuration loaded')

  // Initialize services (memory, vault, etc.)
  mainLogger.info('Initializing services...')
  await initializeServices(config, logger)
  mainLogger.info('Services initialized successfully')

  // Create MCP server with event handlers
  const mcpServer = new ClaudeBrainMCPServer(config, logger, {
    events: {
      onConnectionStateChange: (state) => {
        mainLogger.info({ state }, 'MCP connection state changed')
      },
      onError: (error) => {
        mainLogger.error({ error: error.message }, 'MCP server error')
      },
      onRequest: (toolName, requestId) => {
        mainLogger.debug({ toolName, requestId }, 'Tool request received')
      },
      onResponse: (toolName, requestId, durationMs) => {
        mainLogger.debug({ toolName, requestId, durationMs }, 'Tool response sent')
      }
    }
  })

  // Setup graceful shutdown
  const shutdown = async (signal: string) => {
    mainLogger.info({ signal }, 'Shutting down gracefully...')
    await mcpServer.stop()
    await shutdownServices()
    process.exit(0)
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))

  // Start MCP server
  await mcpServer.start()

  mainLogger.info('Claude Brain MCP server ready and listening for connections')
}

main().catch((error) => {
  console.error('Fatal error during startup:', error)
  process.exit(1)
})
