/**
 * Tool Types
 * TypeScript types for tool inputs and outputs
 */

// ============================================================================
// Input Types (derived from schemas)
// ============================================================================

/**
 * Input for get_project_context tool
 */
export interface GetProjectContextInput {
  /** Name of the project to get context for */
  project_name: string
  /** Whether to include similar past decisions from semantic memory */
  include_memories?: boolean
  /** Maximum number of relevant memories to include */
  memory_limit?: number
}

/**
 * Input for update_progress tool
 */
export interface UpdateProgressInput {
  /** Name of the project */
  project_name: string
  /** Description of what was just completed */
  completed_task: string
  /** What should be done next */
  next_steps: string
  /** Optional additional notes or context */
  notes?: string
}

/**
 * Input for remember_decision tool
 */
export interface RememberDecisionInput {
  /** Project this decision relates to */
  project_name: string
  /** What situation or problem led to this decision */
  context: string
  /** The decision that was made */
  decision: string
  /** Why this decision was made */
  reasoning: string
  /** Other options that were considered */
  alternatives_considered?: string
  /** Tags for categorizing this decision */
  tags?: string[]
}

/**
 * Input for recall_similar tool
 */
export interface RecallSimilarInput {
  /** Description of current situation or question */
  query: string
  /** Optional: only search within specific project */
  project_filter?: string
  /** Maximum number of results to return */
  limit?: number
  /** Minimum similarity score (0-1) */
  min_similarity?: number
}

/**
 * Input for get_code_standards tool
 */
export interface GetCodeStandardsInput {
  /** Name of the project */
  project_name: string
  /** Optional: filter standards by programming language */
  language?: string
}

/**
 * Input for list_projects tool
 */
export interface ListProjectsInput {
  /** Filter projects by status */
  status_filter?: 'active' | 'archived' | 'planning' | 'all'
}

// ============================================================================
// Output Types
// ============================================================================

/**
 * Standard MCP tool response format
 */
export interface ToolResponse {
  content: Array<{
    type: 'text'
    text: string
  }>
  /** Whether the tool execution resulted in an error */
  isError?: boolean
}

/**
 * Project context returned by get_project_context
 */
export interface ProjectContext {
  name: string
  description: string
  status: string
  standards: string[]
  recentProgress: string[]
  memories?: Array<{
    id: string
    content: string
    similarity: number
  }>
}

/**
 * Progress update result
 */
export interface ProgressUpdateResult {
  success: boolean
  message: string
  timestamp: string
}

/**
 * Decision storage result
 */
export interface DecisionStorageResult {
  success: boolean
  memoryId: string
  message: string
}

/**
 * Similar memory search result
 */
export interface SimilarMemory {
  id: string
  project: string
  context: string
  decision: string
  reasoning: string
  similarity: number
  timestamp: string
}

/**
 * Code standards response
 */
export interface CodeStandards {
  global: string[]
  projectSpecific: string[]
  language?: string
}

/**
 * Project list item
 */
export interface ProjectListItem {
  name: string
  status: 'active' | 'archived' | 'planning'
  description: string
  lastUpdated: string
}

// ============================================================================
// Union types for handler routing
// ============================================================================

export type ToolInput =
  | GetProjectContextInput
  | UpdateProgressInput
  | RememberDecisionInput
  | RecallSimilarInput
  | GetCodeStandardsInput
  | ListProjectsInput
