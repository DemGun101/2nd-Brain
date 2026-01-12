# Claude Brain - Phase 2: Obsidian Vault Integration

## Phase 1 Completion Status ✅

Excellent progress! Phase 1 is complete with all components verified:
- ✅ MCP server with stdio transport working
- ✅ All 6 tools defined and registered
- ✅ Request routing and handlers implemented
- ✅ Protocol utilities (formatters, validators, error handlers)
- ✅ 61 tests passing
- ✅ Build produces 1.0 MB bundle

**Project Progress:**
- **MVP Progress**: 25% complete (2/8 critical phases done)
- **Full Project**: 12.5% complete (2/16 total phases done)

```
Progress Bar:
MVP:  ██████░░░░░░░░░░░░░░░░░░ 25% (Phase 0-1 done, 2-7 remaining)
Full: ███░░░░░░░░░░░░░░░░░░░░░ 12.5% (Phase 0-1 done, 2-16 remaining)

Current Stage: Foundation → Vault Integration → Memory → Context → Tools
                    ✅              ✅           ⬅ YOU ARE HERE
```

---

## Your Mission: Phase 2 - Obsidian Vault Integration

Phase 2 connects your system to the Obsidian vault where all project knowledge lives. This is the "file system brain" that stores context, decisions, progress, and standards in human-readable markdown.

### What You'll Build

The vault integration will:
1. Define standardized directory structure for projects
2. Read markdown files safely with frontmatter parsing
3. Write/update files atomically without corruption
4. Watch for file changes in real-time
5. Query across vault by text, tags, dates, and links

### Architecture for This Phase

```
┌─────────────────────────────────────────────┐
│  MCP Server (Phase 1)                       │
│  - Uses vault integration to get data       │
└─────────────┬───────────────────────────────┘
              │
┌─────────────▼───────────────────────────────┐
│  Vault Integration Layer                    │
│  ┌────────────────────────────────────────┐ │
│  │  File Reader                           │ │
│  │  - Read markdown files                 │ │
│  │  - Parse frontmatter                   │ │
│  │  - Cache frequently accessed files     │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  File Writer                           │ │
│  │  - Atomic writes                       │ │
│  │  - Update frontmatter                  │ │
│  │  - Backup before modify                │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  File Watcher                          │ │
│  │  - Detect file changes                 │ │
│  │  - Emit change events                  │ │
│  │  - Debounce rapid changes              │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Query Engine                          │ │
│  │  - Search by text, tags, dates         │ │
│  │  - Traverse link graph                 │ │
│  │  - Filter and rank results             │ │
│  └────────────────────────────────────────┘ │
└──────────┬──────────────────────────────────┘
           │
┌──────────▼──────────────────────────────────┐
│  Obsidian Vault (File System)              │
│  Projects/                                  │
│  ├── project-name/                          │
│  │   ├── context.md                         │
│  │   ├── decisions.md                       │
│  │   ├── progress.md                        │
│  │   └── standards.md                       │
│  Global/                                    │
│  Templates/                                 │
│  Memory/                                    │
└─────────────────────────────────────────────┘
```

---

## Task 2.1: Design Vault Directory Structure

### Objective
Define standardized Obsidian vault organization that's both human-friendly and machine-readable.

### Requirements

1. **Create Vault Structure Documentation**

   Create `docs/vault-structure.md`:
   ```markdown
   # Claude Brain Vault Structure
   
   ## Overview
   This document defines the standardized directory structure for Claude Brain's
   Obsidian vault integration. The structure is designed to be both human-readable
   and machine-parseable.
   
   ## Directory Layout
   
   ```
   YourVault/
   ├── Projects/              # All project contexts
   │   ├── project-name/
   │   │   ├── context.md     # Project overview, goals, tech stack
   │   │   ├── decisions.md   # Architectural and technical decisions
   │   │   ├── progress.md    # Current state, completed tasks, next steps
   │   │   └── standards.md   # Project-specific coding standards
   │   └── another-project/
   │       └── ...
   ├── Global/                # Cross-project resources
   │   ├── standards.md       # Global coding standards
   │   └── patterns.md        # Reusable patterns and practices
   ├── Templates/             # File templates
   │   ├── project-context.md
   │   ├── decision-log.md
   │   └── progress-tracker.md
   └── Memory/                # Semantic memory storage (managed by system)
       └── decisions/         # Individual decision files for embeddings
   ```
   
   ## File Naming Conventions
   - Use kebab-case for all files and directories
   - No spaces in names (use hyphens)
   - All markdown files use `.md` extension
   - Date format: YYYY-MM-DD for dated files
   
   ## Frontmatter Schema
   
   All files should include YAML frontmatter with metadata:
   
   ### context.md
   ```yaml
   ---
   type: project-context
   project: project-name
   status: active | planning | archived
   created: YYYY-MM-DD
   updated: YYYY-MM-DD
   tech_stack:
     - TypeScript
     - React
     - Node.js
   tags:
     - web
     - frontend
   ---
   ```
   
   ### decisions.md
   ```yaml
   ---
   type: decision-log
   project: project-name
   decision_count: 0
   last_updated: YYYY-MM-DD
   ---
   ```
   
   ### progress.md
   ```yaml
   ---
   type: progress-tracker
   project: project-name
   status: in-progress | blocked | completed
   current_phase: phase-name
   completion_percentage: 0
   last_updated: YYYY-MM-DD
   ---
   ```
   
   ### standards.md
   ```yaml
   ---
   type: coding-standards
   project: project-name
   languages:
     - TypeScript
     - Python
   frameworks:
     - React
   last_updated: YYYY-MM-DD
   ---
   ```
   ```

2. **Create Vault Structure Types**

   Create `src/vault/types.ts`:
   ```typescript
   export interface VaultPaths {
     root: string
     projects: string
     global: string
     templates: string
     memory: string
   }

   export interface ProjectPaths {
     root: string
     context: string
     decisions: string
     progress: string
     standards: string
   }

   export interface Frontmatter {
     type: string
     project?: string
     status?: string
     created?: string
     updated?: string
     tags?: string[]
     [key: string]: any
   }

   export interface MarkdownFile {
     path: string
     frontmatter: Frontmatter
     content: string
     rawContent: string
   }

   export interface ProjectMetadata {
     name: string
     status: 'active' | 'planning' | 'archived'
     techStack: string[]
     tags: string[]
     created: Date
     updated: Date
   }

   export interface VaultStructureConfig {
     projectsDir: string
     globalDir: string
     templatesDir: string
     memoryDir: string
   }
   ```

3. **Create Vault Path Utilities**

   Create `src/vault/paths.ts`:
   ```typescript
   import path from 'path'
   import type { VaultPaths, ProjectPaths } from './types'

   export class VaultPathUtils {
     /**
      * Get all vault paths from root
      */
     static getVaultPaths(vaultRoot: string): VaultPaths {
       return {
         root: vaultRoot,
         projects: path.join(vaultRoot, 'Projects'),
         global: path.join(vaultRoot, 'Global'),
         templates: path.join(vaultRoot, 'Templates'),
         memory: path.join(vaultRoot, 'Memory')
       }
     }

     /**
      * Get all paths for a specific project
      */
     static getProjectPaths(
       vaultRoot: string,
       projectName: string
     ): ProjectPaths {
       const projectRoot = path.join(vaultRoot, 'Projects', projectName)
       return {
         root: projectRoot,
         context: path.join(projectRoot, 'context.md'),
         decisions: path.join(projectRoot, 'decisions.md'),
         progress: path.join(projectRoot, 'progress.md'),
         standards: path.join(projectRoot, 'standards.md')
       }
     }

     /**
      * Validate project name (kebab-case, no special chars)
      */
     static isValidProjectName(name: string): boolean {
       return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)
     }

     /**
      * Normalize project name to kebab-case
      */
     static normalizeProjectName(name: string): string {
       return name
         .toLowerCase()
         .replace(/[^a-z0-9]+/g, '-')
         .replace(/^-+|-+$/g, '')
     }
   }
   ```

4. **Create Template Files**

   Create `src/vault/templates.ts`:
   ```typescript
   export const TEMPLATES = {
     PROJECT_CONTEXT: `---
type: project-context
project: {{PROJECT_NAME}}
status: planning
created: {{DATE}}
updated: {{DATE}}
tech_stack: []
tags: []
---

# {{PROJECT_TITLE}}

## Overview
<!-- Project description and goals -->

## Tech Stack
<!-- Technologies and frameworks used -->

## Architecture
<!-- High-level architecture overview -->

## Key Decisions
<!-- Link to major architectural decisions -->
`,

     DECISIONS_LOG: `---
type: decision-log
project: {{PROJECT_NAME}}
decision_count: 0
last_updated: {{DATE}}
---

# Decision Log: {{PROJECT_TITLE}}

<!-- Decision entries will be appended below -->
`,

     PROGRESS_TRACKER: `---
type: progress-tracker
project: {{PROJECT_NAME}}
status: in-progress
current_phase: setup
completion_percentage: 0
last_updated: {{DATE}}
---

# Progress: {{PROJECT_TITLE}}

## Current Status
**Phase:** Setup
**Status:** In Progress
**Last Updated:** {{DATE}}

## Completed Tasks
<!-- Tasks will be appended here -->

## Next Steps
<!-- Next steps will be updated here -->

## Blockers
<!-- Any blockers will be noted here -->
`,

     CODING_STANDARDS: `---
type: coding-standards
project: {{PROJECT_NAME}}
languages: []
frameworks: []
last_updated: {{DATE}}
---

# Coding Standards: {{PROJECT_TITLE}}

## General Principles
<!-- General coding principles -->

## Language-Specific Standards
<!-- Standards by language -->

## Framework-Specific Patterns
<!-- Framework-specific patterns and conventions -->

## Common Anti-Patterns to Avoid
<!-- Things to avoid -->
`
   }

   export function renderTemplate(
     template: string,
     variables: Record<string, string>
   ): string {
     let result = template
     for (const [key, value] of Object.entries(variables)) {
       result = result.replace(new RegExp(`{{${key}}}`, 'g'), value)
     }
     return result
   }
   ```

---

## Task 2.2: Implement Vault File Reader

### Objective
Create safe, efficient file reading utilities with caching and frontmatter parsing.

### Requirements

1. **Create File Reader Core**

   Create `src/vault/reader.ts`:
   ```typescript
   import fs from 'fs/promises'
   import path from 'path'
   import matter from 'gray-matter'
   import type { MarkdownFile, Frontmatter } from './types'

   export class VaultReader {
     private cache: Map<string, MarkdownFile>
     private logger: Logger

     constructor(logger: Logger) {
       this.logger = logger.child({ component: 'vault-reader' })
       this.cache = new Map()
     }

     /**
      * Read a markdown file with frontmatter
      */
     async readMarkdownFile(
       filePath: string,
       useCache: boolean = true
     ): Promise<MarkdownFile> {
       // Check cache first
       if (useCache && this.cache.has(filePath)) {
         this.logger.debug({ filePath }, 'Cache hit')
         return this.cache.get(filePath)!
       }

       try {
         // Check if file exists
         await fs.access(filePath)

         // Read file content
         const rawContent = await fs.readFile(filePath, 'utf-8')

         // Parse frontmatter
         const { data, content } = matter(rawContent)

         const result: MarkdownFile = {
           path: filePath,
           frontmatter: data as Frontmatter,
           content: content.trim(),
           rawContent
         }

         // Cache the result
         this.cache.set(filePath, result)

         this.logger.debug({ filePath }, 'File read successfully')
         return result

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to read file')
         throw new Error(`Failed to read file ${filePath}: ${error}`)
       }
     }

     /**
      * Read multiple files
      */
     async readMarkdownFiles(
       filePaths: string[],
       useCache: boolean = true
     ): Promise<MarkdownFile[]> {
       return Promise.all(
         filePaths.map(fp => this.readMarkdownFile(fp, useCache))
       )
     }

     /**
      * Check if file exists
      */
     async fileExists(filePath: string): Promise<boolean> {
       try {
         await fs.access(filePath)
         return true
       } catch {
         return false
       }
     }

     /**
      * Read directory contents
      */
     async readDirectory(
       dirPath: string,
       recursive: boolean = false
     ): Promise<string[]> {
       try {
         const entries = await fs.readdir(dirPath, { withFileTypes: true })
         let files: string[] = []

         for (const entry of entries) {
           const fullPath = path.join(dirPath, entry.name)

           if (entry.isDirectory() && recursive) {
             const subFiles = await this.readDirectory(fullPath, true)
             files = files.concat(subFiles)
           } else if (entry.isFile() && entry.name.endsWith('.md')) {
             files.push(fullPath)
           }
         }

         return files

       } catch (error) {
         this.logger.error({ error, dirPath }, 'Failed to read directory')
         return []
       }
     }

     /**
      * Get all project directories
      */
     async getProjectDirectories(projectsPath: string): Promise<string[]> {
       try {
         const entries = await fs.readdir(projectsPath, { withFileTypes: true })
         return entries
           .filter(entry => entry.isDirectory())
           .map(entry => entry.name)
       } catch (error) {
         this.logger.error({ error, projectsPath }, 'Failed to get projects')
         return []
       }
     }

     /**
      * Invalidate cache for a file
      */
     invalidateCache(filePath: string): void {
       this.cache.delete(filePath)
       this.logger.debug({ filePath }, 'Cache invalidated')
     }

     /**
      * Clear entire cache
      */
     clearCache(): void {
       this.cache.clear()
       this.logger.debug('Cache cleared')
     }

     /**
      * Get cache statistics
      */
     getCacheStats() {
       return {
         size: this.cache.size,
         files: Array.from(this.cache.keys())
       }
     }
   }
   ```

2. **Create Frontmatter Parser Utilities**

   Create `src/vault/frontmatter.ts`:
   ```typescript
   import type { Frontmatter } from './types'

   export class FrontmatterUtils {
     /**
      * Validate required frontmatter fields
      */
     static validateFrontmatter(
       frontmatter: Frontmatter,
       requiredFields: string[]
     ): { valid: boolean; missing: string[] } {
       const missing = requiredFields.filter(
         field => !(field in frontmatter)
       )
       return {
         valid: missing.length === 0,
         missing
       }
     }

     /**
      * Extract project name from frontmatter
      */
     static getProject(frontmatter: Frontmatter): string | undefined {
       return frontmatter.project
     }

     /**
      * Extract status from frontmatter
      */
     static getStatus(
       frontmatter: Frontmatter
     ): string | undefined {
       return frontmatter.status
     }

     /**
      * Extract tags from frontmatter
      */
     static getTags(frontmatter: Frontmatter): string[] {
       const tags = frontmatter.tags
       if (Array.isArray(tags)) {
         return tags.filter(tag => typeof tag === 'string')
       }
       return []
     }

     /**
      * Extract date from frontmatter
      */
     static getDate(
       frontmatter: Frontmatter,
       field: string = 'updated'
     ): Date | undefined {
       const dateStr = frontmatter[field]
       if (typeof dateStr === 'string') {
         const date = new Date(dateStr)
         return isNaN(date.getTime()) ? undefined : date
       }
       return undefined
     }
   }
   ```

---

## Task 2.3: Implement Vault File Writer

### Objective
Create utilities for safely updating vault content with atomic writes and backups.

### Requirements

1. **Create File Writer Core**

   Create `src/vault/writer.ts`:
   ```typescript
   import fs from 'fs/promises'
   import path from 'path'
   import matter from 'gray-matter'
   import type { Frontmatter, MarkdownFile } from './types'

   export class VaultWriter {
     private logger: Logger
     private backupDir: string

     constructor(logger: Logger, backupDir: string) {
       this.logger = logger.child({ component: 'vault-writer' })
       this.backupDir = backupDir
     }

     /**
      * Write markdown file with frontmatter atomically
      */
     async writeMarkdownFile(
       filePath: string,
       frontmatter: Frontmatter,
       content: string,
       createBackup: boolean = true
     ): Promise<void> {
       try {
         // Create backup if file exists and backup is requested
         if (createBackup && await this.fileExists(filePath)) {
           await this.createBackup(filePath)
         }

         // Stringify frontmatter and content
         const fileContent = matter.stringify(content, frontmatter)

         // Ensure directory exists
         await fs.mkdir(path.dirname(filePath), { recursive: true })

         // Write atomically (write to temp file, then rename)
         const tempPath = `${filePath}.tmp`
         await fs.writeFile(tempPath, fileContent, 'utf-8')
         await fs.rename(tempPath, filePath)

         this.logger.info({ filePath }, 'File written successfully')

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to write file')
         throw new Error(`Failed to write file ${filePath}: ${error}`)
       }
     }

     /**
      * Update only the frontmatter of a file
      */
     async updateFrontmatter(
       filePath: string,
       updates: Partial<Frontmatter>
     ): Promise<void> {
       try {
         // Read existing file
         const rawContent = await fs.readFile(filePath, 'utf-8')
         const { data, content } = matter(rawContent)

         // Merge updates
         const newFrontmatter = { ...data, ...updates }

         // Write back
         await this.writeMarkdownFile(
           filePath,
           newFrontmatter,
           content,
           true
         )

         this.logger.info({ filePath }, 'Frontmatter updated')

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to update frontmatter')
         throw error
       }
     }

     /**
      * Append content to a file
      */
     async appendContent(
       filePath: string,
       newContent: string,
       separator: string = '\n\n'
     ): Promise<void> {
       try {
         // Read existing file
         const rawContent = await fs.readFile(filePath, 'utf-8')
         const { data, content } = matter(rawContent)

         // Append new content
         const updatedContent = content + separator + newContent

         // Write back
         await this.writeMarkdownFile(
           filePath,
           data,
           updatedContent,
           true
         )

         this.logger.info({ filePath }, 'Content appended')

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to append content')
         throw error
       }
     }

     /**
      * Create a backup of a file
      */
     private async createBackup(filePath: string): Promise<void> {
       try {
         const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
         const basename = path.basename(filePath)
         const backupPath = path.join(
           this.backupDir,
           `${basename}.${timestamp}.bak`
         )

         await fs.mkdir(this.backupDir, { recursive: true })
         await fs.copyFile(filePath, backupPath)

         this.logger.debug({ filePath, backupPath }, 'Backup created')

       } catch (error) {
         this.logger.warn({ error, filePath }, 'Failed to create backup')
         // Don't throw - backup failure shouldn't prevent write
       }
     }

     /**
      * Check if file exists
      */
     private async fileExists(filePath: string): Promise<boolean> {
       try {
         await fs.access(filePath)
         return true
       } catch {
         return false
       }
     }

     /**
      * Delete a file
      */
     async deleteFile(
       filePath: string,
       createBackup: boolean = true
     ): Promise<void> {
       try {
         if (createBackup) {
           await this.createBackup(filePath)
         }

         await fs.unlink(filePath)
         this.logger.info({ filePath }, 'File deleted')

       } catch (error) {
         this.logger.error({ error, filePath }, 'Failed to delete file')
         throw error
       }
     }

     /**
      * Create directory structure for a new project
      */
     async createProjectStructure(
       projectPath: string,
       projectName: string
     ): Promise<void> {
       try {
         await fs.mkdir(projectPath, { recursive: true })

         const date = new Date().toISOString().split('T')[0]
         const variables = {
           PROJECT_NAME: projectName,
           PROJECT_TITLE: projectName.split('-').map(
             w => w.charAt(0).toUpperCase() + w.slice(1)
           ).join(' '),
           DATE: date
         }

         // Create each file from template
         const files = [
           { name: 'context.md', template: TEMPLATES.PROJECT_CONTEXT },
           { name: 'decisions.md', template: TEMPLATES.DECISIONS_LOG },
           { name: 'progress.md', template: TEMPLATES.PROGRESS_TRACKER },
           { name: 'standards.md', template: TEMPLATES.CODING_STANDARDS }
         ]

         for (const file of files) {
           const content = renderTemplate(file.template, variables)
           const filePath = path.join(projectPath, file.name)
           
           // Parse the rendered template to separate frontmatter and content
           const { data, content: body } = matter(content)
           
           await this.writeMarkdownFile(filePath, data, body, false)
         }

         this.logger.info({ projectPath }, 'Project structure created')

       } catch (error) {
         this.logger.error({ error, projectPath }, 'Failed to create project')
         throw error
       }
     }
   }
   ```

---

## Task 2.4: Create Vault File Watcher

### Objective
Monitor vault for changes and emit events for real-time synchronization.

### Requirements

1. **Create File Watcher**

   Create `src/vault/watcher.ts`:
   ```typescript
   import { watch, FSWatcher } from 'fs'
   import path from 'path'
   import { EventEmitter } from 'events'

   export type FileChangeType = 'created' | 'modified' | 'deleted'

   export interface FileChangeEvent {
     type: FileChangeType
     path: string
     timestamp: Date
   }

   export class VaultWatcher extends EventEmitter {
     private watchers: Map<string, FSWatcher>
     private logger: Logger
     private debounceTimers: Map<string, NodeJS.Timeout>
     private debounceMs: number

     constructor(logger: Logger, debounceMs: number = 500) {
       super()
       this.logger = logger.child({ component: 'vault-watcher' })
       this.watchers = new Map()
       this.debounceTimers = new Map()
       this.debounceMs = debounceMs
     }

     /**
      * Start watching a directory
      */
     watch(dirPath: string, recursive: boolean = true): void {
       if (this.watchers.has(dirPath)) {
         this.logger.warn({ dirPath }, 'Already watching directory')
         return
       }

       try {
         const watcher = watch(
           dirPath,
           { recursive },
           (eventType, filename) => {
             if (!filename || !filename.endsWith('.md')) {
               return
             }

             const fullPath = path.join(dirPath, filename)
             this.handleFileChange(eventType, fullPath)
           }
         )

         this.watchers.set(dirPath, watcher)
         this.logger.info({ dirPath, recursive }, 'Started watching directory')

       } catch (error) {
         this.logger.error({ error, dirPath }, 'Failed to start watching')
       }
     }

     /**
      * Stop watching a directory
      */
     unwatch(dirPath: string): void {
       const watcher = this.watchers.get(dirPath)
       if (watcher) {
         watcher.close()
         this.watchers.delete(dirPath)
         this.logger.info({ dirPath }, 'Stopped watching directory')
       }
     }

     /**
      * Stop all watchers
      */
     unwatchAll(): void {
       for (const [dirPath, watcher] of this.watchers) {
         watcher.close()
         this.logger.debug({ dirPath }, 'Watcher closed')
       }
       this.watchers.clear()
       
       // Clear all debounce timers
       for (const timer of this.debounceTimers.values()) {
         clearTimeout(timer)
       }
       this.debounceTimers.clear()

       this.logger.info('All watchers stopped')
     }

     /**
      * Handle file change with debouncing
      */
     private handleFileChange(eventType: string, filePath: string): void {
       // Clear existing timer for this file
       const existingTimer = this.debounceTimers.get(filePath)
       if (existingTimer) {
         clearTimeout(existingTimer)
       }

       // Set new timer
       const timer = setTimeout(() => {
         this.emitFileChange(eventType, filePath)
         this.debounceTimers.delete(filePath)
       }, this.debounceMs)

       this.debounceTimers.set(filePath, timer)
     }

     /**
      * Emit file change event
      */
     private emitFileChange(eventType: string, filePath: string): void {
       // Determine change type
       let changeType: FileChangeType
       if (eventType === 'rename') {
         // Check if file still exists to determine if created or deleted
         changeType = 'modified' // Simplified for now
       } else {
         changeType = 'modified'
       }

       const event: FileChangeEvent = {
         type: changeType,
         path: filePath,
         timestamp: new Date()
       }

       this.logger.debug({ event }, 'File change detected')
       this.emit('change', event)
       this.emit(changeType, event)
     }

     /**
      * Get watcher status
      */
     getStatus() {
       return {
         watching: Array.from(this.watchers.keys()),
         activeDebounces: this.debounceTimers.size
       }
     }
   }
   ```

---

## Task 2.5: Build Vault Query Engine

### Objective
Create powerful search and query capabilities across the entire vault.

### Requirements

1. **Create Query Engine**

   Create `src/vault/query.ts`:
   ```typescript
   import path from 'path'
   import type { MarkdownFile, Frontmatter } from './types'
   import { VaultReader } from './reader'
   import { FrontmatterUtils } from './frontmatter'

   export interface QueryOptions {
     text?: string           // Full-text search
     tags?: string[]         // Filter by tags
     status?: string         // Filter by status
     project?: string        // Filter by project
     dateRange?: {           // Filter by date range
       start?: Date
       end?: Date
     }
     limit?: number          // Max results
   }

   export interface QueryResult {
     file: MarkdownFile
     score: number           // Relevance score
     matches: string[]       // Matched terms
   }

   export class VaultQuery {
     private reader: VaultReader
     private logger: Logger

     constructor(reader: VaultReader, logger: Logger) {
       this.reader = reader
       this.logger = logger.child({ component: 'vault-query' })
     }

     /**
      * Query vault with multiple filters
      */
     async query(
       vaultPath: string,
       options: QueryOptions
     ): Promise<QueryResult[]> {
       try {
         // Get all markdown files
         const projectsPath = path.join(vaultPath, 'Projects')
         const files = await this.reader.readDirectory(projectsPath, true)

         // Read all files
         const markdownFiles = await Promise.all(
           files.map(f => this.reader.readMarkdownFile(f))
         )

         // Filter and score
         let results = markdownFiles
           .map(file => this.scoreFile(file, options))
           .filter(result => result.score > 0)

         // Sort by score (descending)
         results.sort((a, b) => b.score - a.score)

         // Apply limit
         if (options.limit) {
           results = results.slice(0, options.limit)
         }

         this.logger.debug(
           { options, resultCount: results.length },
           'Query executed'
         )

         return results

       } catch (error) {
         this.logger.error({ error, options }, 'Query failed')
         return []
       }
     }

     /**
      * Score a file against query options
      */
     private scoreFile(
       file: MarkdownFile,
       options: QueryOptions
     ): QueryResult {
       let score = 0
       const matches: string[] = []

       // Text search
       if (options.text) {
         const searchTerms = options.text.toLowerCase().split(/\s+/)
         const content = file.content.toLowerCase()
         
         for (const term of searchTerms) {
           if (content.includes(term)) {
             score += 10
             matches.push(term)
           }
         }
       }

       // Tag filter
       if (options.tags && options.tags.length > 0) {
         const fileTags = FrontmatterUtils.getTags(file.frontmatter)
         const matchedTags = options.tags.filter(tag => 
           fileTags.includes(tag)
         )
         
         if (matchedTags.length > 0) {
           score += matchedTags.length * 20
           matches.push(...matchedTags.map(t => `tag:${t}`))
         } else {
           // No tag match means exclude this file
           return { file, score: 0, matches: [] }
         }
       }

       // Status filter
       if (options.status) {
         const fileStatus = FrontmatterUtils.getStatus(file.frontmatter)
         if (fileStatus === options.status) {
           score += 15
           matches.push(`status:${options.status}`)
         } else {
           return { file, score: 0, matches: [] }
         }
       }

       // Project filter
       if (options.project) {
         const fileProject = FrontmatterUtils.getProject(file.frontmatter)
         if (fileProject === options.project) {
           score += 25
           matches.push(`project:${options.project}`)
         } else {
           return { file, score: 0, matches: [] }
         }
       }

       // Date range filter
       if (options.dateRange) {
         const fileDate = FrontmatterUtils.getDate(file.frontmatter)
         if (fileDate) {
           const { start, end } = options.dateRange
           
           if (start && fileDate < start) {
             return { file, score: 0, matches: [] }
           }
           if (end && fileDate > end) {
             return { file, score: 0, matches: [] }
           }
           
           score += 5
         }
       }

       return { file, score, matches }
     }

     /**
      * Search by text only (simplified)
      */
     async searchText(
       vaultPath: string,
       searchText: string,
       limit: number = 10
     ): Promise<QueryResult[]> {
       return this.query(vaultPath, { text: searchText, limit })
     }

     /**
      * Get files by tag
      */
     async getByTag(
       vaultPath: string,
       tag: string
     ): Promise<QueryResult[]> {
       return this.query(vaultPath, { tags: [tag] })
     }

     /**
      * Get files by project
      */
     async getByProject(
       vaultPath: string,
       project: string
     ): Promise<QueryResult[]> {
       return this.query(vaultPath, { project })
     }
   }
   ```

---

## Integration with Existing Code

### Update `src/vault/index.ts`

Create barrel export:
```typescript
export * from './types'
export * from './paths'
export * from './templates'
export * from './reader'
export * from './writer'
export * from './watcher'
export * from './query'
export * from './frontmatter'

// Convenience class that combines all vault functionality
export class VaultManager {
  readonly reader: VaultReader
  readonly writer: VaultWriter
  readonly watcher: VaultWatcher
  readonly query: VaultQuery
  readonly paths: VaultPaths

  constructor(
    vaultRoot: string,
    logger: Logger,
    backupDir: string = './data/backups'
  ) {
    this.paths = VaultPathUtils.getVaultPaths(vaultRoot)
    this.reader = new VaultReader(logger)
    this.writer = new VaultWriter(logger, backupDir)
    this.watcher = new VaultWatcher(logger)
    this.query = new VaultQuery(this.reader, logger)
  }

  /**
   * Initialize vault (create directories if needed)
   */
  async initialize(): Promise<void> {
    const dirs = [
      this.paths.projects,
      this.paths.global,
      this.paths.templates,
      this.paths.memory
    ]

    for (const dir of dirs) {
      await fs.mkdir(dir, { recursive: true })
    }
  }

  /**
   * Start watching vault for changes
   */
  startWatching(): void {
    this.watcher.watch(this.paths.projects, true)
  }

  /**
   * Stop watching vault
   */
  stopWatching(): void {
    this.watcher.unwatchAll()
  }
}
```

### Install Required Dependencies

```bash
bun add gray-matter
bun add -d @types/node
```

---

## Testing Phase 2

### Create Test Vault Structure

Create `tests/fixtures/vault/`:
```
tests/fixtures/vault/
├── Projects/
│   ├── test-project/
│   │   ├── context.md
│   │   ├── decisions.md
│   │   ├── progress.md
│   │   └── standards.md
│   └── another-project/
│       └── ...
├── Global/
│   └── standards.md
├── Templates/
└── Memory/
```

### Create Tests

Create `tests/vault/reader.test.ts`:
```typescript
import { describe, test, expect, beforeAll } from 'bun:test'
import { VaultReader } from '@/vault/reader'
import { createLogger } from '@/utils/logger'
import path from 'path'

describe('VaultReader', () => {
  let reader: VaultReader
  const testVaultPath = path.join(__dirname, '../fixtures/vault')

  beforeAll(() => {
    const logger = createLogger('debug', './logs/test.log')
    reader = new VaultReader(logger)
  })

  test('should read markdown file with frontmatter', async () => {
    const filePath = path.join(
      testVaultPath,
      'Projects/test-project/context.md'
    )
    const file = await reader.readMarkdownFile(filePath)

    expect(file.frontmatter).toBeDefined()
    expect(file.content).toBeDefined()
    expect(file.path).toBe(filePath)
  })

  test('should cache files', async () => {
    const filePath = path.join(
      testVaultPath,
      'Projects/test-project/context.md'
    )
    
    // First read
    await reader.readMarkdownFile(filePath)
    
    // Check cache
    const stats = reader.getCacheStats()
    expect(stats.size).toBeGreaterThan(0)
  })

  test('should read directory recursively', async () => {
    const projectsPath = path.join(testVaultPath, 'Projects')
    const files = await reader.readDirectory(projectsPath, true)

    expect(files.length).toBeGreaterThan(0)
    expect(files.every(f => f.endsWith('.md'))).toBe(true)
  })
})
```

Create `tests/vault/writer.test.ts`, `tests/vault/watcher.test.ts`, `tests/vault/query.test.ts` similarly.

---

## Acceptance Criteria for Phase 2

Before proceeding to Phase 3, verify:

### Directory Structure
- [ ] Vault structure documentation is complete
- [ ] Path utilities work correctly
- [ ] Project name validation works
- [ ] Templates are properly defined

### File Reading
- [ ] Can read markdown files with frontmatter
- [ ] Frontmatter is parsed correctly
- [ ] File caching works
- [ ] Cache invalidation works
- [ ] Can read directories recursively
- [ ] Can filter for .md files only

### File Writing
- [ ] Can write markdown files atomically
- [ ] Backups are created before modifications
- [ ] Frontmatter is preserved correctly
- [ ] Can append content to files
- [ ] Can update only frontmatter
- [ ] Project structure creation works

### File Watching
- [ ] Can watch directories for changes
- [ ] Change events are emitted
- [ ] Debouncing works (rapid changes are batched)
- [ ] Can start and stop watching
- [ ] Multiple watchers can coexist

### Querying
- [ ] Text search works
- [ ] Tag filtering works
- [ ] Status filtering works
- [ ] Project filtering works
- [ ] Date range filtering works
- [ ] Results are scored and ranked
- [ ] Query limit works

### Integration
- [ ] VaultManager combines all functionality
- [ ] All components work together
- [ ] No memory leaks from watchers
- [ ] All tests pass

---

## Common Issues and Solutions

### Issue: Frontmatter not parsing
**Solution**: Ensure proper YAML syntax with `---` delimiters. Check `gray-matter` configuration.

### Issue: File watcher not triggering
**Solution**: Check if directory exists. Verify `.md` extension filter. Check debounce settings.

### Issue: Cache growing too large
**Solution**: Implement cache size limit and LRU eviction. Add periodic cache clearing.

### Issue: Atomic writes failing
**Solution**: Ensure temp file directory is writable. Check disk space. Verify permissions.

---

## File Structure After Phase 2

```
claude-brain/
├── src/
│   ├── vault/
│   │   ├── types.ts
│   │   ├── paths.ts
│   │   ├── templates.ts
│   │   ├── reader.ts
│   │   ├── writer.ts
│   │   ├── watcher.ts
│   │   ├── query.ts
│   │   ├── frontmatter.ts
│   │   └── index.ts
│   ├── server/
│   ├── tools/
│   ├── config/
│   └── utils/
├── tests/
│   ├── vault/
│   │   ├── reader.test.ts
│   │   ├── writer.test.ts
│   │   ├── watcher.test.ts
│   │   └── query.test.ts
│   └── fixtures/
│       └── vault/
├── docs/
│   └── vault-structure.md
└── ...
```

---

## Next Steps After Phase 2

Once Phase 2 is complete and verified:
1. Create test vault structure to verify everything works
2. Test reading and writing files manually
3. Verify file watcher detects changes
4. Test query functionality with sample data
5. Commit: `git commit -m "Phase 2: Obsidian Vault Integration complete"`
6. Tag: `git tag v0.2.0-phase2`
7. Proceed to **Phase 3: Memory and Embedding System**

---

## Updated Progress

After Phase 2:
- **MVP Progress**: 37.5% complete (3/8 phases)
- **Full Project**: 18.75% complete (3/16 phases)

```
MVP:  █████████░░░░░░░░░░░░░ 37.5%
Full: ████░░░░░░░░░░░░░░░░░░ 18.75%

Foundation → Vault → Memory → Context → Tools
    ✅          ✅      ⬅ NEXT
```

---

## Summary

Phase 2 creates:
- ✅ Standardized vault structure for projects
- ✅ Safe file reading with caching
- ✅ Atomic file writing with backups
- ✅ Real-time file watching with debouncing
- ✅ Powerful query engine for vault search

**Time Estimate**: 8-10 hours

**Completion Signal**: When you can read, write, watch, and query markdown files in your Obsidian vault successfully.

Ready to connect to your knowledge base! Start with Task 2.1 and work sequentially. 🚀
