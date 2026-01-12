/**
 * Error Handler
 * Utilities for handling and converting errors
 */

import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'
import type { Logger } from 'pino'

/**
 * Structured error information for logging
 */
export interface ErrorInfo {
  message: string
  name: string
  code?: string | number
  stack?: string
}

/**
 * ErrorHandler provides methods for error handling and conversion
 */
export class ErrorHandler {
  /**
   * Convert any error to MCP error format
   * @param error - Error to convert
   * @returns McpError instance
   */
  static toMcpError(error: unknown): McpError {
    if (error instanceof McpError) {
      return error
    }

    if (error instanceof Error) {
      // Check for common error types and map to appropriate codes
      const message = error.message.toLowerCase()

      if (message.includes('not found') || message.includes('does not exist')) {
        return new McpError(ErrorCode.InvalidParams, error.message)
      }

      if (message.includes('permission') || message.includes('unauthorized')) {
        return new McpError(ErrorCode.InvalidRequest, error.message)
      }

      if (message.includes('timeout')) {
        return new McpError(ErrorCode.InternalError, `Operation timed out: ${error.message}`)
      }

      return new McpError(ErrorCode.InternalError, error.message)
    }

    if (typeof error === 'string') {
      return new McpError(ErrorCode.InternalError, error)
    }

    return new McpError(ErrorCode.InternalError, 'An unknown error occurred')
  }

  /**
   * Extract error information for logging
   * @param error - Error to extract info from
   * @returns Structured error information
   */
  static getErrorInfo(error: unknown): ErrorInfo {
    if (error instanceof McpError) {
      return {
        message: error.message,
        name: 'McpError',
        code: error.code,
        stack: error.stack
      }
    }

    if (error instanceof Error) {
      return {
        message: error.message,
        name: error.name,
        stack: error.stack
      }
    }

    return {
      message: String(error),
      name: 'UnknownError'
    }
  }

  /**
   * Log error with context
   * @param logger - Logger instance
   * @param error - Error to log
   * @param context - Additional context for the log
   */
  static logError(
    logger: Logger,
    error: unknown,
    context: Record<string, unknown> = {}
  ): void {
    const errorInfo = this.getErrorInfo(error)

    logger.error({
      error: errorInfo,
      ...context
    }, errorInfo.message)
  }

  /**
   * Create an MCP error for invalid parameters
   * @param message - Error message
   * @returns McpError with InvalidParams code
   */
  static invalidParams(message: string): McpError {
    return new McpError(ErrorCode.InvalidParams, message)
  }

  /**
   * Create an MCP error for method not found
   * @param method - Method name that was not found
   * @returns McpError with MethodNotFound code
   */
  static methodNotFound(method: string): McpError {
    return new McpError(ErrorCode.MethodNotFound, `Method not found: ${method}`)
  }

  /**
   * Create an MCP error for internal errors
   * @param message - Error message
   * @returns McpError with InternalError code
   */
  static internalError(message: string): McpError {
    return new McpError(ErrorCode.InternalError, message)
  }

  /**
   * Wrap an async function with error handling
   * @param fn - Async function to wrap
   * @param logger - Logger for error logging
   * @param context - Context for error logging
   * @returns Wrapped function that converts errors to McpError
   */
  static wrapAsync<T extends unknown[], R>(
    fn: (...args: T) => Promise<R>,
    logger: Logger,
    context: Record<string, unknown> = {}
  ): (...args: T) => Promise<R> {
    return async (...args: T): Promise<R> => {
      try {
        return await fn(...args)
      } catch (error) {
        this.logError(logger, error, context)
        throw this.toMcpError(error)
      }
    }
  }
}
