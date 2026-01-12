/**
 * Call Tool Handler
 * Routes tool calls to appropriate handlers
 */

import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'
import type { Logger } from 'pino'
import { ToolRegistry } from '@/tools/registry'
import type { ToolResponse } from '@/tools/types'

// Import tool handlers
import { handleGetProjectContext } from './tools/get-project-context'
import { handleUpdateProgress } from './tools/update-progress'
import { handleRememberDecision } from './tools/remember-decision'
import { handleRecallSimilar } from './tools/recall-similar'
import { handleGetCodeStandards } from './tools/get-code-standards'
import { handleListProjects } from './tools/list-projects'

/**
 * Handle tools/call request
 * Validates the tool exists and routes to the appropriate handler
 *
 * @param name - Name of the tool to call
 * @param args - Arguments for the tool
 * @param logger - Logger instance for this request
 * @returns Tool response
 * @throws McpError if tool not found or handler fails
 */
export async function handleCallTool(
  name: string,
  args: Record<string, unknown>,
  logger: Logger
): Promise<ToolResponse> {
  logger.info({ toolName: name, args }, 'Tool called')

  // Validate tool exists
  if (!ToolRegistry.validateToolExists(name)) {
    throw new McpError(
      ErrorCode.MethodNotFound,
      `Unknown tool: ${name}`
    )
  }

  // Validate required parameters
  const validation = ToolRegistry.validateRequiredParams(name, args)
  if (!validation.valid) {
    throw new McpError(
      ErrorCode.InvalidParams,
      validation.error || 'Invalid parameters'
    )
  }

  // Route to specific handler based on tool name
  try {
    switch (name) {
      case 'get_project_context':
        return await handleGetProjectContext(args, logger)

      case 'update_progress':
        return await handleUpdateProgress(args, logger)

      case 'remember_decision':
        return await handleRememberDecision(args, logger)

      case 'recall_similar':
        return await handleRecallSimilar(args, logger)

      case 'get_code_standards':
        return await handleGetCodeStandards(args, logger)

      case 'list_projects':
        return await handleListProjects(args, logger)

      default:
        // This should never happen if validateToolExists works correctly
        throw new McpError(
          ErrorCode.InternalError,
          `Handler not implemented for tool: ${name}`
        )
    }
  } catch (error) {
    // Re-throw MCP errors as-is
    if (error instanceof McpError) {
      throw error
    }

    // Convert other errors to MCP errors
    logger.error({
      toolName: name,
      error: error instanceof Error ? {
        message: error.message,
        stack: error.stack
      } : error
    }, 'Tool handler error')

    throw new McpError(
      ErrorCode.InternalError,
      error instanceof Error ? error.message : 'An unknown error occurred'
    )
  }
}
