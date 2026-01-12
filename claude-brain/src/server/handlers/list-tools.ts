/**
 * List Tools Handler
 * Handles the MCP tools/list request
 */

import { ToolRegistry } from '@/tools/registry'

/**
 * Handle tools/list request
 * Returns all available tools in MCP format
 */
export async function handleListTools() {
  const tools = ToolRegistry.getToolsForListResponse()

  return {
    tools
  }
}
