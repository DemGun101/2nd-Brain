/**
 * Server Utilities Tests
 */

import { describe, test, expect } from 'bun:test'
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'
import {
  ResponseFormatter,
  ToolValidator,
  ErrorHandler,
  RequestContext,
  Timer,
  createTimer,
  generateShortId
} from '@/server/utils'

describe('ResponseFormatter', () => {
  test('text() should create valid response', () => {
    const response = ResponseFormatter.text('Hello, world!')

    expect(response.content).toHaveLength(1)
    expect(response.content[0]?.type).toBe('text')
    expect(response.content[0]?.text).toBe('Hello, world!')
  })

  test('multiText() should create response with multiple blocks', () => {
    const response = ResponseFormatter.multiText(['First', 'Second', 'Third'])

    expect(response.content).toHaveLength(3)
    expect(response.content[0]?.text).toBe('First')
    expect(response.content[1]?.text).toBe('Second')
    expect(response.content[2]?.text).toBe('Third')
  })

  test('error() should throw McpError', () => {
    expect(() => ResponseFormatter.error('Test error')).toThrow(McpError)
  })

  test('errorResponse() should return response with isError flag', () => {
    const response = ResponseFormatter.errorResponse('Something went wrong')

    expect(response.isError).toBe(true)
    expect(response.content[0]?.text).toContain('Error:')
  })

  test('structured() should format object as text', () => {
    const response = ResponseFormatter.structured({
      name: 'test',
      count: 42
    })

    expect(response.content[0]?.text).toContain('name:')
    expect(response.content[0]?.text).toContain('test')
    expect(response.content[0]?.text).toContain('count:')
    expect(response.content[0]?.text).toContain('42')
  })

  test('json() should format as pretty JSON', () => {
    const data = { key: 'value' }
    const response = ResponseFormatter.json(data)

    expect(response.content[0]?.text).toContain('"key"')
    expect(response.content[0]?.text).toContain('"value"')
  })

  test('json() with label should include label', () => {
    const response = ResponseFormatter.json({ x: 1 }, 'Result')

    expect(response.content[0]?.text).toContain('Result:')
  })

  test('list() should format array as numbered list', () => {
    const response = ResponseFormatter.list(['First', 'Second', 'Third'])

    expect(response.content[0]?.text).toContain('1. First')
    expect(response.content[0]?.text).toContain('2. Second')
    expect(response.content[0]?.text).toContain('3. Third')
  })

  test('success() should format success message', () => {
    const response = ResponseFormatter.success('Operation completed')

    expect(response.content[0]?.text).toContain('✓')
    expect(response.content[0]?.text).toContain('Operation completed')
  })
})

describe('ToolValidator', () => {
  test('requireString() should return valid string', () => {
    const result = ToolValidator.requireString('hello', 'test')
    expect(result).toBe('hello')
  })

  test('requireString() should throw for non-string', () => {
    expect(() => ToolValidator.requireString(123, 'test')).toThrow(McpError)
  })

  test('requireString() should throw for empty string', () => {
    expect(() => ToolValidator.requireString('', 'test')).toThrow(McpError)
    expect(() => ToolValidator.requireString('   ', 'test')).toThrow(McpError)
  })

  test('optionalString() should return value or default', () => {
    expect(ToolValidator.optionalString('hello')).toBe('hello')
    expect(ToolValidator.optionalString(undefined)).toBe('')
    expect(ToolValidator.optionalString(null, 'default')).toBe('default')
  })

  test('requireNumber() should return valid number', () => {
    expect(ToolValidator.requireNumber(42, 'test')).toBe(42)
    expect(ToolValidator.requireNumber(0, 'test')).toBe(0)
    expect(ToolValidator.requireNumber(-1, 'test')).toBe(-1)
  })

  test('requireNumber() should throw for non-number', () => {
    expect(() => ToolValidator.requireNumber('42', 'test')).toThrow(McpError)
    expect(() => ToolValidator.requireNumber(NaN, 'test')).toThrow(McpError)
  })

  test('optionalNumber() should return value or default', () => {
    expect(ToolValidator.optionalNumber(42, 0)).toBe(42)
    expect(ToolValidator.optionalNumber(undefined, 10)).toBe(10)
    expect(ToolValidator.optionalNumber(null, 5)).toBe(5)
  })

  test('requireBoolean() should return valid boolean', () => {
    expect(ToolValidator.requireBoolean(true, 'test')).toBe(true)
    expect(ToolValidator.requireBoolean(false, 'test')).toBe(false)
  })

  test('requireBoolean() should throw for non-boolean', () => {
    expect(() => ToolValidator.requireBoolean(1, 'test')).toThrow(McpError)
    expect(() => ToolValidator.requireBoolean('true', 'test')).toThrow(McpError)
  })

  test('requireArray() should return valid array', () => {
    expect(ToolValidator.requireArray([1, 2, 3], 'test')).toEqual([1, 2, 3])
    expect(ToolValidator.requireArray([], 'test')).toEqual([])
  })

  test('requireArray() should throw for non-array', () => {
    expect(() => ToolValidator.requireArray('not an array', 'test')).toThrow(McpError)
  })

  test('requireEnum() should return valid enum value', () => {
    const allowed = ['a', 'b', 'c'] as const
    expect(ToolValidator.requireEnum('a', allowed, 'test')).toBe('a')
  })

  test('requireEnum() should throw for invalid value', () => {
    const allowed = ['a', 'b', 'c'] as const
    expect(() => ToolValidator.requireEnum('d', allowed, 'test')).toThrow(McpError)
  })
})

describe('ErrorHandler', () => {
  test('toMcpError() should pass through McpError', () => {
    const original = new McpError(ErrorCode.InvalidParams, 'test')
    const result = ErrorHandler.toMcpError(original)
    expect(result).toBe(original)
  })

  test('toMcpError() should convert Error to McpError', () => {
    const error = new Error('Something went wrong')
    const result = ErrorHandler.toMcpError(error)

    expect(result).toBeInstanceOf(McpError)
    expect(result.message).toContain('Something went wrong')
  })

  test('toMcpError() should handle string errors', () => {
    const result = ErrorHandler.toMcpError('string error')

    expect(result).toBeInstanceOf(McpError)
    expect(result.message).toContain('string error')
  })

  test('toMcpError() should handle unknown errors', () => {
    const result = ErrorHandler.toMcpError({ weird: 'object' })

    expect(result).toBeInstanceOf(McpError)
    expect(result.message).toContain('An unknown error occurred')
  })

  test('getErrorInfo() should extract error information', () => {
    const error = new Error('Test error')
    const info = ErrorHandler.getErrorInfo(error)

    expect(info.message).toBe('Test error')
    expect(info.name).toBe('Error')
    expect(info.stack).toBeDefined()
  })

  test('invalidParams() should create InvalidParams error', () => {
    const error = ErrorHandler.invalidParams('Bad input')

    expect(error.code).toBe(ErrorCode.InvalidParams)
    expect(error.message).toContain('Bad input')
  })

  test('methodNotFound() should create MethodNotFound error', () => {
    const error = ErrorHandler.methodNotFound('unknownMethod')

    expect(error.code).toBe(ErrorCode.MethodNotFound)
    expect(error.message).toContain('unknownMethod')
  })

  test('internalError() should create InternalError', () => {
    const error = ErrorHandler.internalError('Server error')

    expect(error.code).toBe(ErrorCode.InternalError)
    expect(error.message).toContain('Server error')
  })
})

describe('RequestContext', () => {
  test('should generate unique ID', () => {
    const ctx1 = new RequestContext()
    const ctx2 = new RequestContext()

    expect(ctx1.id).not.toBe(ctx2.id)
  })

  test('should track start time', () => {
    const before = Date.now()
    const ctx = new RequestContext()
    const after = Date.now()

    expect(ctx.startTime).toBeGreaterThanOrEqual(before)
    expect(ctx.startTime).toBeLessThanOrEqual(after)
  })

  test('should store tool name', () => {
    const ctx = new RequestContext('test_tool')
    expect(ctx.toolName).toBe('test_tool')
  })

  test('getDuration() should return elapsed time', async () => {
    const ctx = new RequestContext()

    // Wait a tiny bit
    await new Promise(resolve => setTimeout(resolve, 10))

    const duration = ctx.getDuration()
    expect(duration).toBeGreaterThanOrEqual(10)
  })

  test('toLogContext() should return log-friendly object', () => {
    const ctx = new RequestContext('test_tool', { extra: 'data' })
    const logCtx = ctx.toLogContext()

    expect(logCtx.requestId).toBe(ctx.id)
    expect(logCtx.toolName).toBe('test_tool')
    expect(logCtx.durationMs).toBeDefined()
    expect(logCtx.extra).toBe('data')
  })
})

describe('Timer', () => {
  test('should measure duration', async () => {
    const timer = createTimer()

    await new Promise(resolve => setTimeout(resolve, 10))

    const duration = timer.stop()
    expect(duration).toBeGreaterThanOrEqual(10)
  })

  test('stop() should lock the duration', async () => {
    const timer = createTimer()
    await new Promise(resolve => setTimeout(resolve, 10))

    const duration1 = timer.stop()
    await new Promise(resolve => setTimeout(resolve, 10))
    const duration2 = timer.getDuration()

    expect(duration1).toBe(duration2)
  })

  test('isStopped() should return correct state', () => {
    const timer = createTimer()
    expect(timer.isStopped()).toBe(false)

    timer.stop()
    expect(timer.isStopped()).toBe(true)
  })
})

describe('generateShortId', () => {
  test('should generate unique IDs', () => {
    const id1 = generateShortId()
    const id2 = generateShortId()

    expect(id1).not.toBe(id2)
  })

  test('should generate string IDs', () => {
    const id = generateShortId()
    expect(typeof id).toBe('string')
    expect(id.length).toBeGreaterThan(0)
  })
})
