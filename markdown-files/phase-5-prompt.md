# Claude Brain - Phase 5: Context Management System

## Phase 4 Completion Status ✅

Excellent progress! Phase 4 should be complete with all components verified:
- ✅ Event-driven architecture with EventBus
- ✅ File change handlers reacting to vault modifications
- ✅ Task extraction parsing from markdown
- ✅ Automatic decision logging from decisions.md
- ✅ Agent coordinator managing operations
- ✅ Orchestrator integrating all components

**Expected Progress After Phase 4:**
- **MVP Progress**: 50% complete (4/8 critical phases)
- **Full Project**: 25% complete (4/16 total phases)

---

## Your Mission: Phase 5 - Context Management System

Phase 5 builds the **intelligent context assembly system** that combines vault files, memories, and metadata into coherent, relevant context for Claude Code. This is the "knowledge organizer" that ensures Claude always has exactly the right information at the right time.

### What You'll Build

The context management system will:
1. Define hierarchical context structure (global → project → file)
2. Assemble complete context from multiple sources
3. Manage project-specific coding standards
4. Track project progress and state
5. Intelligently invalidate stale context

### Why This Matters

Without context management, Claude Code gets random information. With it:
- 🎯 Claude gets exactly the context it needs
- 📊 Token budget is used efficiently
- 🔄 Context stays fresh and relevant
- 📚 Standards are consistently applied
- ⚡ Redundant context is eliminated

### Architecture for This Phase

```
┌─────────────────────────────────────────────┐
│  MCP Tools (Phase 1)                        │
│  - get_project_context                      │
│  - get_code_standards                       │
└─────────────┬───────────────────────────────┘
              │
┌─────────────▼───────────────────────────────┐
│  Context Management System                  │
│  ┌────────────────────────────────────────┐ │
│  │  Context Structure                     │ │
│  │  - Global context layer                │ │
│  │  - Project context layer               │ │
│  │  - File context layer                  │ │
│  │  - Context inheritance                 │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Context Assembler                     │ │
│  │  - Combine vault + memory + metadata  │ │
│  │  - Smart deduplication                 │ │
│  │  - Token budget management             │ │
│  │  - Priority-based inclusion            │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Code Standards Manager                │ │
│  │  - Global standards repository         │ │
│  │  - Project-specific overrides          │ │
│  │  - Language/framework standards        │ │
│  │  - Anti-patterns database              │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Progress Tracker                      │ │
│  │  - Current phase tracking              │ │
│  │  - Completed tasks history             │ │
│  │  - Next steps planning                 │ │
│  │  - Blocker detection                   │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Cache & Invalidation                  │ │
│  │  - Context caching                     │ │
│  │  - Dependency tracking                 │ │
│  │  - TTL management                      │ │
│  │  - Smart refresh                       │ │
│  └────────────────────────────────────────┘ │
└──────────┬──────────────────────────────────┘
           │
           ├──► Vault System (Phase 2)
           ├──► Memory System (Phase 3)
           └──► Orchestrator (Phase 4)
```

---

## Task 5.1: Design Context Structure

### Objective
Define how project context is organized, layered, and accessed efficiently.

### Requirements

1. **Define Context Types**

   Create `src/context/types.ts`:
   ```typescript
   export interface ContextLayer {
     level: 'global' | 'project' | 'file' | 'function'
     priority: number
     content: Record<string, any>
     metadata: ContextMetadata
   }

   export interface ContextMetadata {
     source: string
     timestamp: Date
     version: number
     tags: string[]
     relevance?: number
   }

   export interface GlobalContext {
     standards: CodeStandards
     patterns: DesignPatterns
     bestPractices: BestPractices
     commonPitfalls: string[]
   }

   export interface ProjectContext {
     name: string
     description: string
     techStack: string[]
     architecture: string
     goals: string[]
     constraints: string[]
     currentPhase: string
     progress: ProgressState
     decisions: DecisionSummary[]
     standards: CodeStandards
     teamPreferences: Record<string, any>
   }

   export interface FileContext {
     path: string
     purpose: string
     dependencies: string[]
     relatedFiles: string[]
     lastModified: Date
   }

   export interface CodeStandards {
     languages: LanguageStandards[]
     frameworks: FrameworkStandards[]
     naming: NamingConventions
     formatting: FormattingRules
     testing: TestingStandards
     documentation: DocumentationStandards
     security: SecurityStandards
   }

   export interface LanguageStandards {
     language: string
     version: string
     style: string
     linting: Record<string, any>
     conventions: string[]
     antiPatterns: string[]
   }

   export interface FrameworkStandards {
     framework: string
     version: string
     patterns: string[]
     bestPractices: string[]
     conventions: string[]
   }

   export interface ProgressState {
     currentPhase: string
     completionPercentage: number
     completedTasks: TaskSummary[]
     currentTasks: TaskSummary[]
     nextSteps: string[]
     blockers: Blocker[]
     velocity: number // tasks per week
   }

   export interface TaskSummary {
     id: string
     title: string
     status: string
     completedAt?: Date
   }

   export interface Blocker {
     description: string
     severity: 'low' | 'medium' | 'high' | 'critical'
     since: Date
     owner?: string
   }

   export interface DecisionSummary {
     id: string
     title: string
     decision: string
     date: Date
     impact: string
   }

   export interface AssembledContext {
     project: ProjectContext
     global: GlobalContext
     memories: MemoryContext[]
     progress: ProgressState
     standards: CodeStandards
     metadata: {
       assembledAt: Date
       tokenCount: number
       sources: string[]
     }
   }

   export interface MemoryContext {
     content: string
     similarity: number
     date: Date
     tags: string[]
   }

   export interface ContextOptions {
     includeMemories: boolean
     includeProgress: boolean
     includeStandards: boolean
     maxTokens?: number
     relevanceThreshold?: number
   }
   ```

2. **Create Context Schema Validator**

   Create `src/context/validator.ts`:
   ```typescript
   import { z } from 'zod'

   export const ProjectContextSchema = z.object({
     name: z.string().min(1),
     description: z.string(),
     techStack: z.array(z.string()),
     architecture: z.string(),
     goals: z.array(z.string()),
     constraints: z.array(z.string()),
     currentPhase: z.string(),
     progress: z.object({
       currentPhase: z.string(),
       completionPercentage: z.number().min(0).max(100),
       completedTasks: z.array(z.any()),
       currentTasks: z.array(z.any()),
       nextSteps: z.array(z.string()),
       blockers: z.array(z.any()),
       velocity: z.number()
     }),
     decisions: z.array(z.any()),
     standards: z.any(),
     teamPreferences: z.record(z.any())
   })

   export const CodeStandardsSchema = z.object({
     languages: z.array(z.any()),
     frameworks: z.array(z.any()),
     naming: z.any(),
     formatting: z.any(),
     testing: z.any(),
     documentation: z.any(),
     security: z.any()
   })

   export class ContextValidator {
     static validateProjectContext(data: unknown): boolean {
       try {
         ProjectContextSchema.parse(data)
         return true
       } catch {
         return false
       }
     }

     static validateCodeStandards(data: unknown): boolean {
       try {
         CodeStandardsSchema.parse(data)
         return true
       } catch {
         return false
       }
     }
   }
   ```

3. **Create Context Hierarchy Manager**

   Create `src/context/hierarchy.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { ContextLayer } from './types'

   export class ContextHierarchy {
     private layers: Map<string, ContextLayer>
     private logger: Logger

     constructor(logger: Logger) {
       this.logger = logger.child({ component: 'context-hierarchy' })
       this.layers = new Map()
     }

     /**
      * Add a context layer
      */
     addLayer(id: string, layer: ContextLayer): void {
       this.layers.set(id, layer)
       this.logger.debug({ id, level: layer.level }, 'Layer added')
     }

     /**
      * Get a context layer by ID
      */
     getLayer(id: string): ContextLayer | undefined {
       return this.layers.get(id)
     }

     /**
      * Get all layers at a specific level
      */
     getLayersByLevel(level: ContextLayer['level']): ContextLayer[] {
       return Array.from(this.layers.values())
         .filter(layer => layer.level === level)
     }

     /**
      * Merge context layers with priority
      */
     mergeLayers(layerIds: string[]): Record<string, any> {
       const layers = layerIds
         .map(id => this.layers.get(id))
         .filter((layer): layer is ContextLayer => layer !== undefined)
         .sort((a, b) => b.priority - a.priority) // Higher priority first

       const merged: Record<string, any> = {}

       for (const layer of layers) {
         // Merge content, higher priority overwrites lower
         Object.assign(merged, layer.content)
       }

       return merged
     }

     /**
      * Resolve context inheritance
      */
     resolveInheritance(projectName: string): Record<string, any> {
       // Start with global context
       const globalLayers = this.getLayersByLevel('global')
       let context = this.mergeLayers(
         globalLayers.map((_, idx) => `global-${idx}`)
       )

       // Add project-specific context (overrides global)
       const projectLayers = this.getLayersByLevel('project')
         .filter(layer => 
           layer.metadata.tags.includes(projectName)
         )
       
       const projectContext = this.mergeLayers(
         projectLayers.map((_, idx) => `project-${idx}`)
       )

       // Merge with priority
       context = { ...context, ...projectContext }

       return context
     }

     /**
      * Clear all layers
      */
     clear(): void {
       this.layers.clear()
       this.logger.debug('All layers cleared')
     }

     /**
      * Get hierarchy stats
      */
     getStats() {
       const levelCounts = new Map<string, number>()

       for (const layer of this.layers.values()) {
         const count = levelCounts.get(layer.level) || 0
         levelCounts.set(layer.level, count + 1)
       }

       return {
         totalLayers: this.layers.size,
         byLevel: Object.fromEntries(levelCounts)
       }
     }
   }
   ```

---

## Task 5.2: Implement Context Assembler

### Objective
Build complete context from vault, memory, and metadata sources.

### Requirements

1. **Create Context Assembler**

   Create `src/context/assembler.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { VaultManager } from '@/vault'
   import type { MemoryManager } from '@/memory'
   import type {
     AssembledContext,
     ProjectContext,
     GlobalContext,
     ContextOptions,
     ProgressState,
     CodeStandards
   } from './types'

   export class ContextAssembler {
     private logger: Logger
     private vault: VaultManager
     private memory: MemoryManager

     constructor(
       logger: Logger,
       vault: VaultManager,
       memory: MemoryManager
     ) {
       this.logger = logger.child({ component: 'context-assembler' })
       this.vault = vault
       this.memory = memory
     }

     /**
      * Assemble complete context for a project
      */
     async assembleContext(
       projectName: string,
       options: ContextOptions = {
         includeMemories: true,
         includeProgress: true,
         includeStandards: true,
         maxTokens: 8000
       }
     ): Promise<AssembledContext> {
       const startTime = Date.now()

       try {
         this.logger.info({ projectName }, 'Assembling context')

         // Load project context from vault
         const projectContext = await this.loadProjectContext(projectName)

         // Load global context
         const globalContext = await this.loadGlobalContext()

         // Load memories if requested
         const memories = options.includeMemories
           ? await this.loadRelevantMemories(projectName, projectContext)
           : []

         // Load progress if requested
         const progress = options.includeProgress
           ? await this.loadProgress(projectName)
           : this.createEmptyProgress()

         // Load standards if requested
         const standards = options.includeStandards
           ? await this.loadStandards(projectName, globalContext)
           : this.createEmptyStandards()

         // Assemble final context
         const assembled: AssembledContext = {
           project: projectContext,
           global: globalContext,
           memories,
           progress,
           standards,
           metadata: {
             assembledAt: new Date(),
             tokenCount: 0, // Will be calculated
             sources: this.getSources(projectName)
           }
         }

         // Calculate token count and apply budget
         assembled.metadata.tokenCount = this.estimateTokens(assembled)

         if (options.maxTokens && assembled.metadata.tokenCount > options.maxTokens) {
           await this.applyTokenBudget(assembled, options.maxTokens)
         }

         const duration = Date.now() - startTime
         this.logger.info(
           { projectName, duration, tokens: assembled.metadata.tokenCount },
           'Context assembled'
         )

         return assembled

       } catch (error) {
         this.logger.error({ error, projectName }, 'Failed to assemble context')
         throw error
       }
     }

     /**
      * Load project context from vault
      */
     private async loadProjectContext(projectName: string): Promise<ProjectContext> {
       const projectPath = `${this.vault.paths.projects}/${projectName}`
       const contextPath = `${projectPath}/context.md`

       const contextFile = await this.vault.reader.readMarkdownFile(contextPath)

       return {
         name: projectName,
         description: this.extractDescription(contextFile.content),
         techStack: contextFile.frontmatter.tech_stack || [],
         architecture: this.extractSection(contextFile.content, 'Architecture'),
         goals: this.extractList(contextFile.content, 'Goals'),
         constraints: this.extractList(contextFile.content, 'Constraints'),
         currentPhase: contextFile.frontmatter.current_phase || 'unknown',
         progress: this.createEmptyProgress(),
         decisions: [],
         standards: this.createEmptyStandards(),
         teamPreferences: contextFile.frontmatter.preferences || {}
       }
     }

     /**
      * Load global context
      */
     private async loadGlobalContext(): Promise<GlobalContext> {
       const globalPath = `${this.vault.paths.global}/standards.md`

       try {
         const globalFile = await this.vault.reader.readMarkdownFile(globalPath)

         return {
           standards: this.parseGlobalStandards(globalFile.content),
           patterns: this.extractPatterns(globalFile.content),
           bestPractices: this.extractBestPractices(globalFile.content),
           commonPitfalls: this.extractPitfalls(globalFile.content)
         }
       } catch {
         // Return empty if global standards don't exist
         return {
           standards: this.createEmptyStandards(),
           patterns: {},
           bestPractices: {},
           commonPitfalls: []
         }
       }
     }

     /**
      * Load relevant memories
      */
     private async loadRelevantMemories(
       projectName: string,
       projectContext: ProjectContext
     ) {
       // Create query from project description and current phase
       const query = `${projectContext.description} ${projectContext.currentPhase}`

       const results = await this.memory.search.search(query, {
         project: projectName,
         limit: 5,
         minSimilarity: 0.6
       })

       return results.map(result => ({
         content: result.memory.content,
         similarity: result.similarity,
         date: result.memory.createdAt,
         tags: result.memory.metadata?.tags || []
       }))
     }

     /**
      * Load project progress
      */
     private async loadProgress(projectName: string): Promise<ProgressState> {
       const progressPath = `${this.vault.paths.projects}/${projectName}/progress.md`

       try {
         const progressFile = await this.vault.reader.readMarkdownFile(progressPath)

         return {
           currentPhase: progressFile.frontmatter.current_phase || 'unknown',
           completionPercentage: progressFile.frontmatter.completion_percentage || 0,
           completedTasks: this.parseCompletedTasks(progressFile.content),
           currentTasks: this.parseCurrentTasks(progressFile.content),
           nextSteps: this.extractList(progressFile.content, 'Next Steps'),
           blockers: this.parseBlockers(progressFile.content),
           velocity: this.calculateVelocity(progressFile.content)
         }
       } catch {
         return this.createEmptyProgress()
       }
     }

     /**
      * Load coding standards
      */
     private async loadStandards(
       projectName: string,
       globalContext: GlobalContext
     ): Promise<CodeStandards> {
       const standardsPath = `${this.vault.paths.projects}/${projectName}/standards.md`

       try {
         const standardsFile = await this.vault.reader.readMarkdownFile(standardsPath)
         const projectStandards = this.parseProjectStandards(standardsFile.content)

         // Merge global and project standards (project overrides global)
         return this.mergeStandards(globalContext.standards, projectStandards)
       } catch {
         return globalContext.standards
       }
     }

     /**
      * Apply token budget by trimming context
      */
     private async applyTokenBudget(
       context: AssembledContext,
       maxTokens: number
     ): Promise<void> {
       this.logger.info(
         { current: context.metadata.tokenCount, max: maxTokens },
         'Applying token budget'
       )

       // Priority for trimming (trim lowest priority first):
       // 1. Keep project context (critical)
       // 2. Keep progress (very important)
       // 3. Trim memories (keep most relevant)
       // 4. Trim standards (keep essential)
       // 5. Trim global context (keep key patterns)

       // Trim memories to top 3 most relevant
       if (context.memories.length > 3) {
         context.memories = context.memories
           .sort((a, b) => b.similarity - a.similarity)
           .slice(0, 3)
       }

       // Recalculate
       context.metadata.tokenCount = this.estimateTokens(context)
     }

     /**
      * Estimate token count for assembled context
      */
     private estimateTokens(context: AssembledContext): number {
       const json = JSON.stringify(context)
       // Rough estimate: 1 token ≈ 4 characters
       return Math.ceil(json.length / 4)
     }

     /**
      * Extract description from content
      */
     private extractDescription(content: string): string {
       const match = /##\s+Overview\s+(.+?)(?=\n##|$)/s.exec(content)
       return match ? match[1].trim() : ''
     }

     /**
      * Extract a section from markdown
      */
     private extractSection(content: string, sectionName: string): string {
       const regex = new RegExp(`##\\s+${sectionName}\\s+(.+?)(?=\\n##|$)`, 's')
       const match = regex.exec(content)
       return match ? match[1].trim() : ''
     }

     /**
      * Extract list items from a section
      */
     private extractList(content: string, sectionName: string): string[] {
       const section = this.extractSection(content, sectionName)
       const listRegex = /^[-*]\s+(.+)$/gm
       const items: string[] = []

       let match
       while ((match = listRegex.exec(section)) !== null) {
         items.push(match[1].trim())
       }

       return items
     }

     /**
      * Parse completed tasks
      */
     private parseCompletedTasks(content: string): any[] {
       // Implementation similar to task parser
       return []
     }

     /**
      * Parse current tasks
      */
     private parseCurrentTasks(content: string): any[] {
       return []
     }

     /**
      * Parse blockers
      */
     private parseBlockers(content: string): any[] {
       return []
     }

     /**
      * Calculate development velocity
      */
     private calculateVelocity(content: string): number {
       // Calculate based on completed tasks over time
       return 0
     }

     /**
      * Parse global standards
      */
     private parseGlobalStandards(content: string): CodeStandards {
       return this.createEmptyStandards()
     }

     /**
      * Parse project standards
      */
     private parseProjectStandards(content: string): CodeStandards {
       return this.createEmptyStandards()
     }

     /**
      * Merge standards with project overrides
      */
     private mergeStandards(
       global: CodeStandards,
       project: CodeStandards
     ): CodeStandards {
       // Deep merge with project taking precedence
       return { ...global, ...project }
     }

     /**
      * Extract design patterns
      */
     private extractPatterns(content: string): any {
       return {}
     }

     /**
      * Extract best practices
      */
     private extractBestPractices(content: string): any {
       return {}
     }

     /**
      * Extract common pitfalls
      */
     private extractPitfalls(content: string): string[] {
       return []
     }

     /**
      * Get list of sources used
      */
     private getSources(projectName: string): string[] {
       return [
         `${projectName}/context.md`,
         `${projectName}/progress.md`,
         `${projectName}/standards.md`,
         'Global/standards.md',
         'Memory/decisions'
       ]
     }

     private createEmptyProgress(): ProgressState {
       return {
         currentPhase: 'unknown',
         completionPercentage: 0,
         completedTasks: [],
         currentTasks: [],
         nextSteps: [],
         blockers: [],
         velocity: 0
       }
     }

     private createEmptyStandards(): CodeStandards {
       return {
         languages: [],
         frameworks: [],
         naming: {} as any,
         formatting: {} as any,
         testing: {} as any,
         documentation: {} as any,
         security: {} as any
       }
     }
   }
   ```

2. **Create Context Formatter**

   Create `src/context/formatter.ts`:
   ```typescript
   import type { AssembledContext } from './types'

   export class ContextFormatter {
     /**
      * Format assembled context for Claude Code consumption
      */
     static format(context: AssembledContext): string {
       let output = ''

       // Project Header
       output += `# Project: ${context.project.name}\n\n`
       output += `${context.project.description}\n\n`

       // Tech Stack
       if (context.project.techStack.length > 0) {
         output += `## Tech Stack\n`
         output += context.project.techStack.map(tech => `- ${tech}`).join('\n')
         output += '\n\n'
       }

       // Architecture
       if (context.project.architecture) {
         output += `## Architecture\n${context.project.architecture}\n\n`
       }

       // Current Progress
       output += `## Current Progress\n`
       output += `**Phase:** ${context.progress.currentPhase}\n`
       output += `**Completion:** ${context.progress.completionPercentage}%\n\n`

       if (context.progress.currentTasks.length > 0) {
         output += `**Current Tasks:**\n`
         context.progress.currentTasks.forEach(task => {
           output += `- ${task.title} (${task.status})\n`
         })
         output += '\n'
       }

       if (context.progress.nextSteps.length > 0) {
         output += `**Next Steps:**\n`
         context.progress.nextSteps.forEach(step => {
           output += `- ${step}\n`
         })
         output += '\n'
       }

       if (context.progress.blockers.length > 0) {
         output += `**Blockers:**\n`
         context.progress.blockers.forEach(blocker => {
           output += `- [${blocker.severity}] ${blocker.description}\n`
         })
         output += '\n'
       }

       // Relevant Memories
       if (context.memories.length > 0) {
         output += `## Relevant Past Context\n\n`
         context.memories.forEach((memory, i) => {
           output += `### ${i + 1}. (${(memory.similarity * 100).toFixed(0)}% match)\n`
           output += `${memory.content}\n\n`
         })
       }

       // Coding Standards (summary)
       if (context.standards.languages.length > 0) {
         output += `## Coding Standards\n\n`
         context.standards.languages.forEach(lang => {
           output += `**${lang.language}:**\n`
           if (lang.conventions.length > 0) {
             output += `Conventions: ${lang.conventions.join(', ')}\n`
           }
           output += '\n'
         })
       }

       return output
     }

     /**
      * Format as JSON for API responses
      */
     static formatJSON(context: AssembledContext): string {
       return JSON.stringify(context, null, 2)
     }

     /**
      * Format as concise summary
      */
     static formatConcise(context: AssembledContext): string {
       return `${context.project.name} (${context.progress.currentPhase}, ${context.progress.completionPercentage}% complete)\n` +
              `Tech: ${context.project.techStack.join(', ')}\n` +
              `Next: ${context.progress.nextSteps.slice(0, 3).join(', ')}`
     }
   }
   ```

---

## Task 5.3: Build Code Standards Manager

### Objective
Maintain and inject project coding standards consistently.

### Requirements

1. **Create Standards Manager**

   Create `src/context/standards-manager.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { VaultManager } from '@/vault'
   import type { CodeStandards, LanguageStandards, FrameworkStandards } from './types'

   export class StandardsManager {
     private logger: Logger
     private vault: VaultManager
     private globalStandards: CodeStandards | null = null
     private projectStandards: Map<string, CodeStandards> = new Map()

     constructor(logger: Logger, vault: VaultManager) {
       this.logger = logger.child({ component: 'standards-manager' })
       this.vault = vault
     }

     /**
      * Load global standards
      */
     async loadGlobalStandards(): Promise<CodeStandards> {
       if (this.globalStandards) {
         return this.globalStandards
       }

       try {
         const globalPath = `${this.vault.paths.global}/standards.md`
         const file = await this.vault.reader.readMarkdownFile(globalPath)

         this.globalStandards = this.parseStandards(file.content)
         this.logger.info('Global standards loaded')

         return this.globalStandards
       } catch (error) {
         this.logger.warn('No global standards found, using defaults')
         this.globalStandards = this.getDefaultStandards()
         return this.globalStandards
       }
     }

     /**
      * Get standards for a specific project
      */
     async getProjectStandards(projectName: string): Promise<CodeStandards> {
       // Check cache
       if (this.projectStandards.has(projectName)) {
         return this.projectStandards.get(projectName)!
       }

       try {
         // Load project-specific standards
         const projectPath = `${this.vault.paths.projects}/${projectName}/standards.md`
         const file = await this.vault.reader.readMarkdownFile(projectPath)
         const projectStandards = this.parseStandards(file.content)

         // Load global standards
         const globalStandards = await this.loadGlobalStandards()

         // Merge (project overrides global)
         const merged = this.mergeStandards(globalStandards, projectStandards)

         // Cache
         this.projectStandards.set(projectName, merged)

         this.logger.info({ projectName }, 'Project standards loaded')
         return merged

       } catch (error) {
         this.logger.warn({ projectName }, 'No project standards found, using global')
         return await this.loadGlobalStandards()
       }
     }

     /**
      * Get standards for a specific language
      */
     async getLanguageStandards(
       projectName: string,
       language: string
     ): Promise<LanguageStandards | null> {
       const standards = await this.getProjectStandards(projectName)
       return standards.languages.find(l => l.language === language) || null
     }

     /**
      * Get standards for a specific framework
      */
     async getFrameworkStandards(
       projectName: string,
       framework: string
     ): Promise<FrameworkStandards | null> {
       const standards = await this.getProjectStandards(projectName)
       return standards.frameworks.find(f => f.framework === framework) || null
     }

     /**
      * Parse standards from markdown content
      */
     private parseStandards(content: string): CodeStandards {
       return {
         languages: this.parseLanguageStandards(content),
         frameworks: this.parseFrameworkStandards(content),
         naming: this.parseNamingConventions(content),
         formatting: this.parseFormattingRules(content),
         testing: this.parseTestingStandards(content),
         documentation: this.parseDocumentationStandards(content),
         security: this.parseSecurityStandards(content)
       }
     }

     /**
      * Parse language-specific standards
      */
     private parseLanguageStandards(content: string): LanguageStandards[] {
       const languages: LanguageStandards[] = []
       
       // Look for sections like "## TypeScript" or "## Python"
       const langRegex = /##\s+(TypeScript|Python|JavaScript|Java|Go|Rust)\s+/gi
       
       let match
       while ((match = langRegex.exec(content)) !== null) {
         const language = match[1]
         const sectionStart = match.index
         const nextSection = content.indexOf('##', sectionStart + 1)
         const sectionEnd = nextSection === -1 ? content.length : nextSection
         const section = content.slice(sectionStart, sectionEnd)

         languages.push({
           language,
           version: this.extractVersion(section),
           style: this.extractStyle(section),
           linting: {},
           conventions: this.extractConventions(section),
           antiPatterns: this.extractAntiPatterns(section)
         })
       }

       return languages
     }

     /**
      * Parse framework standards
      */
     private parseFrameworkStandards(content: string): FrameworkStandards[] {
       return []
     }

     /**
      * Extract version from section
      */
     private extractVersion(section: string): string {
       const match = /Version:\s*(.+?)(?:\n|$)/i.exec(section)
       return match ? match[1].trim() : 'latest'
     }

     /**
      * Extract style from section
      */
     private extractStyle(section: string): string {
       const match = /Style:\s*(.+?)(?:\n|$)/i.exec(section)
       return match ? match[1].trim() : 'standard'
     }

     /**
      * Extract conventions
      */
     private extractConventions(section: string): string[] {
       const conventions: string[] = []
       const listRegex = /^[-*]\s+(.+)$/gm
       
       let match
       while ((match = listRegex.exec(section)) !== null) {
         conventions.push(match[1].trim())
       }

       return conventions
     }

     /**
      * Extract anti-patterns
      */
     private extractAntiPatterns(section: string): string[] {
       const antiPatternsSection = /Anti-Patterns?:(.+?)(?=\n##|$)/is.exec(section)
       if (!antiPatternsSection) return []

       const patterns: string[] = []
       const listRegex = /^[-*]\s+(.+)$/gm
       
       let match
       while ((match = listRegex.exec(antiPatternsSection[1])) !== null) {
         patterns.push(match[1].trim())
       }

       return patterns
     }

     private parseNamingConventions(content: string): any {
       return {}
     }

     private parseFormattingRules(content: string): any {
       return {}
     }

     private parseTestingStandards(content: string): any {
       return {}
     }

     private parseDocumentationStandards(content: string): any {
       return {}
     }

     private parseSecurityStandards(content: string): any {
       return {}
     }

     /**
      * Merge standards with overrides
      */
     private mergeStandards(
       base: CodeStandards,
       override: CodeStandards
     ): CodeStandards {
       return {
         languages: this.mergeLanguageStandards(base.languages, override.languages),
         frameworks: this.mergeFrameworkStandards(base.frameworks, override.frameworks),
         naming: { ...base.naming, ...override.naming },
         formatting: { ...base.formatting, ...override.formatting },
         testing: { ...base.testing, ...override.testing },
         documentation: { ...base.documentation, ...override.documentation },
         security: { ...base.security, ...override.security }
       }
     }

     private mergeLanguageStandards(
       base: LanguageStandards[],
       override: LanguageStandards[]
     ): LanguageStandards[] {
       const merged = [...base]

       for (const overrideStd of override) {
         const index = merged.findIndex(s => s.language === overrideStd.language)
         if (index >= 0) {
           merged[index] = overrideStd // Override completely
         } else {
           merged.push(overrideStd) // Add new
         }
       }

       return merged
     }

     private mergeFrameworkStandards(
       base: FrameworkStandards[],
       override: FrameworkStandards[]
     ): FrameworkStandards[] {
       const merged = [...base]

       for (const overrideStd of override) {
         const index = merged.findIndex(s => s.framework === overrideStd.framework)
         if (index >= 0) {
           merged[index] = overrideStd
         } else {
           merged.push(overrideStd)
         }
       }

       return merged
     }

     /**
      * Get default standards
      */
     private getDefaultStandards(): CodeStandards {
       return {
         languages: [
           {
             language: 'TypeScript',
             version: 'latest',
             style: 'standard',
             linting: {},
             conventions: [
               'Use strict mode',
               'Prefer const over let',
               'Use async/await over promises',
               'Add JSDoc comments for public APIs'
             ],
             antiPatterns: [
               'Using any type',
               'Ignoring error handling',
               'Deep nesting'
             ]
           }
         ],
         frameworks: [],
         naming: {},
         formatting: {},
         testing: {},
         documentation: {},
         security: {}
       }
     }

     /**
      * Clear cache
      */
     clearCache(): void {
       this.projectStandards.clear()
       this.globalStandards = null
       this.logger.debug('Standards cache cleared')
     }
   }
   ```

---

## Task 5.4: Implement Progress Tracker

### Objective
Monitor and report project development progress accurately.

### Requirements

1. **Create Progress Tracker**

   Create `src/context/progress-tracker.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { VaultManager } from '@/vault'
   import type { ProgressState, TaskSummary, Blocker } from './types'

   export class ProgressTracker {
     private logger: Logger
     private vault: VaultManager

     constructor(logger: Logger, vault: VaultManager) {
       this.logger = logger.child({ component: 'progress-tracker' })
       this.vault = vault
     }

     /**
      * Get current progress for a project
      */
     async getProgress(projectName: string): Promise<ProgressState> {
       try {
         const progressPath = `${this.vault.paths.projects}/${projectName}/progress.md`
         const file = await this.vault.reader.readMarkdownFile(progressPath)

         return {
           currentPhase: file.frontmatter.current_phase || 'unknown',
           completionPercentage: file.frontmatter.completion_percentage || 0,
           completedTasks: this.parseCompletedTasks(file.content),
           currentTasks: this.parseCurrentTasks(file.content),
           nextSteps: this.extractNextSteps(file.content),
           blockers: this.parseBlockers(file.content),
           velocity: this.calculateVelocity(file.content)
         }

       } catch (error) {
         this.logger.error({ error, projectName }, 'Failed to get progress')
         return this.createEmptyProgress()
       }
     }

     /**
      * Update progress state
      */
     async updateProgress(
       projectName: string,
       updates: Partial<ProgressState>
     ): Promise<void> {
       try {
         const progressPath = `${this.vault.paths.projects}/${projectName}/progress.md`

         // Update frontmatter
         await this.vault.writer.updateFrontmatter(progressPath, {
           current_phase: updates.currentPhase,
           completion_percentage: updates.completionPercentage,
           last_updated: new Date().toISOString().split('T')[0]
         })

         this.logger.info({ projectName }, 'Progress updated')

       } catch (error) {
         this.logger.error({ error, projectName }, 'Failed to update progress')
         throw error
       }
     }

     /**
      * Add completed task
      */
     async addCompletedTask(
       projectName: string,
       task: TaskSummary
     ): Promise<void> {
       try {
         const progressPath = `${this.vault.paths.projects}/${projectName}/progress.md`

         const entry = `\n- [x] ${task.title} (completed ${task.completedAt?.toLocaleDateString()})`

         await this.vault.writer.appendContent(progressPath, entry, '\n')

         this.logger.info({ projectName, task: task.title }, 'Task marked complete')

       } catch (error) {
         this.logger.error({ error, projectName }, 'Failed to add completed task')
         throw error
       }
     }

     /**
      * Parse completed tasks from content
      */
     private parseCompletedTasks(content: string): TaskSummary[] {
       const tasks: TaskSummary[] = []
       const completedRegex = /^[-*]\s+\[x\]\s+(.+?)(?:\(completed (.+?)\))?$/gim

       let match
       while ((match = completedRegex.exec(content)) !== null) {
         tasks.push({
           id: this.generateTaskId(match[1]),
           title: match[1].trim(),
           status: 'done',
           completedAt: match[2] ? new Date(match[2]) : undefined
         })
       }

       return tasks
     }

     /**
      * Parse current tasks
      */
     private parseCurrentTasks(content: string): TaskSummary[] {
       const tasks: TaskSummary[] = []
       const currentRegex = /^[-*]\s+\[([ >])\]\s+(.+?)$/gim

       let match
       while ((match = currentRegex.exec(content)) !== null) {
         const status = match[1] === '>' ? 'in-progress' : 'todo'
         tasks.push({
           id: this.generateTaskId(match[2]),
           title: match[2].trim(),
           status
         })
       }

       return tasks
     }

     /**
      * Extract next steps
      */
     private extractNextSteps(content: string): string[] {
       const section = /##\s+Next Steps\s+(.+?)(?=\n##|$)/is.exec(content)
       if (!section) return []

       const steps: string[] = []
       const listRegex = /^[-*]\s+(.+)$/gm

       let match
       while ((match = listRegex.exec(section[1])) !== null) {
         steps.push(match[1].trim())
       }

       return steps
     }

     /**
      * Parse blockers
      */
     private parseBlockers(content: string): Blocker[] {
       const section = /##\s+Blockers\s+(.+?)(?=\n##|$)/is.exec(content)
       if (!section) return []

       const blockers: Blocker[] = []
       const blockerRegex = /^[-*]\s+\[(\w+)\]\s+(.+?)(?:\(since (.+?)\))?$/gim

       let match
       while ((match = blockerRegex.exec(section[1])) !== null) {
         blockers.push({
           description: match[2].trim(),
           severity: match[1].toLowerCase() as any,
           since: match[3] ? new Date(match[3]) : new Date()
         })
       }

       return blockers
     }

     /**
      * Calculate development velocity
      */
     private calculateVelocity(content: string): number {
       const completedTasks = this.parseCompletedTasks(content)
       
       if (completedTasks.length === 0) return 0

       // Calculate tasks completed in last 7 days
       const oneWeekAgo = new Date()
       oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

       const recentTasks = completedTasks.filter(task => 
         task.completedAt && task.completedAt >= oneWeekAgo
       )

       return recentTasks.length
     }

     private generateTaskId(title: string): string {
       return title
         .toLowerCase()
         .replace(/[^a-z0-9]+/g, '-')
         .slice(0, 50)
     }

     private createEmptyProgress(): ProgressState {
       return {
         currentPhase: 'unknown',
         completionPercentage: 0,
         completedTasks: [],
         currentTasks: [],
         nextSteps: [],
         blockers: [],
         velocity: 0
       }
     }
   }
   ```

---

## Task 5.5: Create Context Invalidation System

### Objective
Detect when cached context is stale and needs refresh.

### Requirements

1. **Create Cache Manager**

   Create `src/context/cache-manager.ts`:
   ```typescript
   import type { Logger } from '@/utils/logger'
   import type { AssembledContext } from './types'

   interface CacheEntry {
     context: AssembledContext
     cachedAt: Date
     ttl: number // Time to live in seconds
     dependencies: string[] // File paths this context depends on
   }

   export class ContextCacheManager {
     private cache: Map<string, CacheEntry>
     private logger: Logger
     private defaultTTL: number = 3600 // 1 hour

     constructor(logger: Logger) {
       this.logger = logger.child({ component: 'context-cache' })
       this.cache = new Map()
     }

     /**
      * Get cached context if valid
      */
     get(projectName: string): AssembledContext | null {
       const entry = this.cache.get(projectName)

       if (!entry) {
         this.logger.debug({ projectName }, 'Cache miss')
         return null
       }

       // Check if expired
       const age = Date.now() - entry.cachedAt.getTime()
       if (age > entry.ttl * 1000) {
         this.logger.debug({ projectName, age }, 'Cache expired')
         this.cache.delete(projectName)
         return null
       }

       this.logger.debug({ projectName }, 'Cache hit')
       return entry.context
     }

     /**
      * Store context in cache
      */
     set(
       projectName: string,
       context: AssembledContext,
       dependencies: string[],
       ttl: number = this.defaultTTL
     ): void {
       this.cache.set(projectName, {
         context,
         cachedAt: new Date(),
         ttl,
         dependencies
       })

       this.logger.debug({ projectName, ttl }, 'Context cached')
     }

     /**
      * Invalidate cache for a project
      */
     invalidate(projectName: string): void {
       this.cache.delete(projectName)
       this.logger.info({ projectName }, 'Cache invalidated')
     }

     /**
      * Invalidate cache based on file path
      */
     invalidateByFile(filePath: string): void {
       let invalidatedCount = 0

       for (const [projectName, entry] of this.cache) {
         if (entry.dependencies.some(dep => filePath.includes(dep))) {
           this.cache.delete(projectName)
           invalidatedCount++
         }
       }

       if (invalidatedCount > 0) {
         this.logger.info(
           { filePath, count: invalidatedCount },
           'Cache invalidated by file change'
         )
       }
     }

     /**
      * Clear all cache
      */
     clear(): void {
       this.cache.clear()
       this.logger.info('All cache cleared')
     }

     /**
      * Get cache statistics
      */
     getStats() {
       const entries = Array.from(this.cache.values())
       const now = Date.now()

       return {
         size: this.cache.size,
         entries: Array.from(this.cache.keys()),
         avgAge: entries.length > 0
           ? entries.reduce((sum, e) => sum + (now - e.cachedAt.getTime()), 0) / entries.length / 1000
           : 0
       }
     }
   }
   ```

---

## Integration

### Create Context Manager

Create `src/context/index.ts`:
```typescript
import type { Logger } from '@/utils/logger'
import type { VaultManager } from '@/vault'
import type { MemoryManager } from '@/memory'
import { ContextAssembler } from './assembler'
import { ContextFormatter } from './formatter'
import { StandardsManager } from './standards-manager'
import { ProgressTracker } from './progress-tracker'
import { ContextCacheManager } from './cache-manager'
import type { ContextOptions, AssembledContext } from './types'

export * from './types'
export * from './assembler'
export * from './formatter'
export * from './standards-manager'
export * from './progress-tracker'
export * from './cache-manager'

export class ContextManager {
  readonly assembler: ContextAssembler
  readonly formatter: ContextFormatter
  readonly standards: StandardsManager
  readonly progress: ProgressTracker
  readonly cache: ContextCacheManager

  private logger: Logger

  constructor(
    logger: Logger,
    vault: VaultManager,
    memory: MemoryManager
  ) {
    this.logger = logger.child({ component: 'context-manager' })

    this.assembler = new ContextAssembler(logger, vault, memory)
    this.formatter = ContextFormatter
    this.standards = new StandardsManager(logger, vault)
    this.progress = new ProgressTracker(logger, vault)
    this.cache = new ContextCacheManager(logger)
  }

  /**
   * Get context for a project (with caching)
   */
  async getContext(
    projectName: string,
    options?: ContextOptions
  ): Promise<AssembledContext> {
    // Check cache first
    const cached = this.cache.get(projectName)
    if (cached && !options?.maxTokens) {
      return cached
    }

    // Assemble fresh context
    const context = await this.assembler.assembleContext(projectName, options)

    // Cache it
    const dependencies = context.metadata.sources
    this.cache.set(projectName, context, dependencies)

    return context
  }

  /**
   * Get formatted context ready for Claude Code
   */
  async getFormattedContext(
    projectName: string,
    options?: ContextOptions
  ): Promise<string> {
    const context = await this.getContext(projectName, options)
    return this.formatter.format(context)
  }

  /**
   * Invalidate context cache
   */
  invalidateContext(projectName: string): void {
    this.cache.invalidate(projectName)
    this.standards.clearCache()
  }

  /**
   * Get manager statistics
   */
  getStats() {
    return {
      cache: this.cache.getStats()
    }
  }
}
```

---

## Testing Phase 5

Create `tests/context/assembler.test.ts`:
```typescript
import { describe, test, expect } from 'bun:test'
import { ContextManager } from '@/context'
import { VaultManager } from '@/vault'
import { MemoryManager } from '@/memory'
import { createLogger } from '@/utils/logger'

describe('ContextManager', () => {
  // Setup test dependencies...

  test('should assemble context for project', async () => {
    // Test context assembly
  })

  test('should cache contexts', async () => {
    // Test caching
  })

  test('should invalidate stale cache', async () => {
    // Test invalidation
  })
})
```

---

## Acceptance Criteria for Phase 5

- [ ] Context structure defined and validated
- [ ] Context assembler combines all sources
- [ ] Standards manager loads and merges standards
- [ ] Progress tracker monitors project state
- [ ] Cache invalidation works correctly
- [ ] Token budget management works
- [ ] Context formatting is readable
- [ ] All tests pass

---

## Next Steps After Phase 5

1. Test context assembly with real projects
2. Verify cache invalidation on file changes
3. Check token budget management
4. Commit: `git commit -m "Phase 5: Context Management complete"`
5. Tag: `git tag v0.5.0-phase5`
6. Proceed to **Phase 6: Tool Implementation**

---

## Summary

Phase 5 creates:
- ✅ Hierarchical context structure
- ✅ Intelligent context assembly
- ✅ Code standards management
- ✅ Progress tracking
- ✅ Smart cache invalidation

**Time Estimate**: 10-12 hours

**MVP is 62.5% done!** One more phase and tools become real! 🎉

Ready to organize the knowledge! Start with Task 5.1. 🚀
