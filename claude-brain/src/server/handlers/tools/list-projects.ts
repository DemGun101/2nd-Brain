/**
 * List Projects Handler
 * Lists all available projects in the Obsidian vault
 *
 * TODO: Full implementation in Phase 2 (Obsidian Vault)
 */

import type { Logger } from 'pino'
import type { ListProjectsInput, ToolResponse } from '@/tools/types'

/**
 * Handle list_projects tool call
 *
 * @param args - Tool arguments
 * @param logger - Logger instance
 * @returns Tool response with project list
 */
export async function handleListProjects(
  args: unknown,
  logger: Logger
): Promise<ToolResponse> {
  const input = args as ListProjectsInput
  const { status_filter = 'active' } = input

  logger.debug({
    status_filter
  }, 'Listing projects')

  // TODO: Implement in Phase 2 (Obsidian Vault)
  // This stub returns a mock response for testing

  return {
    content: [{
      type: 'text',
      text: `[STUB] Project list (filter: ${status_filter})

Mock Projects:
1. claude-brain (active)
   - Description: Local development assistant with memory
   - Last updated: ${new Date().toISOString()}

2. example-project (active)
   - Description: Example project for testing
   - Last updated: ${new Date().toISOString()}

Total: 2 projects found

This will be implemented in Phase 2 when Obsidian vault integration is complete.
Projects will be discovered by:
1. Scanning the vault for project folders
2. Reading project metadata from frontmatter
3. Filtering by status if specified

Status: Stub handler active`
    }]
  }
}
