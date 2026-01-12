/**
 * Response Formatter
 * Utilities for formatting MCP tool responses
 */

import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'
import type { ToolResponse } from '@/tools/types'

/**
 * ResponseFormatter provides methods for creating properly formatted MCP responses
 */
export class ResponseFormatter {
  /**
   * Format text content for MCP response
   * @param content - Text content to include in response
   * @returns Properly formatted ToolResponse
   */
  static text(content: string): ToolResponse {
    return {
      content: [{
        type: 'text',
        text: content
      }]
    }
  }

  /**
   * Format multiple text blocks for MCP response
   * @param contents - Array of text content
   * @returns Properly formatted ToolResponse with multiple content blocks
   */
  static multiText(contents: string[]): ToolResponse {
    return {
      content: contents.map(text => ({
        type: 'text' as const,
        text
      }))
    }
  }

  /**
   * Format error as MCP error (throws)
   * @param message - Error message
   * @param code - MCP error code
   * @throws McpError
   */
  static error(message: string, code: ErrorCode = ErrorCode.InternalError): never {
    throw new McpError(code, message)
  }

  /**
   * Format error response (returns response with isError flag)
   * @param message - Error message
   * @returns ToolResponse with error flag
   */
  static errorResponse(message: string): ToolResponse {
    return {
      content: [{
        type: 'text',
        text: `Error: ${message}`
      }],
      isError: true
    }
  }

  /**
   * Format structured data as formatted text
   * @param data - Object to format
   * @returns Properly formatted ToolResponse
   */
  static structured(data: Record<string, unknown>): ToolResponse {
    const formatted = Object.entries(data)
      .map(([key, value]) => {
        const formattedValue = typeof value === 'object'
          ? JSON.stringify(value, null, 2)
          : String(value)
        return `${key}: ${formattedValue}`
      })
      .join('\n\n')

    return this.text(formatted)
  }

  /**
   * Format JSON data as pretty-printed text
   * @param data - Data to serialize as JSON
   * @param label - Optional label to prefix the JSON
   * @returns Properly formatted ToolResponse
   */
  static json(data: unknown, label?: string): ToolResponse {
    const jsonStr = JSON.stringify(data, null, 2)
    const content = label ? `${label}:\n${jsonStr}` : jsonStr
    return this.text(content)
  }

  /**
   * Format a list of items
   * @param items - Array of items to format
   * @param title - Optional title for the list
   * @returns Properly formatted ToolResponse
   */
  static list(items: string[], title?: string): ToolResponse {
    const listContent = items.map((item, i) => `${i + 1}. ${item}`).join('\n')
    const content = title ? `${title}:\n${listContent}` : listContent
    return this.text(content)
  }

  /**
   * Format a success message
   * @param message - Success message
   * @param details - Optional additional details
   * @returns Properly formatted ToolResponse
   */
  static success(message: string, details?: Record<string, unknown>): ToolResponse {
    let content = `✓ ${message}`
    if (details) {
      const detailsStr = Object.entries(details)
        .map(([k, v]) => `  ${k}: ${v}`)
        .join('\n')
      content += `\n\nDetails:\n${detailsStr}`
    }
    return this.text(content)
  }
}
