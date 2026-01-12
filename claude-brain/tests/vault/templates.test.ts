/**
 * Templates Tests
 */

import { describe, test, expect } from 'bun:test'
import {
  TEMPLATES,
  renderTemplate,
  getTodayDate,
  projectNameToTitle,
  createProjectVariables
} from '@/vault/templates'

describe('Templates', () => {
  describe('TEMPLATES', () => {
    test('should have all required templates', () => {
      expect(TEMPLATES.PROJECT_CONTEXT).toBeDefined()
      expect(TEMPLATES.DECISIONS_LOG).toBeDefined()
      expect(TEMPLATES.PROGRESS_TRACKER).toBeDefined()
      expect(TEMPLATES.CODING_STANDARDS).toBeDefined()
    })

    test('PROJECT_CONTEXT template should contain placeholders', () => {
      expect(TEMPLATES.PROJECT_CONTEXT).toContain('{{PROJECT_NAME}}')
      expect(TEMPLATES.PROJECT_CONTEXT).toContain('{{PROJECT_TITLE}}')
      expect(TEMPLATES.PROJECT_CONTEXT).toContain('{{DATE}}')
    })

    test('all templates should have frontmatter', () => {
      const templates = [
        TEMPLATES.PROJECT_CONTEXT,
        TEMPLATES.DECISIONS_LOG,
        TEMPLATES.PROGRESS_TRACKER,
        TEMPLATES.CODING_STANDARDS
      ]

      for (const template of templates) {
        expect(template.startsWith('---')).toBe(true)
        expect(template.includes('type:')).toBe(true)
      }
    })
  })

  describe('renderTemplate', () => {
    test('should replace all placeholders', () => {
      const template = 'Hello {{NAME}}, welcome to {{PLACE}}!'
      const result = renderTemplate(template, {
        NAME: 'Alice',
        PLACE: 'Wonderland'
      })

      expect(result).toBe('Hello Alice, welcome to Wonderland!')
    })

    test('should replace multiple occurrences', () => {
      const template = '{{NAME}} said hello. Hello {{NAME}}!'
      const result = renderTemplate(template, { NAME: 'Bob' })

      expect(result).toBe('Bob said hello. Hello Bob!')
    })

    test('should leave unknown placeholders', () => {
      const template = 'Hello {{NAME}}, {{UNKNOWN}}'
      const result = renderTemplate(template, { NAME: 'Charlie' })

      expect(result).toBe('Hello Charlie, {{UNKNOWN}}')
    })
  })

  describe('getTodayDate', () => {
    test('should return date in YYYY-MM-DD format', () => {
      const date = getTodayDate()
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })

    test('should return current date', () => {
      const date = getTodayDate()
      const isoString = new Date().toISOString()
      const today = isoString.split('T')[0] ?? isoString.substring(0, 10)
      expect(date).toBe(today)
    })
  })

  describe('projectNameToTitle', () => {
    test('should convert kebab-case to title case', () => {
      expect(projectNameToTitle('my-project')).toBe('My Project')
      expect(projectNameToTitle('another-cool-project')).toBe('Another Cool Project')
    })

    test('should handle single word', () => {
      expect(projectNameToTitle('project')).toBe('Project')
    })
  })

  describe('createProjectVariables', () => {
    test('should create all required variables', () => {
      const vars = createProjectVariables('test-project')

      expect(vars.PROJECT_NAME).toBe('test-project')
      expect(vars.PROJECT_TITLE).toBe('Test Project')
      expect(vars.DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })
})
