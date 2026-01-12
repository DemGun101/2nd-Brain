import { z } from 'zod'

/** Log level options for the application */
export const LogLevelSchema = z.enum(['debug', 'info', 'warn', 'error'])
export type LogLevel = z.infer<typeof LogLevelSchema>

/** Main configuration schema for Claude Brain */
export const ConfigSchema = z.object({
  /** Absolute path to the Obsidian vault */
  vaultPath: z.string().min(1, 'Vault path is required'),

  /** MCP server identifier */
  serverName: z.string().default('claude-brain'),

  /** Server version in semver format */
  serverVersion: z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be semver format').default('0.1.0'),

  /** Logging level */
  logLevel: LogLevelSchema.default('info'),

  /** Path to log file */
  logFilePath: z.string().default('./logs/claude-brain.log'),

  /** Path to vector database */
  dbPath: z.string().default('./data/memory.db'),

  /** Port for future HTTP interface */
  port: z.number().int().min(1).max(65535).default(3000),

  /** Enable file watching for vault changes */
  enableFileWatch: z.boolean().default(true),

  /** Cache size in MB for context cache */
  cacheSize: z.number().int().min(1).default(100),

  /** Node environment */
  nodeEnv: z.enum(['development', 'production', 'test']).default('development')
})

export type Config = z.infer<typeof ConfigSchema>

/** Partial config for merging with defaults */
export type PartialConfig = z.input<typeof ConfigSchema>
