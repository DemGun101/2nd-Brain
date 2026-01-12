/**
 * MCP Tool Schemas
 * Defines all available tools that Claude Code can call
 *
 * Each tool has:
 * - name: Unique identifier for the tool
 * - description: Explains when and how to use the tool
 * - inputSchema: JSON Schema for validating input parameters
 */

/**
 * Tool definition structure matching MCP specification
 */
export interface ToolDefinition {
  name: string
  description: string
  inputSchema: {
    type: 'object'
    properties: Record<string, unknown>
    required?: string[]
  }
}

/**
 * All available tools for Claude Brain MCP server
 */
export const TOOLS = {
  /**
   * GET_PROJECT_CONTEXT
   * Primary tool for retrieving complete project context
   *
   * Use this when:
   * - Starting work on a project
   * - Need to understand project standards and conventions
   * - Want to see recent decisions and progress
   *
   * Returns: Project description, standards, progress, and optionally relevant memories
   */
  GET_PROJECT_CONTEXT: {
    name: 'get_project_context',
    description: 'Retrieves complete project context including standards, progress, past decisions, and relevant memories. This is the primary tool for getting context about a project.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        project_name: {
          type: 'string',
          description: 'Name of the project to get context for'
        },
        include_memories: {
          type: 'boolean',
          description: 'Whether to include similar past decisions from semantic memory',
          default: true
        },
        memory_limit: {
          type: 'number',
          description: 'Maximum number of relevant memories to include',
          default: 5
        }
      },
      required: ['project_name']
    }
  },

  /**
   * UPDATE_PROGRESS
   * Track project progress and completed work
   *
   * Use this when:
   * - Completing a task or milestone
   * - Making significant progress
   * - Updating what should happen next
   *
   * Returns: Confirmation of progress update
   */
  UPDATE_PROGRESS: {
    name: 'update_progress',
    description: 'Updates project progress tracking with completed tasks and next steps. Use this when you complete a task or make significant progress.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        project_name: {
          type: 'string',
          description: 'Name of the project'
        },
        completed_task: {
          type: 'string',
          description: 'Description of what was just completed'
        },
        next_steps: {
          type: 'string',
          description: 'What should be done next'
        },
        notes: {
          type: 'string',
          description: 'Optional additional notes or context'
        }
      },
      required: ['project_name', 'completed_task', 'next_steps']
    }
  },

  /**
   * REMEMBER_DECISION
   * Store important decisions in long-term memory
   *
   * Use this when:
   * - Making architectural decisions
   * - Choosing between alternatives
   * - Establishing patterns that should persist
   *
   * Returns: Confirmation with memory ID
   */
  REMEMBER_DECISION: {
    name: 'remember_decision',
    description: 'Stores an important architectural or technical decision in long-term memory. Use this for decisions that should influence future development.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        project_name: {
          type: 'string',
          description: 'Project this decision relates to'
        },
        context: {
          type: 'string',
          description: 'What situation or problem led to this decision'
        },
        decision: {
          type: 'string',
          description: 'The decision that was made'
        },
        reasoning: {
          type: 'string',
          description: 'Why this decision was made'
        },
        alternatives_considered: {
          type: 'string',
          description: 'Other options that were considered'
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags for categorizing this decision (e.g., "architecture", "performance", "security")'
        }
      },
      required: ['project_name', 'context', 'decision', 'reasoning']
    }
  },

  /**
   * RECALL_SIMILAR
   * Semantic search through past decisions and context
   *
   * Use this when:
   * - Facing a similar situation to past work
   * - Want to learn from previous decisions
   * - Need context from related work
   *
   * Returns: Array of similar decisions with similarity scores
   */
  RECALL_SIMILAR: {
    name: 'recall_similar',
    description: 'Finds past decisions and context similar to the current situation using semantic search. Helps learn from past experience.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        query: {
          type: 'string',
          description: 'Description of current situation or question'
        },
        project_filter: {
          type: 'string',
          description: 'Optional: only search within specific project'
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results to return',
          default: 5
        },
        min_similarity: {
          type: 'number',
          description: 'Minimum similarity score (0-1)',
          default: 0.7
        }
      },
      required: ['query']
    }
  },

  /**
   * GET_CODE_STANDARDS
   * Retrieve coding standards and conventions
   *
   * Use this when:
   * - Need to follow project coding style
   * - Want to ensure consistency
   * - Starting to write new code
   *
   * Returns: Merged global and project-specific standards
   */
  GET_CODE_STANDARDS: {
    name: 'get_code_standards',
    description: 'Retrieves coding standards, patterns, and conventions for a project. Includes global standards merged with project-specific rules.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        project_name: {
          type: 'string',
          description: 'Name of the project'
        },
        language: {
          type: 'string',
          description: 'Optional: filter standards by programming language (e.g., "typescript", "python")'
        }
      },
      required: ['project_name']
    }
  },

  /**
   * LIST_PROJECTS
   * Get available projects from the vault
   *
   * Use this when:
   * - Need to see what projects exist
   * - Want project metadata and status
   * - Looking for active vs archived projects
   *
   * Returns: Array of project summaries with metadata
   */
  LIST_PROJECTS: {
    name: 'list_projects',
    description: 'Lists all available projects in the Obsidian vault with their metadata and status.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        status_filter: {
          type: 'string',
          enum: ['active', 'archived', 'planning', 'all'],
          description: 'Filter projects by status',
          default: 'active'
        }
      }
    }
  }
} as const satisfies Record<string, ToolDefinition>

/** Tool names as a union type */
export type ToolName = typeof TOOLS[keyof typeof TOOLS]['name']

/** Get all tool names as an array */
export function getToolNames(): ToolName[] {
  return Object.values(TOOLS).map(tool => tool.name)
}
