# Claude Brain - Phase 4: Orchestration Engine

## Phase 3 Completion Status ✅

Excellent! Phase 3 should be complete with all components verified:
- ✅ SQLite database with vector storage initialized
- ✅ Local embedding generation working (transformers.js)
- ✅ Memory storage with CRUD operations
- ✅ Semantic search finding similar memories
- ✅ Context builder formatting for Claude Code
- ✅ MemoryManager orchestrating all components

**Expected Progress After Phase 3:**
- **MVP Progress**: 50% complete (4/8 critical phases)
- **Full Project**: 25% complete (4/16 total phases)

---

## Your Mission: Phase 4 - Orchestration Engine

Phase 4 builds the **event-driven coordination system** that makes Claude Brain reactive and automatic. This is the "nervous system" that connects all components and makes them work together intelligently without manual intervention.

### What You'll Build

The orchestration engine will:
1. Create event-driven architecture for component communication
2. React to file changes in the Obsidian vault automatically
3. Extract tasks from vault files and route them appropriately
4. Automatically log decisions when they're made
5. Coordinate multiple operations across components

### Why This Matters

Without orchestration, you'd have to manually trigger every action. With orchestration:
- 🔄 System automatically responds to vault changes
- 📋 Tasks are detected and processed automatically
- 📝 Decisions are logged without manual commands
- 🎯 Components coordinate seamlessly
- ⚡ Everything feels "alive" and reactive

### Architecture for This Phase

```
┌─────────────────────────────────────────────┐
│  Obsidian Vault (Phase 2)                  │
│  - File changes trigger events             │
└─────────────┬───────────────────────────────┘
              │ File Change Events
              │
┌─────────────▼───────────────────────────────┐
│  Orchestration Engine                       │
│  ┌────────────────────────────────────────┐ │
│  │  Event System                          │ │
│  │  - Event emitter/subscriber            │ │
│  │  - Event queue with priority           │ │
│  │  - Event history logging               │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  File Change Handlers                  │ │
│  │  - New task detection                  │ │
│  │  - Status change detection             │ │
│  │  - Decision logging detection          │ │
│  │  - Context updates                     │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Task Extraction                       │ │
│  │  - Parse frontmatter for tasks         │ │
│  │  - Detect task status changes          │ │
│  │  - Extract dependencies                │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Decision Logger                       │ │
│  │  - Detect decision patterns            │ │
│  │  - Extract decision metadata           │ │
│  │  - Auto-store in memory system         │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Agent Coordinator                     │ │
│  │  - Route tasks to handlers             │ │
│  │  - Manage operation queue              │ │
│  │  - Handle conflicts                    │ │
│  └────────────────────────────────────────┘ │
└──────────┬──────────────────────────────────┘
           │
           ├──► Memory System (Phase 3)
           ├──► Vault System (Phase 2)
           └──► MCP Server (Phase 1)
```

---

## Task 4.1: Design Event System Architecture

### Objective
Create robust event-driven architecture for component coordination.

### Requirements

1. **Define Event Types**

   Create `src/orchestrator/types.ts`:
   ```typescript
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
     payload: Record<string, any>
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
   ```

2. **Create Event Emitter**

   Create `src/orchestrator/event-emitter.ts`:
   ```typescript
   import { EventEmitter as NodeEventEmitter } from 'events'
   import { randomUUID } from 'crypto'
   import type { Logger } from '@/utils/logger'
   import type { Event, EventType, EventPriority, EventHandler } from './types'

   export class EventBus extends NodeEventEmitter {
     private logger: Logger
     private handlers: Map<string, EventHandler>
     private eventHistory: Event[]
     private maxHistorySize: number = 1000

     constructor(logger: Logger) {
       super()
       this.logger = logger.child({ component: 'event-bus' })
       this.handlers = new Map()
       this.eventHistory = []
     }

     /**
      * Register an event handler
      */
     registerHandler(handler: EventHandler): void {
       this.handlers.set(handler.name, handler)

       // Subscribe to each event type
       for (const type of handler.types) {
         this.on(type, async (event: Event) => {
           try {
             await handler.handle(event)
           } catch (error) {
             this.logger.error(
               { error, event, handler: handler.name },
               'Handler failed to process event'
             )
             this.emit('system:error', {
               error,
               event,
               handler: handler.name
             })
           }
         })
       }

       this.logger.info(
         { handler: handler.name, types: handler.types },
         'Handler registered'
       )
     }

     /**
      * Unregister an event handler
      */
     unregisterHandler(handlerName: string): void {
       const handler = this.handlers.get(handlerName)
       if (handler) {
         // Remove all listeners for this handler's types
         for (const type of handler.types) {
           this.removeAllListeners(type)
         }
         this.handlers.delete(handlerName)
         this.logger.info({ handler: handlerName }, 'Handler unregistered')
       }
     }

     /**
      * Emit an event
      */
     emitEvent(
       type: EventType,
       payload: Record<string, any>,
       source: string,
       priority: EventPriority = 'normal'
     ): Event {
       const event: Event = {
         id: randomUUID(),
         type,
         priority,
         timestamp: new Date(),
         payload,
         source
       }

       // Add to history
       this.addToHistory(event)

       // Log event
       this.logger.debug(
         { event: event.id, type, priority, source },
         'Event emitted'
       )

       // Emit to handlers
       this.emit(type, event)

       return event
     }

     /**
      * Add event to history
      */
     private addToHistory(event: Event): void {
       this.eventHistory.push(event)

       // Maintain max history size
       if (this.eventHistory.length > this.maxHistorySize) {
         this.eventHistory.shift()
       }
     }

     /**
      * Get event history
      */
     getHistory(
       options: {
         type?: EventType
         source?: string
         since?: Date
         limit?: number
       } = {}
     ): Event[] {
       let filtered = this.eventHistory

       if (options.type) {
         filtered = filtered.filter(e => e.type === options.type)
       }

       if (options.source) {
         filtered = filtered.filter(e => e.source === options.source)
       }

       if (options.since) {
         filtered = filtered.filter(e => e.timestamp >= options.since!)
       }

       if (options.limit) {
         filtered = filtered.slice(-options.limit)
       }

       return filtered
     }

     /**
      * Clear event history
      */
     clearHistory(): void {
       this.eventHistory = []
       this.logger.debug('Event history cleared')
     }

     /**
      * Get statistics
      */
     getStats() {
       const typeCounts = new Map<EventType, number>()
       
       for (const event of this.eventHistory) {
         const count = typeCounts.get(event.type) || 0
         typeCounts.set(event.type, count + 1)
       }

       return {
         totalEvents: this.eventHistory.length,
         registeredHandlers: this.handlers.size,
         eventsByType: Object.fromEntries(typeCounts),
         oldestEvent: this.eventHistory[0]?.timestamp,
         newestEvent: this.eventHistory[this.eventHistory.length - 1]?.timestamp
       }
     }
   }
   ```

3. **Create Event Queue**

   Create `src/orchestrator/event-queue.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { Event, EventQueueItem } from './types'

   export class EventQueue {
     private queue: EventQueueItem[]
     private processing: boolean = false
     private logger: Logger

     constructor(logger: Logger) {
       this.logger = logger.child({ component: 'event-queue' })
       this.queue = []
     }

     /**
      * Add event to queue
      */
     enqueue(event: Event, maxRetries: number = 3): void {
       const item: EventQueueItem = {
         event,
         retries: 0,
         maxRetries
       }

       // Insert based on priority
       const priorityOrder = { urgent: 0, high: 1, normal: 2, low: 3 }
       const insertIndex = this.queue.findIndex(
         i => priorityOrder[i.event.priority] > priorityOrder[event.priority]
       )

       if (insertIndex === -1) {
         this.queue.push(item)
       } else {
         this.queue.splice(insertIndex, 0, item)
       }

       this.logger.debug(
         { eventId: event.id, priority: event.priority, queueSize: this.queue.length },
         'Event enqueued'
       )
     }

     /**
      * Get next event from queue
      */
     dequeue(): EventQueueItem | undefined {
       // Filter out items scheduled for future
       const now = new Date()
       const readyIndex = this.queue.findIndex(
         item => !item.scheduledFor || item.scheduledFor <= now
       )

       if (readyIndex === -1) {
         return undefined
       }

       return this.queue.splice(readyIndex, 1)[0]
     }

     /**
      * Reschedule failed event
      */
     reschedule(item: EventQueueItem, delayMs: number): void {
       item.retries++
       item.scheduledFor = new Date(Date.now() + delayMs)

       if (item.retries < item.maxRetries) {
         this.queue.push(item)
         this.logger.info(
           { eventId: item.event.id, retries: item.retries, delayMs },
           'Event rescheduled'
         )
       } else {
         this.logger.error(
           { eventId: item.event.id, retries: item.retries },
           'Event exceeded max retries'
         )
       }
     }

     /**
      * Get queue size
      */
     size(): number {
       return this.queue.length
     }

     /**
      * Clear queue
      */
     clear(): void {
       this.queue = []
       this.logger.debug('Queue cleared')
     }

     /**
      * Get queue status
      */
     getStatus() {
       return {
         size: this.queue.length,
         processing: this.processing,
         events: this.queue.map(item => ({
           id: item.event.id,
           type: item.event.type,
           priority: item.event.priority,
           retries: item.retries,
           scheduledFor: item.scheduledFor
         }))
       }
     }
   }
   ```

---

## Task 4.2: Implement File Change Handlers

### Objective
React to Obsidian vault modifications automatically.

### Requirements

1. **Create Base Handler**

   Create `src/orchestrator/handlers/base-handler.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { Event, EventHandler, EventType, EventPriority } from '../types'

   export abstract class BaseHandler implements EventHandler {
     abstract name: string
     abstract types: EventType[]
     abstract priority: EventPriority

     protected logger: Logger

     constructor(logger: Logger) {
       this.logger = logger.child({ component: this.name })
     }

     abstract handle(event: Event): Promise<void>

     protected logHandling(event: Event): void {
       this.logger.info(
         { eventId: event.id, type: event.type },
         'Handling event'
       )
     }
   }
   ```

2. **Create Task Detection Handler**

   Create `src/orchestrator/handlers/task-handler.ts`:
   ```typescript
   import { BaseHandler } from './base-handler'
   import type { Logger } from '@/utils/logger'
   import type { Event, EventType } from '../types'
   import type { VaultReader } from '@/vault'

   export class TaskHandler extends BaseHandler {
     name = 'task-handler'
     types: EventType[] = ['file:created', 'file:modified']
     priority = 'normal' as const

     private vaultReader: VaultReader

     constructor(logger: Logger, vaultReader: VaultReader) {
       super(logger)
       this.vaultReader = vaultReader
     }

     async handle(event: Event): Promise<void> {
       this.logHandling(event)

       const filePath = event.payload.path as string

       // Only process progress.md files
       if (!filePath.endsWith('progress.md')) {
         return
       }

       try {
         // Read file
         const file = await this.vaultReader.readMarkdownFile(filePath, false)

         // Check for task markers in content
         const tasks = this.extractTasks(file.content)

         if (tasks.length > 0) {
           this.logger.info(
             { filePath, taskCount: tasks.length },
             'Tasks detected'
           )

           // Emit task events for each detected task
           for (const task of tasks) {
             // This would emit to the event bus
             // The event bus would be passed in or accessed via dependency injection
           }
         }

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to process file for tasks')
       }
     }

     private extractTasks(content: string): Array<{
       title: string
       status: string
       description?: string
     }> {
       const tasks: Array<any> = []

       // Look for task patterns like:
       // ## Task: [title]
       // Status: [status]
       
       const taskRegex = /##\s+Task:\s+(.+?)(?:\n|$)/gi
       const statusRegex = /Status:\s+(.+?)(?:\n|$)/i

       let match
       while ((match = taskRegex.exec(content)) !== null) {
         const title = match[1].trim()
         const sectionStart = match.index
         const nextSection = content.indexOf('##', sectionStart + 1)
         const sectionEnd = nextSection === -1 ? content.length : nextSection
         const section = content.slice(sectionStart, sectionEnd)

         const statusMatch = statusRegex.exec(section)
         const status = statusMatch ? statusMatch[1].trim() : 'unknown'

         tasks.push({
           title,
           status,
           description: section.slice(match[0].length, 100).trim()
         })
       }

       return tasks
     }
   }
   ```

3. **Create Status Change Handler**

   Create `src/orchestrator/handlers/status-handler.ts`:
   ```typescript
   import { BaseHandler } from './base-handler'
   import type { Logger } from '@/utils/logger'
   import type { Event, EventType } from '../types'
   import type { VaultReader } from '@/vault'

   export class StatusChangeHandler extends BaseHandler {
     name = 'status-change-handler'
     types: EventType[] = ['file:modified']
     priority = 'normal' as const

     private vaultReader: VaultReader
     private previousStatuses: Map<string, string>

     constructor(logger: Logger, vaultReader: VaultReader) {
       super(logger)
       this.vaultReader = vaultReader
       this.previousStatuses = new Map()
     }

     async handle(event: Event): Promise<void> {
       this.logHandling(event)

       const filePath = event.payload.path as string

       try {
         // Read file and check for status changes
         const file = await this.vaultReader.readMarkdownFile(filePath, false)
         const currentStatus = file.frontmatter.status

         if (!currentStatus) {
           return
         }

         const previousStatus = this.previousStatuses.get(filePath)

         if (previousStatus && previousStatus !== currentStatus) {
           this.logger.info(
             { filePath, from: previousStatus, to: currentStatus },
             'Status changed'
           )

           // Emit status change event
           // Would emit to event bus here
         }

         // Update cached status
         this.previousStatuses.set(filePath, currentStatus)

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to check status')
       }
     }
   }
   ```

4. **Create Decision Detection Handler**

   Create `src/orchestrator/handlers/decision-handler.ts`:
   ```typescript
   import { BaseHandler } from './base-handler'
   import type { Logger } from '@/utils/logger'
   import type { Event, EventType } from '../types'
   import type { VaultReader } from '@/vault'
   import type { MemoryManager } from '@/memory'

   export class DecisionDetectionHandler extends BaseHandler {
     name = 'decision-detection-handler'
     types: EventType[] = ['file:modified']
     priority = 'high' as const

     private vaultReader: VaultReader
     private memory: MemoryManager
     private lastProcessed: Map<string, Date>

     constructor(
       logger: Logger,
       vaultReader: VaultReader,
       memory: MemoryManager
     ) {
       super(logger)
       this.vaultReader = vaultReader
       this.memory = memory
       this.lastProcessed = new Map()
     }

     async handle(event: Event): Promise<void> {
       this.logHandling(event)

       const filePath = event.payload.path as string

       // Only process decisions.md files
       if (!filePath.endsWith('decisions.md')) {
         return
       }

       try {
         // Check if we've processed recently (debounce)
         const lastTime = this.lastProcessed.get(filePath)
         if (lastTime && Date.now() - lastTime.getTime() < 5000) {
           return
         }

         const file = await this.vaultReader.readMarkdownFile(filePath, false)
         const project = file.frontmatter.project

         if (!project) {
           return
         }

         // Extract new decisions from content
         const decisions = this.extractDecisions(file.content)

         for (const decision of decisions) {
           // Store in memory system
           await this.memory.store.storeDecision({
             project,
             context: decision.context,
             decision: decision.decision,
             reasoning: decision.reasoning,
             alternatives: decision.alternatives,
             tags: decision.tags
           })

           this.logger.info(
             { project, decision: decision.decision },
             'Decision auto-stored in memory'
           )
         }

         this.lastProcessed.set(filePath, new Date())

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to process decisions')
       }
     }

     private extractDecisions(content: string): Array<{
       context: string
       decision: string
       reasoning: string
       alternatives?: string
       tags?: string[]
     }> {
       const decisions: Array<any> = []

       // Look for decision entries in format:
       // ### Decision: [title]
       // **Context:** [context]
       // **Decision:** [decision]
       // **Reasoning:** [reasoning]

       const decisionRegex = /###\s+Decision:\s+(.+?)(?:\n|$)/gi
       
       let match
       while ((match = decisionRegex.exec(content)) !== null) {
         const title = match[1].trim()
         const sectionStart = match.index
         const nextSection = content.indexOf('###', sectionStart + 1)
         const sectionEnd = nextSection === -1 ? content.length : nextSection
         const section = content.slice(sectionStart, sectionEnd)

         // Extract fields
         const contextMatch = /\*\*Context:\*\*\s+(.+?)(?:\n|$)/i.exec(section)
         const decisionMatch = /\*\*Decision:\*\*\s+(.+?)(?:\n|$)/i.exec(section)
         const reasoningMatch = /\*\*Reasoning:\*\*\s+(.+?)(?:\n|$)/i.exec(section)
         const alternativesMatch = /\*\*Alternatives:\*\*\s+(.+?)(?:\n|$)/i.exec(section)
         const tagsMatch = /\*\*Tags:\*\*\s+(.+?)(?:\n|$)/i.exec(section)

         if (contextMatch && decisionMatch && reasoningMatch) {
           decisions.push({
             context: contextMatch[1].trim(),
             decision: decisionMatch[1].trim(),
             reasoning: reasoningMatch[1].trim(),
             alternatives: alternativesMatch ? alternativesMatch[1].trim() : undefined,
             tags: tagsMatch ? tagsMatch[1].split(',').map(t => t.trim()) : undefined
           })
         }
       }

       return decisions
     }
   }
   ```

5. **Create Context Update Handler**

   Create `src/orchestrator/handlers/context-handler.ts`:
   ```typescript
   import { BaseHandler } from './base-handler'
   import type { Logger } from '@/utils/logger'
   import type { Event, EventType } from '../types'
   import type { VaultReader } from '@/vault'

   export class ContextUpdateHandler extends BaseHandler {
     name = 'context-update-handler'
     types: EventType[] = ['file:modified']
     priority = 'low' as const

     private vaultReader: VaultReader

     constructor(logger: Logger, vaultReader: VaultReader) {
       super(logger)
       this.vaultReader = vaultReader
     }

     async handle(event: Event): Promise<void> {
       this.logHandling(event)

       const filePath = event.payload.path as string

       // Only process context.md files
       if (!filePath.endsWith('context.md')) {
         return
       }

       try {
         // Invalidate cache for this file
         this.vaultReader.invalidateCache(filePath)

         this.logger.info(
           { filePath },
           'Project context updated, cache invalidated'
         )

         // Could emit event for context update
         // Other systems could react to this

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to handle context update')
       }
     }
   }
   ```

---

## Task 4.3: Build Task Extraction Logic

### Objective
Parse tasks from Obsidian files automatically with full metadata.

### Requirements

1. **Create Task Parser**

   Create `src/orchestrator/task-parser.ts`:
   ```typescript
   import type { Frontmatter, MarkdownFile } from '@/vault/types'

   export interface Task {
     id: string
     title: string
     description?: string
     status: 'todo' | 'in-progress' | 'done' | 'blocked'
     priority?: 'low' | 'medium' | 'high'
     dependencies?: string[]
     assignee?: string
     dueDate?: Date
     project: string
     createdAt: Date
     updatedAt: Date
   }

   export class TaskParser {
     /**
      * Extract tasks from markdown file
      */
     static extractFromFile(file: MarkdownFile): Task[] {
       const tasks: Task[] = []

       // Try to extract from frontmatter first
       if (file.frontmatter.tasks) {
         const frontmatterTasks = this.extractFromFrontmatter(
           file.frontmatter,
           file.frontmatter.project || 'unknown'
         )
         tasks.push(...frontmatterTasks)
       }

       // Extract from content
       const contentTasks = this.extractFromContent(
         file.content,
         file.frontmatter.project || 'unknown'
       )
       tasks.push(...contentTasks)

       return tasks
     }

     /**
      * Extract tasks from frontmatter
      */
     private static extractFromFrontmatter(
       frontmatter: Frontmatter,
       project: string
     ): Task[] {
       if (!Array.isArray(frontmatter.tasks)) {
         return []
       }

       return frontmatter.tasks.map((task: any) => ({
         id: task.id || this.generateTaskId(task.title),
         title: task.title,
         description: task.description,
         status: this.normalizeStatus(task.status),
         priority: task.priority,
         dependencies: task.dependencies || [],
         assignee: task.assignee,
         dueDate: task.dueDate ? new Date(task.dueDate) : undefined,
         project,
         createdAt: task.createdAt ? new Date(task.createdAt) : new Date(),
         updatedAt: task.updatedAt ? new Date(task.updatedAt) : new Date()
       }))
     }

     /**
      * Extract tasks from markdown content
      */
     private static extractFromContent(content: string, project: string): Task[] {
       const tasks: Task[] = []

       // Match task patterns:
       // - [ ] Task title
       // - [x] Completed task
       // - [>] In progress task
       const taskRegex = /^[-*]\s+\[([ xX>!])\]\s+(.+)$/gm

       let match
       while ((match = taskRegex.exec(content)) !== null) {
         const statusChar = match[1]
         const title = match[2].trim()

         // Determine status from checkbox
         let status: Task['status']
         if (statusChar === 'x' || statusChar === 'X') {
           status = 'done'
         } else if (statusChar === '>') {
           status = 'in-progress'
         } else if (statusChar === '!') {
           status = 'blocked'
         } else {
           status = 'todo'
         }

         // Look for metadata in the line or following lines
         const lineStart = match.index
         const lineEnd = content.indexOf('\n', lineStart)
         const line = content.slice(lineStart, lineEnd === -1 ? content.length : lineEnd)

         // Extract priority from tags like #high, #medium, #low
         const priorityMatch = /#(high|medium|low)/i.exec(line)
         const priority = priorityMatch ? priorityMatch[1].toLowerCase() as Task['priority'] : undefined

         // Extract due date from patterns like [due: 2024-01-15]
         const dueDateMatch = /\[due:\s*(\d{4}-\d{2}-\d{2})\]/i.exec(line)
         const dueDate = dueDateMatch ? new Date(dueDateMatch[1]) : undefined

         tasks.push({
           id: this.generateTaskId(title),
           title,
           status,
           priority,
           dueDate,
           project,
           createdAt: new Date(),
           updatedAt: new Date()
         })
       }

       return tasks
     }

     /**
      * Normalize status string to valid status
      */
     private static normalizeStatus(status: string): Task['status'] {
       const normalized = status.toLowerCase()
       
       if (normalized.includes('done') || normalized.includes('complete')) {
         return 'done'
       } else if (normalized.includes('progress') || normalized.includes('doing')) {
         return 'in-progress'
       } else if (normalized.includes('block')) {
         return 'blocked'
       } else {
         return 'todo'
       }
     }

     /**
      * Generate task ID from title
      */
     private static generateTaskId(title: string): string {
       return title
         .toLowerCase()
         .replace(/[^a-z0-9]+/g, '-')
         .replace(/^-+|-+$/g, '')
         .slice(0, 50)
     }

     /**
      * Validate task object
      */
     static validateTask(task: any): task is Task {
       return (
         typeof task.id === 'string' &&
         typeof task.title === 'string' &&
         ['todo', 'in-progress', 'done', 'blocked'].includes(task.status) &&
         typeof task.project === 'string'
       )
     }
   }
   ```

---

## Task 4.4: Implement Decision Logger

### Objective
Automatically capture and store project decisions.

### Requirements

1. **Create Decision Logger**

   Create `src/orchestrator/decision-logger.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { MemoryManager } from '@/memory'
   import type { VaultWriter } from '@/vault'

   export interface DecisionEntry {
     id: string
     project: string
     title: string
     context: string
     decision: string
     reasoning: string
     alternatives?: string
     impact?: string
     outcome?: string
     tags?: string[]
     timestamp: Date
   }

   export class DecisionLogger {
     private logger: Logger
     private memory: MemoryManager
     private vaultWriter: VaultWriter

     constructor(
       logger: Logger,
       memory: MemoryManager,
       vaultWriter: VaultWriter
     ) {
       this.logger = logger.child({ component: 'decision-logger' })
       this.memory = memory
       this.vaultWriter = vaultWriter
     }

     /**
      * Log a decision to both vault and memory
      */
     async logDecision(decision: DecisionEntry): Promise<void> {
       try {
         this.logger.info(
           { decision: decision.title, project: decision.project },
           'Logging decision'
         )

         // Store in memory system
         await this.memory.store.storeDecision({
           project: decision.project,
           context: decision.context,
           decision: decision.decision,
           reasoning: decision.reasoning,
           alternatives: decision.alternatives,
           tags: decision.tags
         })

         // Append to vault decisions file
         await this.appendToVault(decision)

         this.logger.info(
           { decisionId: decision.id, project: decision.project },
           'Decision logged successfully'
         )

       } catch (error) {
         this.logger.error(
           { error, decision: decision.title },
           'Failed to log decision'
         )
         throw error
       }
     }

     /**
      * Append decision to vault decisions file
      */
     private async appendToVault(decision: DecisionEntry): Promise<void> {
       const filePath = `Projects/${decision.project}/decisions.md`

       const entry = this.formatDecisionEntry(decision)
       
       await this.vaultWriter.appendContent(filePath, entry)
     }

     /**
      * Format decision as markdown
      */
     private formatDecisionEntry(decision: DecisionEntry): string {
       const date = decision.timestamp.toISOString().split('T')[0]
       
       let entry = `### Decision: ${decision.title}\n\n`
       entry += `**Date:** ${date}\n\n`
       entry += `**Context:** ${decision.context}\n\n`
       entry += `**Decision:** ${decision.decision}\n\n`
       entry += `**Reasoning:** ${decision.reasoning}\n\n`

       if (decision.alternatives) {
         entry += `**Alternatives Considered:** ${decision.alternatives}\n\n`
       }

       if (decision.impact) {
         entry += `**Expected Impact:** ${decision.impact}\n\n`
       }

       if (decision.outcome) {
         entry += `**Outcome:** ${decision.outcome}\n\n`
       }

       if (decision.tags && decision.tags.length > 0) {
         entry += `**Tags:** ${decision.tags.join(', ')}\n\n`
       }

       return entry + '---\n\n'
     }

     /**
      * Detect decision patterns in text
      */
     static detectDecision(text: string): boolean {
       const decisionKeywords = [
         'decided to',
         'decision:',
         'chose to',
         'selected',
         'went with',
         'opted for',
         'concluded that'
       ]

       const lowerText = text.toLowerCase()
       return decisionKeywords.some(keyword => lowerText.includes(keyword))
     }

     /**
      * Extract decision from natural language
      */
     static extractDecisionFromText(text: string): Partial<DecisionEntry> | null {
       // Simple extraction - could be enhanced with NLP
       const decisionMatch = /decided to (.+?)(?:\.|$)/i.exec(text)
       const reasoningMatch = /because (.+?)(?:\.|$)/i.exec(text)

       if (!decisionMatch) {
         return null
       }

       return {
         decision: decisionMatch[1].trim(),
         reasoning: reasoningMatch ? reasoningMatch[1].trim() : undefined
       }
     }
   }
   ```

---

## Task 4.5: Create Agent Coordinator

### Objective
Coordinate multiple operations and route tasks appropriately.

### Requirements

1. **Create Agent Coordinator**

   Create `src/orchestrator/coordinator.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { Event } from './types'
   import { EventBus } from './event-emitter'
   import { EventQueue } from './event-queue'

   export interface Operation {
     id: string
     type: string
     status: 'pending' | 'running' | 'completed' | 'failed'
     startTime?: Date
     endTime?: Date
     result?: any
     error?: any
   }

   export class AgentCoordinator {
     private logger: Logger
     private eventBus: EventBus
     private eventQueue: EventQueue
     private operations: Map<string, Operation>
     private maxConcurrent: number = 5

     constructor(logger: Logger, eventBus: EventBus) {
       this.logger = logger.child({ component: 'agent-coordinator' })
       this.eventBus = eventBus
       this.eventQueue = new EventQueue(logger)
       this.operations = new Map()
     }

     /**
      * Route event to appropriate handler
      */
     async routeEvent(event: Event): Promise<void> {
       this.logger.debug(
         { eventId: event.id, type: event.type },
         'Routing event'
       )

       // Add to queue
       this.eventQueue.enqueue(event)

       // Process queue
       await this.processQueue()
     }

     /**
      * Process event queue
      */
     private async processQueue(): Promise<void> {
       const running = Array.from(this.operations.values())
         .filter(op => op.status === 'running').length

       if (running >= this.maxConcurrent) {
         this.logger.debug('Max concurrent operations reached')
         return
       }

       const item = this.eventQueue.dequeue()
       if (!item) {
         return
       }

       const operation: Operation = {
         id: item.event.id,
         type: item.event.type,
         status: 'running',
         startTime: new Date()
       }

       this.operations.set(operation.id, operation)

       try {
         // Emit event to bus (handlers will process)
         this.eventBus.emitEvent(
           item.event.type,
           item.event.payload,
           'coordinator',
           item.event.priority
         )

         operation.status = 'completed'
         operation.endTime = new Date()

         this.logger.debug(
           { operationId: operation.id },
           'Operation completed'
         )

       } catch (error) {
         operation.status = 'failed'
         operation.error = error
         operation.endTime = new Date()

         this.logger.error(
           { error, operationId: operation.id },
           'Operation failed'
         )

         // Reschedule if retriable
         const delayMs = Math.pow(2, item.retries) * 1000 // Exponential backoff
         this.eventQueue.reschedule(item, delayMs)
       }

       // Continue processing
       setImmediate(() => this.processQueue())
     }

     /**
      * Get operation status
      */
     getOperation(id: string): Operation | undefined {
       return this.operations.get(id)
     }

     /**
      * Get all operations
      */
     getOperations(status?: Operation['status']): Operation[] {
       const ops = Array.from(this.operations.values())
       
       if (status) {
         return ops.filter(op => op.status === status)
       }

       return ops
     }

     /**
      * Get coordinator stats
      */
     getStats() {
       const statuses = new Map<Operation['status'], number>()

       for (const op of this.operations.values()) {
         const count = statuses.get(op.status) || 0
         statuses.set(op.status, count + 1)
       }

       return {
         totalOperations: this.operations.size,
         queueSize: this.eventQueue.size(),
         operationsByStatus: Object.fromEntries(statuses),
         maxConcurrent: this.maxConcurrent
       }
     }

     /**
      * Clear completed operations
      */
     clearCompleted(): void {
       for (const [id, op] of this.operations) {
         if (op.status === 'completed' || op.status === 'failed') {
           this.operations.delete(id)
         }
       }
     }
   }
   ```

---

## Integration

### Create Orchestrator Manager

Create `src/orchestrator/index.ts`:
```typescript
import type { Logger } from '@/utils/logger'
import type { VaultManager } from '@/vault'
import type { MemoryManager } from '@/memory'
import { EventBus } from './event-emitter'
import { AgentCoordinator } from './coordinator'
import { DecisionLogger } from './decision-logger'
import { TaskParser } from './task-parser'

// Import handlers
import { TaskHandler } from './handlers/task-handler'
import { StatusChangeHandler } from './handlers/status-handler'
import { DecisionDetectionHandler } from './handlers/decision-handler'
import { ContextUpdateHandler } from './handlers/context-handler'

export * from './types'
export * from './event-emitter'
export * from './coordinator'
export * from './decision-logger'
export * from './task-parser'

export class Orchestrator {
  readonly eventBus: EventBus
  readonly coordinator: AgentCoordinator
  readonly decisionLogger: DecisionLogger
  
  private logger: Logger
  private vault: VaultManager
  private memory: MemoryManager

  constructor(
    logger: Logger,
    vault: VaultManager,
    memory: MemoryManager
  ) {
    this.logger = logger.child({ component: 'orchestrator' })
    this.vault = vault
    this.memory = memory

    // Initialize core components
    this.eventBus = new EventBus(logger)
    this.coordinator = new AgentCoordinator(logger, this.eventBus)
    this.decisionLogger = new DecisionLogger(
      logger,
      memory,
      vault.writer
    )
  }

  /**
   * Initialize orchestrator and register handlers
   */
  async initialize(): Promise<void> {
    try {
      this.logger.info('Initializing orchestrator...')

      // Register handlers
      this.registerHandlers()

      // Setup vault watcher integration
      this.setupVaultWatcher()

      this.logger.info('Orchestrator initialized')

    } catch (error) {
      this.logger.error({ error }, 'Failed to initialize orchestrator')
      throw error
    }
  }

  /**
   * Register all event handlers
   */
  private registerHandlers(): void {
    const handlers = [
      new TaskHandler(this.logger, this.vault.reader),
      new StatusChangeHandler(this.logger, this.vault.reader),
      new DecisionDetectionHandler(this.logger, this.vault.reader, this.memory),
      new ContextUpdateHandler(this.logger, this.vault.reader)
    ]

    for (const handler of handlers) {
      this.eventBus.registerHandler(handler)
    }

    this.logger.info({ count: handlers.length }, 'Handlers registered')
  }

  /**
   * Setup vault watcher to emit events
   */
  private setupVaultWatcher(): void {
    this.vault.watcher.on('change', (event) => {
      this.eventBus.emitEvent(
        'file:modified',
        { path: event.path, type: event.type },
        'vault-watcher',
        'normal'
      )
    })

    this.logger.info('Vault watcher integrated')
  }

  /**
   * Get orchestrator statistics
   */
  getStats() {
    return {
      eventBus: this.eventBus.getStats(),
      coordinator: this.coordinator.getStats()
    }
  }

  /**
   * Shutdown orchestrator
   */
  shutdown(): void {
    this.logger.info('Shutting down orchestrator')
    this.eventBus.removeAllListeners()
  }
}
```

---

## Testing Phase 4

Create `tests/orchestrator/event-bus.test.ts`:
```typescript
import { describe, test, expect, beforeAll } from 'bun:test'
import { EventBus } from '@/orchestrator/event-emitter'
import { createLogger } from '@/utils/logger'

describe('EventBus', () => {
  let eventBus: EventBus
  let logger: Logger

  beforeAll(() => {
    logger = createLogger('debug', './logs/test.log')
    eventBus = new EventBus(logger)
  })

  test('should emit and receive events', async () => {
    let received = false

    eventBus.registerHandler({
      name: 'test-handler',
      types: ['file:created'],
      priority: 'normal',
      handle: async (event) => {
        received = true
      }
    })

    eventBus.emitEvent('file:created', { path: '/test' }, 'test', 'normal')

    // Wait for async handler
    await new Promise(resolve => setTimeout(resolve, 100))

    expect(received).toBe(true)
  })

  test('should track event history', () => {
    eventBus.emitEvent('task:created', { task: 'test' }, 'test', 'high')
    
    const history = eventBus.getHistory({ type: 'task:created' })
    expect(history.length).toBeGreaterThan(0)
    expect(history[0].type).toBe('task:created')
  })
})
```

---

## Acceptance Criteria for Phase 4

Before proceeding to Phase 5, verify:

### Event System
- [ ] Event bus emits and receives events
- [ ] Handlers can be registered/unregistered
- [ ] Event history is tracked
- [ ] Priority ordering works
- [ ] Event queue processes in order

### File Change Handlers
- [ ] Task detection works on progress.md
- [ ] Status changes are detected
- [ ] Decisions are auto-logged from decisions.md
- [ ] Context cache invalidates on context.md changes
- [ ] All handlers process events correctly

### Task Extraction
- [ ] Tasks parsed from frontmatter
- [ ] Tasks parsed from markdown checkboxes
- [ ] Task metadata extracted correctly
- [ ] Task validation works

### Decision Logging
- [ ] Decisions stored in memory
- [ ] Decisions appended to vault
- [ ] Decision formatting is correct
- [ ] Decision detection works

### Coordination
- [ ] Events route to correct handlers
- [ ] Concurrent operations limited
- [ ] Failed operations retry
- [ ] Stats tracking works

### Integration
- [ ] Vault watcher triggers events
- [ ] All components work together
- [ ] No memory leaks
- [ ] All tests pass

---

## Next Steps After Phase 4

Once Phase 4 is complete:
1. Test with real vault changes
2. Verify automatic decision logging
3. Check task extraction with sample files
4. Monitor event flow
5. Commit: `git commit -m "Phase 4: Orchestration Engine complete"`
6. Tag: `git tag v0.4.0-phase4`
7. Proceed to **Phase 5: Context Management System**

---

## Summary

Phase 4 creates:
- ✅ Event-driven architecture
- ✅ Automatic file change handling
- ✅ Task extraction and tracking
- ✅ Automatic decision logging
- ✅ Operation coordination

**Time Estimate**: 8-10 hours

**Completion Signal**: When vault changes automatically trigger appropriate handlers and everything coordinates smoothly.

**MVP is 50% done!** You're halfway to a working system! 🎉

Ready to make Claude Brain reactive! Start with Task 4.1 and work sequentially. 🚀
