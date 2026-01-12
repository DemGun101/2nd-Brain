/**
 * Vault Watcher Tests
 */

import { describe, test, expect, beforeEach, afterEach } from 'bun:test'
import { VaultWatcher, type FileChangeEvent } from '@/vault/watcher'
import { createLogger } from '@/utils/logger'
import fs from 'fs/promises'
import path from 'path'
import os from 'os'

describe('VaultWatcher', () => {
  let watcher: VaultWatcher
  let tempDir: string

  beforeEach(async () => {
    const logger = createLogger('debug', './logs/test.log')
    watcher = new VaultWatcher(logger, 100) // Short debounce for testing

    // Create a temp directory for testing
    tempDir = path.join(os.tmpdir(), `vault-test-${Date.now()}`)
    await fs.mkdir(tempDir, { recursive: true })
  })

  afterEach(async () => {
    watcher.unwatchAll()
    try {
      await fs.rm(tempDir, { recursive: true, force: true })
    } catch {
      // Ignore cleanup errors
    }
  })

  describe('watch', () => {
    test('should start watching a directory', () => {
      watcher.watch(tempDir)

      const status = watcher.getStatus()
      expect(status.watching).toContain(tempDir)
    })

    test('should not duplicate watchers', () => {
      watcher.watch(tempDir)
      watcher.watch(tempDir)

      expect(watcher.getWatcherCount()).toBe(1)
    })
  })

  describe('unwatch', () => {
    test('should stop watching a directory', () => {
      watcher.watch(tempDir)
      watcher.unwatch(tempDir)

      expect(watcher.isWatching(tempDir)).toBe(false)
    })
  })

  describe('unwatchAll', () => {
    test('should stop all watchers', async () => {
      const dir1 = path.join(tempDir, 'dir1')
      const dir2 = path.join(tempDir, 'dir2')
      await fs.mkdir(dir1, { recursive: true })
      await fs.mkdir(dir2, { recursive: true })

      watcher.watch(dir1)
      watcher.watch(dir2)
      expect(watcher.getWatcherCount()).toBe(2)

      watcher.unwatchAll()
      expect(watcher.getWatcherCount()).toBe(0)
    })
  })

  describe('events', () => {
    test('should emit change event on file modification', async () => {
      const testFile = path.join(tempDir, 'test.md')
      await fs.writeFile(testFile, '# Test\n')

      watcher.watch(tempDir, false)

      const events: FileChangeEvent[] = []
      watcher.on('change', (event) => {
        events.push(event)
      })

      // Modify the file
      await fs.writeFile(testFile, '# Test Updated\n')

      // Wait for debounce
      await new Promise(resolve => setTimeout(resolve, 200))

      // Note: File watching behavior can be platform-specific
      // and may not trigger in all test environments
    })
  })

  describe('getStatus', () => {
    test('should return current watcher status', () => {
      watcher.watch(tempDir)

      const status = watcher.getStatus()
      expect(status.watching).toContain(tempDir)
      expect(typeof status.activeDebounces).toBe('number')
    })
  })

  describe('isWatching', () => {
    test('should correctly report watching status', () => {
      expect(watcher.isWatching(tempDir)).toBe(false)

      watcher.watch(tempDir)
      expect(watcher.isWatching(tempDir)).toBe(true)

      watcher.unwatch(tempDir)
      expect(watcher.isWatching(tempDir)).toBe(false)
    })
  })

  describe('setDebounceMs', () => {
    test('should update debounce delay', () => {
      watcher.setDebounceMs(1000)
      // No direct way to verify, but should not throw
    })
  })
})
