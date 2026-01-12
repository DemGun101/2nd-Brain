#!/usr/bin/env bun

import { existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadConfig, validateConfig } from '@/config'

const REQUIRED_BUN_VERSION = '1.0.0'
const REQUIRED_DIRS = ['data', 'logs']

function log(message: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') {
  const symbols = { info: 'ℹ', success: '✓', warn: '⚠', error: '✗' }
  console.log(`${symbols[type]} ${message}`)
}

function checkBunVersion(): boolean {
  const version = Bun.version
  const [major, minor, patch] = version.split('.').map(Number)
  const [reqMajor, reqMinor, reqPatch] = REQUIRED_BUN_VERSION.split('.').map(Number)

  if (major > reqMajor || (major === reqMajor && minor > reqMinor) ||
      (major === reqMajor && minor === reqMinor && patch >= reqPatch)) {
    log(`Bun version ${version} >= ${REQUIRED_BUN_VERSION}`, 'success')
    return true
  }

  log(`Bun version ${version} < ${REQUIRED_BUN_VERSION} required`, 'error')
  return false
}

function createDirectories(): boolean {
  let success = true
  for (const dir of REQUIRED_DIRS) {
    const dirPath = resolve(process.cwd(), dir)
    if (!existsSync(dirPath)) {
      try {
        mkdirSync(dirPath, { recursive: true })
        log(`Created directory: ${dir}`, 'success')
      } catch (error) {
        log(`Failed to create directory: ${dir}`, 'error')
        success = false
      }
    } else {
      log(`Directory exists: ${dir}`, 'info')
    }
  }
  return success
}

function checkEnvFile(): boolean {
  const envPath = resolve(process.cwd(), '.env')
  const examplePath = resolve(process.cwd(), '.env.example')

  if (!existsSync(envPath) && existsSync(examplePath)) {
    try {
      copyFileSync(examplePath, envPath)
      log('Created .env from .env.example - please update with your settings', 'warn')
    } catch {
      log('Failed to copy .env.example to .env', 'error')
      return false
    }
  } else if (existsSync(envPath)) {
    log('.env file exists', 'success')
  } else {
    log('No .env or .env.example found', 'warn')
  }
  return true
}

async function validateConfiguration(): Promise<boolean> {
  try {
    const config = await loadConfig()
    log('Configuration validated successfully', 'success')

    if (!config.vaultPath || config.vaultPath === '/path/to/your/obsidian/vault') {
      log('VAULT_PATH not configured - update .env with your Obsidian vault path', 'warn')
    } else if (!existsSync(config.vaultPath)) {
      log(`Vault path does not exist: ${config.vaultPath}`, 'warn')
    } else {
      log(`Vault path exists: ${config.vaultPath}`, 'success')
    }

    return true
  } catch (error) {
    log(`Configuration error: ${error instanceof Error ? error.message : error}`, 'error')
    return false
  }
}

async function main() {
  console.log('\n🧠 Claude Brain Setup\n')
  console.log('═'.repeat(40))

  let allPassed = true

  // Check Bun version
  console.log('\n📦 Checking Bun version...')
  allPassed = checkBunVersion() && allPassed

  // Create required directories
  console.log('\n📁 Creating directories...')
  allPassed = createDirectories() && allPassed

  // Check/create .env file
  console.log('\n⚙️  Checking environment...')
  allPassed = checkEnvFile() && allPassed

  // Validate configuration
  console.log('\n🔍 Validating configuration...')
  allPassed = await validateConfiguration() && allPassed

  console.log('\n' + '═'.repeat(40))

  if (allPassed) {
    console.log('\n✅ Setup complete! Run `bun run dev` to start development.\n')
    process.exit(0)
  } else {
    console.log('\n⚠️  Setup completed with warnings. Please review above messages.\n')
    process.exit(1)
  }
}

main()
