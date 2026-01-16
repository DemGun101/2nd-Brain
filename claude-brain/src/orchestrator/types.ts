/**
 * Orchestration Engine Types
 * Event-driven coordination system for Claude Brain
 */

// File events - triggered by vault watcher
// Task events - triggered by task extraction
// Decision events - triggered by decision detection
// Project events - triggered by project changes
// System events - triggered by system state changes
export type EventType =
  // File events
  | 'file:created'
  | 'file:modified'
  | 'file:deleted'
  // Task events
  | 'task:created'
  | 'task:updated'
  | 'task:completed'
  | 'task:blocked'
  // Decision events
  | 'decision:made'
  | 'decision:updated'
  // Project events
  | 'project:created'
  | 'project:updated'
  | 'project:archived'
  // System events
  | 'system:ready'
  | 'system:error'
  | 'system:shutdown'

export type EventPriority = 'low' | 'normal' | 'high' | 'urgent'

export interface Event {
  id: string
  type: EventType
  priority: EventPriority
  timestamp: Date
  payload: Record<string, unknown>
  source: string
}

export interface EventHandler {
  name: string
  types: EventType[]
  priority: EventPriority
  handle: (event: Event) => Promise<void>
}

export interface EventQueueItem {
  event: Event
  retries: number
  maxRetries: number
  scheduledFor?: Date
}

export interface EventBusStats {
  totalEvents: number
  registeredHandlers: number
  eventsByType: Record<string, number>
  oldestEvent?: Date
  newestEvent?: Date
}

export interface QueueStatus {
  size: number
  processing: boolean
  events: Array<{
    id: string
    type: EventType
    priority: EventPriority
    retries: number
    scheduledFor?: Date
  }>
}

export interface Operation {
  id: string
  type: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  startTime?: Date
  endTime?: Date
  result?: unknown
  error?: unknown
}

export interface CoordinatorStats {
  totalOperations: number
  queueSize: number
  operationsByStatus: Record<string, number>
  maxConcurrent: number
}

export interface OrchestratorStats {
  eventBus: EventBusStats
  coordinator: CoordinatorStats
}
