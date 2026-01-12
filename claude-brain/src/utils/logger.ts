import pino, { type Logger, type LoggerOptions } from 'pino'
import { mkdirSync, existsSync } from 'node:fs'
import { dirname } from 'node:path'
import type { LogLevel } from '@/config'

/** Create the log directory if it doesn't exist */
function ensureLogDir(logFilePath: string): void {
  const dir = dirname(logFilePath)
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
}

/** Create a configured Pino logger instance */
export function createLogger(level: LogLevel, logFilePath: string): Logger {
  ensureLogDir(logFilePath)

  const isDev = process.env.NODE_ENV !== 'production'

  const baseOptions: LoggerOptions = {
    level,
    timestamp: pino.stdTimeFunctions.isoTime,
    base: {
      pid: process.pid,
      hostname: undefined // Remove hostname for cleaner logs
    }
  }

  if (isDev) {
    // Development: pretty print to console
    return pino({
      ...baseOptions,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid'
        }
      }
    })
  }

  // Production: write to file with rotation support
  const targets: pino.TransportTargetOptions[] = [
    {
      target: 'pino/file',
      options: { destination: logFilePath },
      level
    },
    {
      target: 'pino/file',
      options: { destination: 1 }, // stdout
      level
    }
  ]

  return pino({
    ...baseOptions,
    transport: { targets }
  })
}

/** Create a child logger with component context */
export function createComponentLogger(parentLogger: Logger, component: string): Logger {
  return parentLogger.child({ component })
}

/** Generate a unique request ID */
export function generateRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}

/** Create a child logger with request ID context */
export function createRequestLogger(parentLogger: Logger, requestId: string): Logger {
  return parentLogger.child({ requestId })
}
