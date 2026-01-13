/**
 * Shared Services Module
 * Provides access to initialized services for tool handlers
 */

import type { Logger } from 'pino'
import { MemoryManager } from '@/memory'
import { VaultManager } from '@/vault'
import type { Config } from '@/config'

/**
 * Container for all shared services
 */
export interface Services {
  memory: MemoryManager
  vault: VaultManager
  logger: Logger
  config: Config
}

// Singleton services instance
let services: Services | null = null
let initializationPromise: Promise<void> | null = null

/**
 * Initialize all services
 * Should be called once during server startup
 */
export async function initializeServices(config: Config, logger: Logger): Promise<Services> {
  // If already initialized, return existing services
  if (services) {
    logger.debug('Services already initialized')
    return services
  }

  // If initialization is in progress, wait for it
  if (initializationPromise) {
    await initializationPromise
    return services!
  }

  // Start initialization
  initializationPromise = (async () => {
    const serviceLogger = logger.child({ component: 'services' })
    serviceLogger.info('Initializing services...')

    // Initialize Memory Manager
    const memory = new MemoryManager(config.dbPath, logger)
    await memory.initialize()
    serviceLogger.info('Memory service initialized')

    // Initialize Vault Manager
    const vault = new VaultManager(config.vaultPath, logger, {
      cacheEnabled: config.cacheSize > 0,
      watchEnabled: config.enableFileWatch
    })
    await vault.initialize()
    serviceLogger.info('Vault service initialized')

    // Store services
    services = {
      memory,
      vault,
      logger,
      config
    }

    serviceLogger.info('All services initialized successfully')
  })()

  await initializationPromise
  return services!
}

/**
 * Get initialized services
 * Throws if services not initialized
 */
export function getServices(): Services {
  if (!services) {
    throw new Error('Services not initialized. Call initializeServices() first.')
  }
  return services
}

/**
 * Get memory service
 * Throws if not initialized
 */
export function getMemoryService(): MemoryManager {
  return getServices().memory
}

/**
 * Get vault service
 * Throws if not initialized
 */
export function getVaultService(): VaultManager {
  return getServices().vault
}

/**
 * Check if services are initialized
 */
export function isServicesInitialized(): boolean {
  return services !== null
}

/**
 * Shutdown all services gracefully
 */
export async function shutdownServices(): Promise<void> {
  if (!services) {
    return
  }

  const serviceLogger = services.logger.child({ component: 'services' })
  serviceLogger.info('Shutting down services...')

  // Stop vault watcher
  services.vault.stopWatching()

  // Close memory database
  services.memory.close()

  // Clear reference
  services = null
  initializationPromise = null

  serviceLogger.info('All services shut down')
}
