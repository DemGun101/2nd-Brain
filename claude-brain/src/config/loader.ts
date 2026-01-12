import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { ConfigSchema, type Config, type PartialConfig } from './schema'
import { defaultConfig } from './defaults'

const CONFIG_FILE_NAME = '.claudebrainrc.json'

/** Load configuration from a JSON file if it exists */
function loadFromFile(basePath: string): PartialConfig {
  const configPath = resolve(basePath, CONFIG_FILE_NAME)

  if (!existsSync(configPath)) {
    return {}
  }

  try {
    const content = readFileSync(configPath, 'utf-8')
    return JSON.parse(content) as PartialConfig
  } catch (error) {
    console.warn(`Warning: Failed to parse config file at ${configPath}:`, error)
    return {}
  }
}

/** Load configuration from environment variables */
function loadFromEnv(): PartialConfig {
  loadEnv()

  const config: PartialConfig = {}

  if (process.env.VAULT_PATH) {
    config.vaultPath = process.env.VAULT_PATH
  }
  if (process.env.MCP_SERVER_NAME) {
    config.serverName = process.env.MCP_SERVER_NAME
  }
  if (process.env.MCP_SERVER_VERSION) {
    config.serverVersion = process.env.MCP_SERVER_VERSION
  }
  if (process.env.LOG_LEVEL) {
    config.logLevel = process.env.LOG_LEVEL as Config['logLevel']
  }
  if (process.env.LOG_FILE_PATH) {
    config.logFilePath = process.env.LOG_FILE_PATH
  }
  if (process.env.DB_PATH) {
    config.dbPath = process.env.DB_PATH
  }
  if (process.env.PORT) {
    config.port = parseInt(process.env.PORT, 10)
  }
  if (process.env.ENABLE_FILE_WATCH) {
    config.enableFileWatch = process.env.ENABLE_FILE_WATCH === 'true'
  }
  if (process.env.CACHE_SIZE) {
    config.cacheSize = parseInt(process.env.CACHE_SIZE, 10)
  }
  if (process.env.NODE_ENV) {
    config.nodeEnv = process.env.NODE_ENV as Config['nodeEnv']
  }

  return config
}

/** Merge multiple partial configs, later values override earlier */
function mergeConfigs(...configs: PartialConfig[]): PartialConfig {
  return configs.reduce((acc, config) => {
    return { ...acc, ...Object.fromEntries(Object.entries(config).filter(([_, v]) => v !== undefined)) }
  }, {})
}

/** Load and validate configuration from all sources */
export async function loadConfig(basePath: string = process.cwd()): Promise<Config> {
  const fileConfig = loadFromFile(basePath)
  const envConfig = loadFromEnv()

  const merged = mergeConfigs(defaultConfig, fileConfig, envConfig)

  const result = ConfigSchema.safeParse(merged)

  if (!result.success) {
    const errors = result.error.errors
      .map(e => `  - ${e.path.join('.')}: ${e.message}`)
      .join('\n')
    throw new Error(`Configuration validation failed:\n${errors}`)
  }

  return result.data
}

/** Validate a partial configuration object */
export function validateConfig(config: unknown): config is Config {
  return ConfigSchema.safeParse(config).success
}

/** Get the path to the config file */
export function getConfigFilePath(basePath: string = process.cwd()): string {
  return resolve(basePath, CONFIG_FILE_NAME)
}
