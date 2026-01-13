/**
 * Recall Similar Handler
 * Finds past decisions and context similar to the current situation
 */

import type { Logger } from 'pino'
import type { RecallSimilarInput, ToolResponse } from '@/tools/types'
import { getMemoryService, isServicesInitialized } from '@/server/services'

/**
 * Handle recall_similar tool call
 *
 * @param args - Tool arguments
 * @param logger - Logger instance
 * @returns Tool response with similar memories
 */
export async function handleRecallSimilar(
  args: unknown,
  logger: Logger
): Promise<ToolResponse> {
  const input = args as RecallSimilarInput
  const { query, project_filter, limit = 5, min_similarity = 0.5 } = input

  logger.debug(
    {
      queryLength: query.length,
      project_filter,
      limit,
      min_similarity
    },
    'Recalling similar memories'
  )

  // Check if memory service is initialized
  if (!isServicesInitialized()) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: Memory service not initialized. The server may still be starting up.

Please try again in a moment. If the issue persists, check the server logs.`
        }
      ]
    }
  }

  try {
    const memory = getMemoryService()

    // Search for similar memories
    const results = await memory.search.search(query, {
      project: project_filter,
      limit,
      minSimilarity: min_similarity
    })

    if (results.length === 0) {
      return {
        content: [
          {
            type: 'text',
            text: `No similar memories found for query: "${query.slice(0, 100)}${query.length > 100 ? '...' : ''}"

**Search Parameters:**
- Project filter: ${project_filter || 'all projects'}
- Max results: ${limit}
- Minimum similarity: ${(min_similarity * 100).toFixed(0)}%

**Suggestions:**
- Try a more general query
- Lower the minimum similarity threshold
- Check if decisions have been stored for this project`
          }
        ]
      }
    }

    // Build formatted context using the context builder
    const formattedContext = memory.contextBuilder.buildDecisionContext(results)

    // Get stats
    const stats = memory.getStats()

    return {
      content: [
        {
          type: 'text',
          text: `Found ${results.length} similar ${results.length === 1 ? 'memory' : 'memories'} for query: "${query.slice(0, 50)}${query.length > 50 ? '...' : ''}"

**Search Parameters:**
- Project filter: ${project_filter || 'all projects'}
- Results returned: ${results.length}
- Minimum similarity: ${(min_similarity * 100).toFixed(0)}%

---

${formattedContext}

---

**Memory Database Stats:**
- Total memories: ${stats.database.memories}
- Total decisions: ${stats.database.decisions}
- Database size: ${stats.database.sizeMB} MB`
        }
      ]
    }
  } catch (error) {
    logger.error({ error, query }, 'Failed to recall similar memories')

    return {
      content: [
        {
          type: 'text',
          text: `Error searching memories: ${error instanceof Error ? error.message : 'Unknown error'}

Please try again. If the issue persists, check the server logs.`
        }
      ]
    }
  }
}
