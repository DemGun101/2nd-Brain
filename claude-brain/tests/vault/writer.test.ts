/**
 * Vault Writer Tests
 */

import { describe, test, expect, beforeEach, afterEach } from 'bun:test'
import { VaultWriter } from '@/vault/writer'
import { createLogger } from '@/utils/logger'
import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import matter from 'gray-matter'

describe('VaultWriter', () => {
  let writer: VaultWriter
  let tempDir: string
  let backupDir: string

  beforeEach(async () => {
    const logger = createLogger('debug', './logs/test.log')
    tempDir = path.join(os.tmpdir(), `vault-writer-test-${Date.now()}`)
    backupDir = path.join(tempDir, 'backups')
    await fs.mkdir(tempDir, { recursive: true })

    writer = new VaultWriter(logger, backupDir)
  })

  afterEach(async () => {
    try {
      await fs.rm(tempDir, { recursive: true, force: true })
    } catch {
      // Ignore cleanup errors
    }
  })

  describe('writeMarkdownFile', () => {
    test('should write markdown file with frontmatter', async () => {
      const filePath = path.join(tempDir, 'test.md')
      const frontmatter = { type: 'test', title: 'Test File' }
      const content = '# Test Content\n\nSome text here.'

      await writer.writeMarkdownFile(filePath, frontmatter, content)

      const written = await fs.readFile(filePath, 'utf-8')
      const parsed = matter(written)

      expect(parsed.data.type).toBe('test')
      expect(parsed.data.title).toBe('Test File')
      expect(parsed.content.trim()).toContain('# Test Content')
    })

    test('should create directory if needed', async () => {
      const filePath = path.join(tempDir, 'subdir', 'nested', 'test.md')
      const frontmatter = { type: 'test' }
      const content = '# Test'

      await writer.writeMarkdownFile(filePath, frontmatter, content)

      expect(await fs.access(filePath).then(() => true).catch(() => false)).toBe(true)
    })

    test('should create backup before overwriting', async () => {
      const filePath = path.join(tempDir, 'test.md')
      const frontmatter1 = { type: 'v1' }
      const frontmatter2 = { type: 'v2' }

      // Write initial file
      await writer.writeMarkdownFile(filePath, frontmatter1, 'Version 1', { createBackup: false })

      // Write again (should create backup)
      await writer.writeMarkdownFile(filePath, frontmatter2, 'Version 2')

      // Check backup exists
      const backups = await fs.readdir(backupDir)
      expect(backups.length).toBeGreaterThan(0)
      expect(backups.some(f => f.endsWith('.bak'))).toBe(true)
    })
  })

  describe('updateFrontmatter', () => {
    test('should update frontmatter preserving content', async () => {
      const filePath = path.join(tempDir, 'test.md')

      // Write initial file
      await writer.writeMarkdownFile(
        filePath,
        { type: 'test', status: 'draft' },
        '# Original Content',
        { createBackup: false }
      )

      // Update frontmatter
      await writer.updateFrontmatter(filePath, { status: 'published' })

      const updated = await fs.readFile(filePath, 'utf-8')
      const parsed = matter(updated)

      expect(parsed.data.type).toBe('test')
      expect(parsed.data.status).toBe('published')
      expect(parsed.data.updated).toBeDefined()
      expect(parsed.content.trim()).toContain('# Original Content')
    })
  })

  describe('appendContent', () => {
    test('should append content to file', async () => {
      const filePath = path.join(tempDir, 'test.md')

      // Write initial file
      await writer.writeMarkdownFile(
        filePath,
        { type: 'test' },
        '# Original',
        { createBackup: false }
      )

      // Append content
      await writer.appendContent(filePath, '## New Section')

      const updated = await fs.readFile(filePath, 'utf-8')
      expect(updated).toContain('# Original')
      expect(updated).toContain('## New Section')
    })
  })

  describe('deleteFile', () => {
    test('should delete file with backup', async () => {
      const filePath = path.join(tempDir, 'test.md')

      // Write file
      await writer.writeMarkdownFile(
        filePath,
        { type: 'test' },
        '# Test',
        { createBackup: false }
      )

      // Delete with backup
      await writer.deleteFile(filePath, true)

      // File should be gone
      expect(await fs.access(filePath).then(() => true).catch(() => false)).toBe(false)

      // Backup should exist
      const backups = await fs.readdir(backupDir)
      expect(backups.length).toBeGreaterThan(0)
    })
  })

  describe('createProjectStructure', () => {
    test('should create all project files', async () => {
      const projectPath = path.join(tempDir, 'new-project')

      await writer.createProjectStructure(projectPath, 'new-project')

      // Check all files exist
      const files = ['context.md', 'decisions.md', 'progress.md', 'standards.md']
      for (const file of files) {
        const filePath = path.join(projectPath, file)
        const exists = await fs.access(filePath).then(() => true).catch(() => false)
        expect(exists).toBe(true)
      }
    })

    test('should set correct frontmatter in project files', async () => {
      const projectPath = path.join(tempDir, 'test-proj')

      await writer.createProjectStructure(projectPath, 'test-proj')

      // Check context.md
      const contextContent = await fs.readFile(path.join(projectPath, 'context.md'), 'utf-8')
      const contextParsed = matter(contextContent)
      expect(contextParsed.data.type).toBe('project-context')
      expect(contextParsed.data.project).toBe('test-proj')

      // Check decisions.md
      const decisionsContent = await fs.readFile(path.join(projectPath, 'decisions.md'), 'utf-8')
      const decisionsParsed = matter(decisionsContent)
      expect(decisionsParsed.data.type).toBe('decision-log')
      expect(decisionsParsed.data.decision_count).toBe(0)

      // Check progress.md
      const progressContent = await fs.readFile(path.join(projectPath, 'progress.md'), 'utf-8')
      const progressParsed = matter(progressContent)
      expect(progressParsed.data.type).toBe('progress-tracker')
      expect(progressParsed.data.completion_percentage).toBe(0)
    })
  })

  describe('cleanOldBackups', () => {
    test('should clean old backups', async () => {
      // Create some backup files
      await fs.mkdir(backupDir, { recursive: true })
      await fs.writeFile(path.join(backupDir, 'old.md.2020-01-01.bak'), 'old')
      await fs.writeFile(path.join(backupDir, 'new.md.bak'), 'new')

      // Set the old file's mtime to the past
      const oldFile = path.join(backupDir, 'old.md.2020-01-01.bak')
      await fs.utimes(oldFile, new Date(2020, 0, 1), new Date(2020, 0, 1))

      // Clean with 1 day max age
      const cleaned = await writer.cleanOldBackups(24 * 60 * 60 * 1000)

      expect(cleaned).toBe(1)
    })
  })
})
