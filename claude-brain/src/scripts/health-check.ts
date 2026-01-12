#!/usr/bin/env bun

import { existsSync, statSync, accessSync, constants } from 'node:fs'
import { resolve } from 'node:path'
import { loadConfig } from '@/config'

interface HealthCheck {
  name: string
  status: 'pass' | 'fail' | 'warn'
  message: string
}

const checks: HealthCheck[] = []

function addCheck(name: string, status: HealthCheck['status'], message: string) {
  checks.push({ name, status, message })
}

async function checkConfig(): Promise<void> {
  try {
    const config = await loadConfig()
    addCheck('Configuration', 'pass', 'Loaded and validated')
  } catch (error) {
    addCheck('Configuration', 'fail', error instanceof Error ? error.message : 'Failed to load')
  }
}

function checkDirectory(name: string, path: string): void {
  const dirPath = resolve(process.cwd(), path)
  if (existsSync(dirPath)) {
    try {
      accessSync(dirPath, constants.R_OK | constants.W_OK)
      addCheck(name, 'pass', `${path}/ exists and is writable`)
    } catch {
      addCheck(name, 'fail', `${path}/ exists but is not writable`)
    }
  } else {
    addCheck(name, 'warn', `${path}/ does not exist`)
  }
}

async function checkVaultPath(): Promise<void> {
  try {
    const config = await loadConfig()
    if (!config.vaultPath || config.vaultPath === '/path/to/your/obsidian/vault') {
      addCheck('Vault Path', 'warn', 'Not configured')
      return
    }

    if (existsSync(config.vaultPath)) {
      const stats = statSync(config.vaultPath)
      if (stats.isDirectory()) {
        addCheck('Vault Path', 'pass', `Exists: ${config.vaultPath}`)
      } else {
        addCheck('Vault Path', 'fail', 'Path exists but is not a directory')
      }
    } else {
      addCheck('Vault Path', 'fail', `Does not exist: ${config.vaultPath}`)
    }
  } catch {
    addCheck('Vault Path', 'warn', 'Could not verify (config error)')
  }
}

function checkDependencies(): void {
  const pkgPath = resolve(process.cwd(), 'package.json')
  if (!existsSync(pkgPath)) {
    addCheck('Dependencies', 'fail', 'package.json not found')
    return
  }

  const nodeModulesPath = resolve(process.cwd(), 'node_modules')
  if (!existsSync(nodeModulesPath)) {
    addCheck('Dependencies', 'fail', 'node_modules not found - run bun install')
    return
  }

  const requiredDeps = ['hono', '@modelcontextprotocol/sdk', 'zod', 'pino']
  const missingDeps = requiredDeps.filter(dep =>
    !existsSync(resolve(nodeModulesPath, dep))
  )

  if (missingDeps.length > 0) {
    addCheck('Dependencies', 'fail', `Missing: ${missingDeps.join(', ')}`)
  } else {
    addCheck('Dependencies', 'pass', 'All required dependencies installed')
  }
}

async function main() {
  console.log('\n🏥 Claude Brain Health Check\n')
  console.log('═'.repeat(50))

  await checkConfig()
  checkDirectory('Data Directory', 'data')
  checkDirectory('Logs Directory', 'logs')
  await checkVaultPath()
  checkDependencies()

  console.log('')
  for (const check of checks) {
    const symbol = check.status === 'pass' ? '✓' : check.status === 'warn' ? '⚠' : '✗'
    const color = check.status === 'pass' ? '\x1b[32m' : check.status === 'warn' ? '\x1b[33m' : '\x1b[31m'
    console.log(`${color}${symbol}\x1b[0m ${check.name}: ${check.message}`)
  }

  console.log('\n' + '═'.repeat(50))

  const failures = checks.filter(c => c.status === 'fail').length
  const warnings = checks.filter(c => c.status === 'warn').length
  const passes = checks.filter(c => c.status === 'pass').length

  console.log(`\nResults: ${passes} passed, ${warnings} warnings, ${failures} failed\n`)

  process.exit(failures > 0 ? 1 : 0)
}

main()
