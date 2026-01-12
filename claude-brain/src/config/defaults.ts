import type { PartialConfig } from './schema'

/** Default configuration values for Claude Brain */
export const defaultConfig: PartialConfig = {
  serverName: 'claude-brain',
  serverVersion: '0.1.0',
  logLevel: 'info',
  logFilePath: './logs/claude-brain.log',
  dbPath: './data/memory.db',
  port: 3000,
  enableFileWatch: true,
  cacheSize: 100,
  nodeEnv: 'development'
}
