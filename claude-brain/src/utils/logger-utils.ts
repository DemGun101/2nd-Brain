import type { Logger } from 'pino'

/** Log an MCP tool call with parameters */
export function logToolCall(logger: Logger, toolName: string, params: Record<string, unknown>): void {
  logger.info({
    event: 'tool_call',
    tool: toolName,
    params
  }, `Tool called: ${toolName}`)
}

/** Log an MCP tool result */
export function logToolResult(logger: Logger, toolName: string, success: boolean, duration: number): void {
  logger.info({
    event: 'tool_result',
    tool: toolName,
    success,
    durationMs: duration
  }, `Tool ${success ? 'completed' : 'failed'}: ${toolName}`)
}

/** Log agent activity and decisions */
export function logAgentActivity(logger: Logger, action: string, context: Record<string, unknown>): void {
  logger.info({
    event: 'agent_activity',
    action,
    ...context
  }, `Agent: ${action}`)
}

/** Log performance metrics */
export function logPerformance(logger: Logger, operation: string, durationMs: number, metadata?: Record<string, unknown>): void {
  logger.info({
    event: 'performance',
    operation,
    durationMs,
    ...metadata
  }, `Performance: ${operation} took ${durationMs}ms`)
}

/** Log an error with full context */
export function logError(logger: Logger, error: Error, context?: Record<string, unknown>): void {
  logger.error({
    event: 'error',
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack
    },
    ...context
  }, `Error: ${error.message}`)
}

/** Log vault file operations */
export function logVaultOperation(logger: Logger, operation: string, filePath: string, metadata?: Record<string, unknown>): void {
  logger.debug({
    event: 'vault_operation',
    operation,
    filePath,
    ...metadata
  }, `Vault: ${operation} - ${filePath}`)
}

/** Log memory/embedding operations */
export function logMemoryOperation(logger: Logger, operation: string, count: number, metadata?: Record<string, unknown>): void {
  logger.debug({
    event: 'memory_operation',
    operation,
    count,
    ...metadata
  }, `Memory: ${operation} (${count} items)`)
}

/** Create a timer utility for measuring operation duration */
export function createTimer(): { stop: () => number } {
  const start = performance.now()
  return {
    stop: () => Math.round(performance.now() - start)
  }
}
