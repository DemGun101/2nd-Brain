/**
 * Server Module Exports
 */

export { ClaudeBrainMCPServer } from './mcp-server'
export type {
  ConnectionState,
  ServerStatus,
  ServerEvents,
  ServerOptions
} from './types'

// Re-export utilities
export {
  ResponseFormatter,
  ToolValidator,
  ErrorHandler,
  RequestContext,
  Timer,
  createTimer,
  generateShortId,
  type ErrorInfo
} from './utils'

// Re-export handlers
export { handleListTools, handleCallTool } from './handlers'

// Re-export services
export {
  initializeServices,
  shutdownServices,
  getServices,
  getMemoryService,
  getVaultService,
  isServicesInitialized,
  type Services
} from './services'
