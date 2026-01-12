/**
 * Vault Query Tests
 */

import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { VaultReader } from '@/vault/reader'
import { VaultQuery } from '@/vault/query'
import { createLogger } from '@/utils/logger'
import path from 'path'

describe('VaultQuery', () => {
  let reader: VaultReader
  let query: VaultQuery
  const testVaultPath = path.join(__dirname, '../fixtures/vault')

  beforeAll(() => {
    const logger = createLogger('debug', './logs/test.log')
    reader = new VaultReader(logger)
    query = new VaultQuery(reader, logger)
  })

  afterAll(() => {
    reader.clearCache()
  })

  describe('query', () => {
    test('should find files by text search', async () => {
      const { results, stats } = await query.query(testVaultPath, {
        text: 'TypeScript'
      })

      expect(results.length).toBeGreaterThan(0)
      expect(stats.matchedFiles).toBeGreaterThan(0)
      expect(stats.executionTimeMs).toBeDefined()
    })

    test('should filter by project', async () => {
      const { results } = await query.query(testVaultPath, {
        project: 'test-project'
      })

      expect(results.length).toBeGreaterThan(0)
      results.forEach(result => {
        expect(result.file.frontmatter.project).toBe('test-project')
      })
    })

    test('should filter by status', async () => {
      const { results } = await query.query(testVaultPath, {
        status: 'active'
      })

      expect(results.length).toBeGreaterThan(0)
      results.forEach(result => {
        expect(result.file.frontmatter.status).toBe('active')
      })
    })

    test('should filter by type', async () => {
      const { results } = await query.query(testVaultPath, {
        type: 'decision-log'
      })

      expect(results.length).toBe(1)
      expect(results[0]?.file.frontmatter.type).toBe('decision-log')
    })

    test('should filter by tags', async () => {
      const { results } = await query.query(testVaultPath, {
        tags: ['web']
      })

      expect(results.length).toBeGreaterThan(0)
      results.forEach(result => {
        expect(result.file.frontmatter.tags).toContain('web')
      })
    })

    test('should apply limit', async () => {
      const { results } = await query.query(testVaultPath, {
        limit: 2
      })

      expect(results.length).toBeLessThanOrEqual(2)
    })

    test('should combine multiple filters', async () => {
      const { results } = await query.query(testVaultPath, {
        project: 'test-project',
        type: 'project-context'
      })

      expect(results.length).toBe(1)
      expect(results[0]?.file.frontmatter.project).toBe('test-project')
      expect(results[0]?.file.frontmatter.type).toBe('project-context')
    })

    test('should score and rank results', async () => {
      const { results } = await query.query(testVaultPath, {
        text: 'project architecture',
        sortBy: 'score',
        sortDirection: 'desc'
      })

      if (results.length >= 2 && results[0] && results[1]) {
        expect(results[0].score).toBeGreaterThanOrEqual(results[1].score)
      }
    })
  })

  describe('searchText', () => {
    test('should search by text with limit', async () => {
      const results = await query.searchText(testVaultPath, 'React', 5)

      expect(results.length).toBeLessThanOrEqual(5)
      expect(results.some(r => r.matches.length > 0)).toBe(true)
    })
  })

  describe('getByTag', () => {
    test('should get files by tag', async () => {
      const results = await query.getByTag(testVaultPath, 'frontend')

      expect(results.length).toBeGreaterThan(0)
    })
  })

  describe('getByProject', () => {
    test('should get files by project', async () => {
      const results = await query.getByProject(testVaultPath, 'test-project')

      expect(results.length).toBe(4) // context, decisions, progress, standards
    })
  })

  describe('getByType', () => {
    test('should get files by type', async () => {
      const results = await query.getByType(testVaultPath, 'progress-tracker')

      expect(results.length).toBe(1)
      expect(results[0]?.file.frontmatter.type).toBe('progress-tracker')
    })
  })

  describe('getAllProjects', () => {
    test('should get all projects with metadata', async () => {
      const projects = await query.getAllProjects(testVaultPath)

      expect(projects.length).toBe(2)
      expect(projects.some(p => p.name === 'test-project')).toBe(true)
      expect(projects.some(p => p.name === 'another-project')).toBe(true)
    })
  })

  describe('getProjectFiles', () => {
    test('should get all files for a project', async () => {
      const files = await query.getProjectFiles(testVaultPath, 'test-project')

      expect(files.length).toBe(4)
    })
  })
})
