/**
 * TaskParser Tests
 */

import { describe, test, expect } from 'bun:test'
import { TaskParser, type Task } from '@/orchestrator/task-parser'
import type { MarkdownFile } from '@/vault/types'

function createMarkdownFile(
  content: string,
  frontmatter: Record<string, unknown> = {}
): MarkdownFile {
  return {
    path: '/test/file.md',
    content,
    frontmatter: { project: 'test-project', ...frontmatter },
    rawContent: content
  }
}

describe('TaskParser', () => {
  describe('extractFromFile', () => {
    test('should extract checkbox tasks from content', () => {
      const file = createMarkdownFile(`
# Tasks

- [ ] Todo task
- [x] Completed task
- [>] In progress task
- [!] Blocked task
      `)

      const tasks = TaskParser.extractFromFile(file)

      expect(tasks.length).toBe(4)

      const todoTask = tasks.find(t => t.title === 'Todo task')
      expect(todoTask?.status).toBe('todo')

      const completedTask = tasks.find(t => t.title === 'Completed task')
      expect(completedTask?.status).toBe('done')

      const inProgressTask = tasks.find(t => t.title === 'In progress task')
      expect(inProgressTask?.status).toBe('in-progress')

      const blockedTask = tasks.find(t => t.title === 'Blocked task')
      expect(blockedTask?.status).toBe('blocked')
    })

    test('should extract priority from tags', () => {
      const file = createMarkdownFile(`
- [ ] High priority task #high
- [ ] Medium priority task #medium
- [ ] Low priority task #low
      `)

      const tasks = TaskParser.extractFromFile(file)

      expect(tasks.length).toBe(3)

      const highTask = tasks.find(t => t.title === 'High priority task')
      expect(highTask?.priority).toBe('high')

      const mediumTask = tasks.find(t => t.title === 'Medium priority task')
      expect(mediumTask?.priority).toBe('medium')

      const lowTask = tasks.find(t => t.title === 'Low priority task')
      expect(lowTask?.priority).toBe('low')
    })

    test('should extract due dates', () => {
      const file = createMarkdownFile(`
- [ ] Task with bracket due [due: 2024-12-25]
- [ ] Task with at due @due(2024-01-15)
      `)

      const tasks = TaskParser.extractFromFile(file)

      expect(tasks.length).toBe(2)

      const bracketTask = tasks.find(t => t.title.includes('bracket'))
      expect(bracketTask?.dueDate).toBeInstanceOf(Date)
      expect(bracketTask?.dueDate?.toISOString().split('T')[0]).toBe('2024-12-25')

      const atTask = tasks.find(t => t.title.includes('at due'))
      expect(atTask?.dueDate).toBeInstanceOf(Date)
      expect(atTask?.dueDate?.toISOString().split('T')[0]).toBe('2024-01-15')
    })

    test('should extract tasks from frontmatter', () => {
      const file = createMarkdownFile('', {
        tasks: [
          { title: 'Frontmatter task 1', status: 'todo' },
          { title: 'Frontmatter task 2', status: 'done', priority: 'high' }
        ]
      })

      const tasks = TaskParser.extractFromFile(file)

      expect(tasks.length).toBe(2)

      const task1 = tasks.find(t => t.title === 'Frontmatter task 1')
      expect(task1?.status).toBe('todo')

      const task2 = tasks.find(t => t.title === 'Frontmatter task 2')
      expect(task2?.status).toBe('done')
      expect(task2?.priority).toBe('high')
    })

    test('should use asterisk for checkbox tasks too', () => {
      const file = createMarkdownFile(`
* [ ] Asterisk todo
* [x] Asterisk done
      `)

      const tasks = TaskParser.extractFromFile(file)

      expect(tasks.length).toBe(2)
    })

    test('should set project from frontmatter', () => {
      const file = createMarkdownFile('- [ ] Test task', {
        project: 'my-project'
      })

      const tasks = TaskParser.extractFromFile(file)

      expect(tasks[0].project).toBe('my-project')
    })
  })

  describe('validateTask', () => {
    test('should validate a valid task', () => {
      const task: Task = {
        id: 'test-id',
        title: 'Test task',
        status: 'todo',
        project: 'test-project',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      expect(TaskParser.validateTask(task)).toBe(true)
    })

    test('should reject invalid tasks', () => {
      expect(TaskParser.validateTask(null)).toBe(false)
      expect(TaskParser.validateTask({})).toBe(false)
      expect(TaskParser.validateTask({ id: 'test' })).toBe(false)
      expect(TaskParser.validateTask({ id: 'test', title: 'test' })).toBe(false)
      expect(TaskParser.validateTask({
        id: 'test',
        title: 'test',
        status: 'invalid'
      })).toBe(false)
    })
  })

  describe('formatAsMarkdown', () => {
    test('should format todo task', () => {
      const task: Task = {
        id: 'test',
        title: 'Test task',
        status: 'todo',
        project: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const markdown = TaskParser.formatAsMarkdown(task)

      expect(markdown).toBe('- [ ] Test task')
    })

    test('should format done task', () => {
      const task: Task = {
        id: 'test',
        title: 'Test task',
        status: 'done',
        project: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const markdown = TaskParser.formatAsMarkdown(task)

      expect(markdown).toBe('- [x] Test task')
    })

    test('should format in-progress task', () => {
      const task: Task = {
        id: 'test',
        title: 'Test task',
        status: 'in-progress',
        project: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const markdown = TaskParser.formatAsMarkdown(task)

      expect(markdown).toBe('- [>] Test task')
    })

    test('should format blocked task', () => {
      const task: Task = {
        id: 'test',
        title: 'Test task',
        status: 'blocked',
        project: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const markdown = TaskParser.formatAsMarkdown(task)

      expect(markdown).toBe('- [!] Test task')
    })

    test('should include priority tag', () => {
      const task: Task = {
        id: 'test',
        title: 'Test task',
        status: 'todo',
        priority: 'high',
        project: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const markdown = TaskParser.formatAsMarkdown(task)

      expect(markdown).toBe('- [ ] Test task #high')
    })

    test('should include due date', () => {
      const task: Task = {
        id: 'test',
        title: 'Test task',
        status: 'todo',
        dueDate: new Date('2024-12-25'),
        project: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const markdown = TaskParser.formatAsMarkdown(task)

      expect(markdown).toBe('- [ ] Test task [due: 2024-12-25]')
    })
  })

  describe('filterByStatus', () => {
    test('should filter tasks by status', () => {
      const tasks: Task[] = [
        { id: '1', title: 'Task 1', status: 'todo', project: 'test', createdAt: new Date(), updatedAt: new Date() },
        { id: '2', title: 'Task 2', status: 'done', project: 'test', createdAt: new Date(), updatedAt: new Date() },
        { id: '3', title: 'Task 3', status: 'todo', project: 'test', createdAt: new Date(), updatedAt: new Date() }
      ]

      const todoTasks = TaskParser.filterByStatus(tasks, 'todo')

      expect(todoTasks.length).toBe(2)
      todoTasks.forEach(t => expect(t.status).toBe('todo'))
    })
  })

  describe('getOverdueTasks', () => {
    test('should find overdue tasks', () => {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)

      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)

      const tasks: Task[] = [
        { id: '1', title: 'Overdue', status: 'todo', dueDate: yesterday, project: 'test', createdAt: new Date(), updatedAt: new Date() },
        { id: '2', title: 'Future', status: 'todo', dueDate: tomorrow, project: 'test', createdAt: new Date(), updatedAt: new Date() },
        { id: '3', title: 'Done overdue', status: 'done', dueDate: yesterday, project: 'test', createdAt: new Date(), updatedAt: new Date() },
        { id: '4', title: 'No date', status: 'todo', project: 'test', createdAt: new Date(), updatedAt: new Date() }
      ]

      const overdue = TaskParser.getOverdueTasks(tasks)

      expect(overdue.length).toBe(1)
      expect(overdue[0].title).toBe('Overdue')
    })
  })

  describe('sortByPriority', () => {
    test('should sort by priority then due date', () => {
      const today = new Date()
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)

      const tasks: Task[] = [
        { id: '1', title: 'Low no date', status: 'todo', priority: 'low', project: 'test', createdAt: new Date(), updatedAt: new Date() },
        { id: '2', title: 'High tomorrow', status: 'todo', priority: 'high', dueDate: tomorrow, project: 'test', createdAt: new Date(), updatedAt: new Date() },
        { id: '3', title: 'High today', status: 'todo', priority: 'high', dueDate: today, project: 'test', createdAt: new Date(), updatedAt: new Date() },
        { id: '4', title: 'Medium', status: 'todo', priority: 'medium', project: 'test', createdAt: new Date(), updatedAt: new Date() }
      ]

      const sorted = TaskParser.sortByPriority(tasks)

      expect(sorted[0].title).toBe('High today')
      expect(sorted[1].title).toBe('High tomorrow')
      expect(sorted[2].title).toBe('Medium')
      expect(sorted[3].title).toBe('Low no date')
    })
  })
})
