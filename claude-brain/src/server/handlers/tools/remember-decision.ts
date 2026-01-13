/**
 * Remember Decision Handler
 * Stores important architectural or technical decisions in long-term memory
 */

import type { Logger } from 'pino'
import type { RememberDecisionInput, ToolResponse } from '@/tools/types'
import { getMemoryService, isServicesInitialized } from '@/server/services'

/**
 * Handle remember_decision tool call
 *
 * @param args - Tool arguments
 * @param logger - Logger instance
 * @returns Tool response confirming decision storage
 */
export async function handleRememberDecision(
  args: unknown,
  logger: Logger
): Promise<ToolResponse> {
  const input = args as RememberDecisionInput
  const {
    project_name,
    context,
    decision,
    reasoning,
    alternatives_considered,
    tags = []
  } = input

  logger.debug(
    {
      project_name,
      contextLength: context.length,
      decisionLength: decision.length,
      tags
    },
    'Remembering decision'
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

    // Store the decision
    const decisionId = await memory.store.storeDecision({
      project: project_name,
      context,
      decision,
      reasoning,
      alternatives: alternatives_considered,
      tags
    })

    const timestamp = new Date().toISOString()

    return {
      content: [
        {
          type: 'text',
          text: `Decision stored successfully for project: ${project_name}

**Memory ID:** ${decisionId}

**Context:**
${context}

**Decision:**
${decision}

**Reasoning:**
${reasoning}

${alternatives_considered ? `**Alternatives Considered:**\n${alternatives_considered}\n` : ''}
**Tags:** ${tags.length > 0 ? tags.join(', ') : 'none'}
**Timestamp:** ${timestamp}

The decision has been:
1. Stored in the vector database with embeddings for semantic search
2. Available for recall_similar queries
3. Tagged for easy filtering

You can recall this decision later by searching for similar contexts.`
        }
      ]
    }
  } catch (error) {
    logger.error({ error, project_name }, 'Failed to store decision')

    return {
      content: [
        {
          type: 'text',
          text: `Error storing decision: ${error instanceof Error ? error.message : 'Unknown error'}

Please try again. If the issue persists, check the server logs.`
        }
      ]
    }
  }
}
