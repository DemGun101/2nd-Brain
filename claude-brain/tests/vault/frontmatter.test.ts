/**
 * Frontmatter Utilities Tests
 */

import { describe, test, expect } from 'bun:test'
import { FrontmatterUtils } from '@/vault/frontmatter'
import type { Frontmatter } from '@/vault/types'

describe('FrontmatterUtils', () => {
  describe('validateFrontmatter', () => {
    test('should validate required fields', () => {
      const frontmatter: Frontmatter = {
        type: 'project-context',
        project: 'test',
        status: 'active'
      }

      const result = FrontmatterUtils.validateFrontmatter(
        frontmatter,
        ['type', 'project']
      )

      expect(result.valid).toBe(true)
      expect(result.missing).toEqual([])
    })

    test('should detect missing fields', () => {
      const frontmatter: Frontmatter = {
        type: 'project-context'
      }

      const result = FrontmatterUtils.validateFrontmatter(
        frontmatter,
        ['type', 'project', 'status']
      )

      expect(result.valid).toBe(false)
      expect(result.missing).toContain('project')
      expect(result.missing).toContain('status')
    })
  })

  describe('validateTypes', () => {
    test('should validate field types', () => {
      const frontmatter: Frontmatter = {
        type: 'test',
        count: 5,
        enabled: true,
        tags: ['a', 'b'],
        updated: '2025-01-13'
      }

      const result = FrontmatterUtils.validateTypes(frontmatter, {
        type: 'string',
        count: 'number',
        enabled: 'boolean',
        tags: 'array',
        updated: 'date'
      })

      expect(result.valid).toBe(true)
      expect(result.invalid).toEqual([])
    })

    test('should detect invalid types', () => {
      const frontmatter: Frontmatter = {
        type: 123 as unknown as string,
        count: 'five' as unknown as number
      }

      const result = FrontmatterUtils.validateTypes(frontmatter, {
        type: 'string',
        count: 'number'
      })

      expect(result.valid).toBe(false)
      expect(result.invalid.length).toBe(2)
    })
  })

  describe('getters', () => {
    const frontmatter: Frontmatter = {
      type: 'project-context',
      project: 'test-project',
      status: 'active',
      tags: ['web', 'frontend'],
      tech_stack: ['TypeScript', 'React'],
      languages: ['TypeScript', 'JavaScript'],
      frameworks: ['React', 'Express'],
      updated: '2025-01-13',
      current_phase: 'development',
      completion_percentage: 45,
      decision_count: 3
    }

    test('should get project', () => {
      expect(FrontmatterUtils.getProject(frontmatter)).toBe('test-project')
    })

    test('should get status', () => {
      expect(FrontmatterUtils.getStatus(frontmatter)).toBe('active')
    })

    test('should get tags', () => {
      const tags = FrontmatterUtils.getTags(frontmatter)
      expect(tags).toContain('web')
      expect(tags).toContain('frontend')
    })

    test('should return empty array for missing tags', () => {
      const tags = FrontmatterUtils.getTags({ type: 'test' })
      expect(tags).toEqual([])
    })

    test('should get tech stack', () => {
      const techStack = FrontmatterUtils.getTechStack(frontmatter)
      expect(techStack).toContain('TypeScript')
      expect(techStack).toContain('React')
    })

    test('should get languages', () => {
      const languages = FrontmatterUtils.getLanguages(frontmatter)
      expect(languages).toContain('TypeScript')
      expect(languages).toContain('JavaScript')
    })

    test('should get frameworks', () => {
      const frameworks = FrontmatterUtils.getFrameworks(frontmatter)
      expect(frameworks).toContain('React')
      expect(frameworks).toContain('Express')
    })

    test('should get date', () => {
      const date = FrontmatterUtils.getDate(frontmatter, 'updated')
      expect(date).toBeInstanceOf(Date)
      expect(date?.toISOString()).toContain('2025-01-13')
    })

    test('should return undefined for invalid date', () => {
      const date = FrontmatterUtils.getDate({ type: 'test', updated: 'invalid' }, 'updated')
      expect(date).toBeUndefined()
    })

    test('should get type', () => {
      expect(FrontmatterUtils.getType(frontmatter)).toBe('project-context')
    })

    test('should check type correctly', () => {
      expect(FrontmatterUtils.isType(frontmatter, 'project-context')).toBe(true)
      expect(FrontmatterUtils.isType(frontmatter, 'decision-log')).toBe(false)
    })

    test('should get completion percentage', () => {
      expect(FrontmatterUtils.getCompletionPercentage(frontmatter)).toBe(45)
    })

    test('should return 0 for missing completion percentage', () => {
      expect(FrontmatterUtils.getCompletionPercentage({ type: 'test' })).toBe(0)
    })

    test('should get current phase', () => {
      expect(FrontmatterUtils.getCurrentPhase(frontmatter)).toBe('development')
    })

    test('should get decision count', () => {
      expect(FrontmatterUtils.getDecisionCount(frontmatter)).toBe(3)
    })
  })

  describe('status validation', () => {
    test('should validate project status', () => {
      expect(FrontmatterUtils.isValidProjectStatus('active')).toBe(true)
      expect(FrontmatterUtils.isValidProjectStatus('planning')).toBe(true)
      expect(FrontmatterUtils.isValidProjectStatus('archived')).toBe(true)
      expect(FrontmatterUtils.isValidProjectStatus('invalid')).toBe(false)
    })

    test('should validate progress status', () => {
      expect(FrontmatterUtils.isValidProgressStatus('in-progress')).toBe(true)
      expect(FrontmatterUtils.isValidProgressStatus('blocked')).toBe(true)
      expect(FrontmatterUtils.isValidProgressStatus('completed')).toBe(true)
      expect(FrontmatterUtils.isValidProgressStatus('invalid')).toBe(false)
    })
  })

  describe('createDefaultFrontmatter', () => {
    test('should create project-context frontmatter', () => {
      const fm = FrontmatterUtils.createDefaultFrontmatter('project-context', 'my-project')
      expect(fm.type).toBe('project-context')
      expect(fm.project).toBe('my-project')
      expect(fm.status).toBe('planning')
      expect(fm.tech_stack).toEqual([])
      expect(fm.tags).toEqual([])
    })

    test('should create decision-log frontmatter', () => {
      const fm = FrontmatterUtils.createDefaultFrontmatter('decision-log', 'my-project')
      expect(fm.type).toBe('decision-log')
      expect(fm.decision_count).toBe(0)
    })

    test('should create progress-tracker frontmatter', () => {
      const fm = FrontmatterUtils.createDefaultFrontmatter('progress-tracker', 'my-project')
      expect(fm.type).toBe('progress-tracker')
      expect(fm.status).toBe('in-progress')
      expect(fm.current_phase).toBe('setup')
      expect(fm.completion_percentage).toBe(0)
    })

    test('should create coding-standards frontmatter', () => {
      const fm = FrontmatterUtils.createDefaultFrontmatter('coding-standards', 'my-project')
      expect(fm.type).toBe('coding-standards')
      expect(fm.languages).toEqual([])
      expect(fm.frameworks).toEqual([])
    })
  })

  describe('mergeFrontmatter', () => {
    test('should merge frontmatter preserving existing fields', () => {
      const existing: Frontmatter = {
        type: 'project-context',
        project: 'test',
        status: 'planning',
        tags: ['web']
      }

      const merged = FrontmatterUtils.mergeFrontmatter(existing, {
        status: 'active',
        tech_stack: ['TypeScript']
      })

      expect(merged.type).toBe('project-context')
      expect(merged.project).toBe('test')
      expect(merged.status).toBe('active')
      expect(merged.tags).toEqual(['web'])
      expect(merged.tech_stack).toEqual(['TypeScript'])
      expect(merged.updated).toBeDefined()
    })
  })
})
