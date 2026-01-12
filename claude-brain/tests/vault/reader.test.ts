/**
 * Vault Reader Tests
 */

import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { VaultReader } from '@/vault/reader'
import { createLogger } from '@/utils/logger'
import path from 'path'

describe('VaultReader', () => {
  let reader: VaultReader
  const testVaultPath = path.join(__dirname, '../fixtures/vault')

  beforeAll(() => {
    const logger = createLogger('debug', './logs/test.log')
    reader = new VaultReader(logger, { maxCacheSize: 10, cacheMaxAge: 60000 })
  })

  afterAll(() => {
    reader.clearCache()
  })

  describe('readMarkdownFile', () => {
    test('should read markdown file with frontmatter', async () => {
      const filePath = path.join(
        testVaultPath,
        'Projects/test-project/context.md'
      )
      const file = await reader.readMarkdownFile(filePath)

      expect(file.frontmatter).toBeDefined()
      expect(file.content).toBeDefined()
      expect(file.path).toBe(filePath)
      expect(file.rawContent).toBeDefined()
    })

    test('should parse frontmatter correctly', async () => {
      const filePath = path.join(
        testVaultPath,
        'Projects/test-project/context.md'
      )
      const file = await reader.readMarkdownFile(filePath)

      expect(file.frontmatter.type).toBe('project-context')
      expect(file.frontmatter.project).toBe('test-project')
      expect(file.frontmatter.status).toBe('active')
      expect(file.frontmatter.tech_stack).toContain('TypeScript')
      expect(file.frontmatter.tags).toContain('web')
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
      expect(stats.files).toContain(filePath)
    })

    test('should bypass cache when requested', async () => {
      const filePath = path.join(
        testVaultPath,
        'Projects/test-project/context.md'
      )

      // Clear cache and read with cache
      reader.clearCache()
      await reader.readMarkdownFile(filePath, true)
      const stats1 = reader.getCacheStats()
      expect(stats1.size).toBe(1)

      // Read without cache (but still stores in cache)
      await reader.readMarkdownFile(filePath, false)
      const stats2 = reader.getCacheStats()
      expect(stats2.size).toBe(1)
    })

    test('should throw on non-existent file', async () => {
      const filePath = path.join(testVaultPath, 'nonexistent.md')

      expect(reader.readMarkdownFile(filePath)).rejects.toThrow()
    })
  })

  describe('readMarkdownFiles', () => {
    test('should read multiple files', async () => {
      const files = await reader.readMarkdownFiles([
        path.join(testVaultPath, 'Projects/test-project/context.md'),
        path.join(testVaultPath, 'Projects/test-project/decisions.md')
      ])

      expect(files.length).toBe(2)
      expect(files[0]?.frontmatter.type).toBe('project-context')
      expect(files[1]?.frontmatter.type).toBe('decision-log')
    })
  })

  describe('fileExists', () => {
    test('should return true for existing file', async () => {
      const filePath = path.join(
        testVaultPath,
        'Projects/test-project/context.md'
      )
      expect(await reader.fileExists(filePath)).toBe(true)
    })

    test('should return false for non-existing file', async () => {
      const filePath = path.join(testVaultPath, 'nonexistent.md')
      expect(await reader.fileExists(filePath)).toBe(false)
    })
  })

  describe('readDirectory', () => {
    test('should read directory contents', async () => {
      const projectPath = path.join(testVaultPath, 'Projects/test-project')
      const files = await reader.readDirectory(projectPath, false)

      expect(files.length).toBeGreaterThan(0)
      expect(files.every(f => f.endsWith('.md'))).toBe(true)
    })

    test('should read directory recursively', async () => {
      const projectsPath = path.join(testVaultPath, 'Projects')
      const files = await reader.readDirectory(projectsPath, true)

      expect(files.length).toBeGreaterThan(4)
      expect(files.every(f => f.endsWith('.md'))).toBe(true)
    })

    test('should return empty array for non-existing directory', async () => {
      const files = await reader.readDirectory('/nonexistent/path', false)
      expect(files).toEqual([])
    })
  })

  describe('getProjectDirectories', () => {
    test('should get all project directories', async () => {
      const projectsPath = path.join(testVaultPath, 'Projects')
      const projects = await reader.getProjectDirectories(projectsPath)

      expect(projects).toContain('test-project')
      expect(projects).toContain('another-project')
    })
  })

  describe('cache management', () => {
    test('should invalidate cache for specific file', async () => {
      const filePath = path.join(
        testVaultPath,
        'Projects/test-project/context.md'
      )

      // Read to populate cache
      await reader.readMarkdownFile(filePath)
      expect(reader.getCacheStats().files).toContain(filePath)

      // Invalidate
      reader.invalidateCache(filePath)
      expect(reader.getCacheStats().files).not.toContain(filePath)
    })

    test('should clear entire cache', async () => {
      const filePath = path.join(
        testVaultPath,
        'Projects/test-project/context.md'
      )

      // Read to populate cache
      await reader.readMarkdownFile(filePath)
      expect(reader.getCacheStats().size).toBeGreaterThan(0)

      // Clear
      reader.clearCache()
      expect(reader.getCacheStats().size).toBe(0)
    })
  })
})
