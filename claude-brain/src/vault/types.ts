/**
 * Vault Integration Types
 * Type definitions for the Obsidian vault integration layer
 */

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
  type?: string
  project?: string
  status?: string
  created?: string
  updated?: string
  tags?: string[]
  tech_stack?: string[]
  languages?: string[]
  frameworks?: string[]
  decision_count?: number
  last_updated?: string
  current_phase?: string
  completion_percentage?: number
  [key: string]: unknown
}

export interface MarkdownFile {
  path: string
  frontmatter: Frontmatter
  content: string
  rawContent: string
}

export type ProjectStatus = 'active' | 'planning' | 'archived'
export type ProgressStatus = 'in-progress' | 'blocked' | 'completed'

export interface ProjectMetadata {
  name: string
  status: ProjectStatus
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

export interface VaultConfig {
  root: string
  backupDir: string
  cacheEnabled: boolean
  watchEnabled: boolean
  debounceMs: number
}
