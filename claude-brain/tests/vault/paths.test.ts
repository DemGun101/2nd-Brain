/**
 * Vault Path Utilities Tests
 */

import { describe, test, expect } from 'bun:test'
import { VaultPathUtils } from '@/vault/paths'
import path from 'path'

describe('VaultPathUtils', () => {
  const testVaultRoot = '/test/vault'

  describe('getVaultPaths', () => {
    test('should return all vault paths', () => {
      const paths = VaultPathUtils.getVaultPaths(testVaultRoot)

      expect(paths.root).toBe(testVaultRoot)
      expect(paths.projects).toBe(path.join(testVaultRoot, 'Projects'))
      expect(paths.global).toBe(path.join(testVaultRoot, 'Global'))
      expect(paths.templates).toBe(path.join(testVaultRoot, 'Templates'))
      expect(paths.memory).toBe(path.join(testVaultRoot, 'Memory'))
    })
  })

  describe('getProjectPaths', () => {
    test('should return all project paths', () => {
      const paths = VaultPathUtils.getProjectPaths(testVaultRoot, 'my-project')
      const projectRoot = path.join(testVaultRoot, 'Projects', 'my-project')

      expect(paths.root).toBe(projectRoot)
      expect(paths.context).toBe(path.join(projectRoot, 'context.md'))
      expect(paths.decisions).toBe(path.join(projectRoot, 'decisions.md'))
      expect(paths.progress).toBe(path.join(projectRoot, 'progress.md'))
      expect(paths.standards).toBe(path.join(projectRoot, 'standards.md'))
    })
  })

  describe('isValidProjectName', () => {
    test('should accept valid kebab-case names', () => {
      expect(VaultPathUtils.isValidProjectName('my-project')).toBe(true)
      expect(VaultPathUtils.isValidProjectName('project')).toBe(true)
      expect(VaultPathUtils.isValidProjectName('my-cool-project')).toBe(true)
      expect(VaultPathUtils.isValidProjectName('project123')).toBe(true)
      expect(VaultPathUtils.isValidProjectName('my-project-2')).toBe(true)
    })

    test('should reject invalid names', () => {
      expect(VaultPathUtils.isValidProjectName('My Project')).toBe(false)
      expect(VaultPathUtils.isValidProjectName('my_project')).toBe(false)
      expect(VaultPathUtils.isValidProjectName('MyProject')).toBe(false)
      expect(VaultPathUtils.isValidProjectName('-project')).toBe(false)
      expect(VaultPathUtils.isValidProjectName('project-')).toBe(false)
      expect(VaultPathUtils.isValidProjectName('')).toBe(false)
      expect(VaultPathUtils.isValidProjectName('project@name')).toBe(false)
    })
  })

  describe('normalizeProjectName', () => {
    test('should normalize various formats to kebab-case', () => {
      expect(VaultPathUtils.normalizeProjectName('My Project')).toBe('my-project')
      expect(VaultPathUtils.normalizeProjectName('MyProject')).toBe('myproject')
      expect(VaultPathUtils.normalizeProjectName('my_project')).toBe('my-project')
      expect(VaultPathUtils.normalizeProjectName('MY PROJECT')).toBe('my-project')
      expect(VaultPathUtils.normalizeProjectName('  my project  ')).toBe('my-project')
      expect(VaultPathUtils.normalizeProjectName('my--project')).toBe('my-project')
    })
  })

  describe('extractProjectName', () => {
    test('should extract project name from file path', () => {
      const vaultRoot = '/vault'
      const filePath = path.join(vaultRoot, 'Projects', 'my-project', 'context.md')

      expect(VaultPathUtils.extractProjectName(filePath, vaultRoot)).toBe('my-project')
    })

    test('should return null for paths outside Projects', () => {
      const vaultRoot = '/vault'
      const filePath = path.join(vaultRoot, 'Global', 'standards.md')

      expect(VaultPathUtils.extractProjectName(filePath, vaultRoot)).toBe(null)
    })
  })

  describe('isInsideVault', () => {
    test('should return true for paths inside vault', () => {
      const vaultRoot = '/vault'
      expect(VaultPathUtils.isInsideVault('/vault/Projects/test', vaultRoot)).toBe(true)
      expect(VaultPathUtils.isInsideVault('/vault/file.md', vaultRoot)).toBe(true)
    })

    test('should return false for paths outside vault', () => {
      const vaultRoot = '/vault'
      expect(VaultPathUtils.isInsideVault('/other/path', vaultRoot)).toBe(false)
      expect(VaultPathUtils.isInsideVault('/vaultx/path', vaultRoot)).toBe(false)
    })
  })

  describe('joinVaultPath', () => {
    test('should join paths safely', () => {
      const vaultRoot = '/vault'
      const result = VaultPathUtils.joinVaultPath(vaultRoot, 'Projects', 'test')
      expect(result).toBe(path.join(vaultRoot, 'Projects', 'test'))
    })

    test('should throw on path traversal attempt', () => {
      const vaultRoot = '/vault'
      expect(() => {
        VaultPathUtils.joinVaultPath(vaultRoot, '..', 'outside')
      }).toThrow('Path traversal detected')
    })
  })
})
