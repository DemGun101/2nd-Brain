import { watch, type FSWatcher } from 'node:fs'
import { EventEmitter } from 'node:events'
import { loadConfig, getConfigFilePath } from './loader'
import type { Config } from './schema'

export interface ConfigWatcherEvents {
  change: (config: Config) => void
  error: (error: Error) => void
}

/** Watches the config file for changes and emits events */
export class ConfigWatcher extends EventEmitter {
  private watcher: FSWatcher | null = null
  private configPath: string
  private currentConfig: Config | null = null
  private debounceTimer: Timer | null = null
  private readonly debounceMs = 100

  constructor(basePath: string = process.cwd()) {
    super()
    this.configPath = getConfigFilePath(basePath)
  }

  /** Start watching the config file */
  async start(): Promise<void> {
    try {
      this.currentConfig = await loadConfig()

      this.watcher = watch(this.configPath, (eventType) => {
        if (eventType === 'change') {
          this.handleChange()
        }
      })

      this.watcher.on('error', (error) => {
        this.emit('error', error)
      })
    } catch (error) {
      // Config file might not exist yet, that's ok
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error
      }
    }
  }

  /** Stop watching the config file */
  stop(): void {
    if (this.watcher) {
      this.watcher.close()
      this.watcher = null
    }
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = null
    }
  }

  /** Get the current configuration */
  getConfig(): Config | null {
    return this.currentConfig
  }

  private handleChange(): void {
    // Debounce rapid changes
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
    }

    this.debounceTimer = setTimeout(async () => {
      try {
        const newConfig = await loadConfig()
        this.currentConfig = newConfig
        this.emit('change', newConfig)
      } catch (error) {
        this.emit('error', error instanceof Error ? error : new Error(String(error)))
      }
    }, this.debounceMs)
  }
}

/** Create and start a config watcher */
export async function createConfigWatcher(basePath?: string): Promise<ConfigWatcher> {
  const watcher = new ConfigWatcher(basePath)
  await watcher.start()
  return watcher
}
