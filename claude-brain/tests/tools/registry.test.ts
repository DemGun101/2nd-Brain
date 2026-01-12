/**
 * Tool Registry Tests
 */

import { describe, test, expect } from 'bun:test'
import { ToolRegistry } from '@/tools/registry'
import { TOOLS } from '@/tools/schemas'

describe('Tool Registry', () => {
  test('should return all tools', () => {
    const tools = ToolRegistry.getAllTools()
    expect(tools.length).toBe(6)
  })

  test('should find tool by name', () => {
    const tool = ToolRegistry.getToolByName('get_project_context')
    expect(tool).toBeDefined()
    expect(tool?.name).toBe('get_project_context')
  })

  test('should return undefined for unknown tool', () => {
    const tool = ToolRegistry.getToolByName('nonexistent_tool')
    expect(tool).toBeUndefined()
  })

  test('should validate tool existence', () => {
    expect(ToolRegistry.validateToolExists('get_project_context')).toBe(true)
    expect(ToolRegistry.validateToolExists('update_progress')).toBe(true)
    expect(ToolRegistry.validateToolExists('remember_decision')).toBe(true)
    expect(ToolRegistry.validateToolExists('recall_similar')).toBe(true)
    expect(ToolRegistry.validateToolExists('get_code_standards')).toBe(true)
    expect(ToolRegistry.validateToolExists('list_projects')).toBe(true)
    expect(ToolRegistry.validateToolExists('nonexistent_tool')).toBe(false)
  })

  test('should return correct tool count', () => {
    expect(ToolRegistry.getToolCount()).toBe(6)
  })

  test('should return all tool names', () => {
    const names = ToolRegistry.getToolNames()
    expect(names).toContain('get_project_context')
    expect(names).toContain('update_progress')
    expect(names).toContain('remember_decision')
    expect(names).toContain('recall_similar')
    expect(names).toContain('get_code_standards')
    expect(names).toContain('list_projects')
  })

  test('all tools should have required properties', () => {
    const tools = ToolRegistry.getAllTools()
    tools.forEach(tool => {
      expect(tool.name).toBeDefined()
      expect(typeof tool.name).toBe('string')
      expect(tool.name.length).toBeGreaterThan(0)

      expect(tool.description).toBeDefined()
      expect(typeof tool.description).toBe('string')
      expect(tool.description.length).toBeGreaterThan(0)

      expect(tool.inputSchema).toBeDefined()
      expect(tool.inputSchema.type).toBe('object')
      expect(tool.inputSchema.properties).toBeDefined()
    })
  })

  test('should validate required parameters correctly', () => {
    // Valid case - all required params present
    const validResult = ToolRegistry.validateRequiredParams('get_project_context', {
      project_name: 'test-project'
    })
    expect(validResult.valid).toBe(true)

    // Invalid case - missing required param
    const invalidResult = ToolRegistry.validateRequiredParams('get_project_context', {})
    expect(invalidResult.valid).toBe(false)
    expect(invalidResult.error).toContain('project_name')

    // Unknown tool
    const unknownResult = ToolRegistry.validateRequiredParams('unknown_tool', {})
    expect(unknownResult.valid).toBe(false)
    expect(unknownResult.error).toContain('Unknown tool')
  })

  test('isValidToolName should work as type guard', () => {
    expect(ToolRegistry.isValidToolName('get_project_context')).toBe(true)
    expect(ToolRegistry.isValidToolName('invalid_name')).toBe(false)
  })
})

describe('Tool Schemas', () => {
  test('TOOLS object should have all expected tools', () => {
    expect(TOOLS.GET_PROJECT_CONTEXT).toBeDefined()
    expect(TOOLS.UPDATE_PROGRESS).toBeDefined()
    expect(TOOLS.REMEMBER_DECISION).toBeDefined()
    expect(TOOLS.RECALL_SIMILAR).toBeDefined()
    expect(TOOLS.GET_CODE_STANDARDS).toBeDefined()
    expect(TOOLS.LIST_PROJECTS).toBeDefined()
  })

  test('get_project_context schema should be correct', () => {
    const schema = TOOLS.GET_PROJECT_CONTEXT
    expect(schema.name).toBe('get_project_context')
    expect(schema.inputSchema.required).toContain('project_name')
    expect(schema.inputSchema.properties.project_name).toBeDefined()
    expect(schema.inputSchema.properties.include_memories).toBeDefined()
    expect(schema.inputSchema.properties.memory_limit).toBeDefined()
  })

  test('update_progress schema should have required fields', () => {
    const schema = TOOLS.UPDATE_PROGRESS
    expect(schema.inputSchema.required).toContain('project_name')
    expect(schema.inputSchema.required).toContain('completed_task')
    expect(schema.inputSchema.required).toContain('next_steps')
  })

  test('remember_decision schema should have required fields', () => {
    const schema = TOOLS.REMEMBER_DECISION
    expect(schema.inputSchema.required).toContain('project_name')
    expect(schema.inputSchema.required).toContain('context')
    expect(schema.inputSchema.required).toContain('decision')
    expect(schema.inputSchema.required).toContain('reasoning')
  })

  test('recall_similar schema should have query as required', () => {
    const schema = TOOLS.RECALL_SIMILAR
    expect(schema.inputSchema.required).toContain('query')
  })

  test('list_projects schema should have optional status_filter', () => {
    const schema = TOOLS.LIST_PROJECTS
    expect(schema.inputSchema.properties.status_filter).toBeDefined()
    // status_filter is not required
    expect(schema.inputSchema.required).toBeUndefined()
  })
})
