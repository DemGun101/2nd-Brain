# Claude Brain - Phase 0: Project Foundation

## Project Context

You are building **Claude Brain**, a locally-running development assistant system that bridges Obsidian knowledge vaults with Claude Code through the Model Context Protocol (MCP). This system maintains persistent project memory, automatically injects relevant context, and reduces token waste by up to 70%.

### Core Value Proposition
- Eliminates repetitive context explanations to Claude Code
- Maintains project memory across sessions using Obsidian vault
- Semantic memory system learns from past decisions
- Runs completely locally with zero cloud dependencies
- Compiles to single portable executable
- Zero ongoing costs beyond $20/month Claude Code subscription

### System Architecture Overview
```
┌─────────────────┐
│  Claude Code    │
│  (stdio/MCP)    │
└────────┬────────┘
         │
┌────────▼────────────────────────────────┐
│     Claude Brain MCP Server              │
│  ┌──────────────────────────────────┐   │
│  │  MCP Protocol Layer              │   │
│  └──────────────────────────────────┘   │
│  ┌──────────────────────────────────┐   │
│  │  Tool Handlers                   │   │
│  │  - get_project_context           │   │
│  │  - remember_decision             │   │
│  │  - recall_similar                │   │
│  │  - update_progress               │   │
│  └──────────────────────────────────┘   │
│  ┌──────────────────────────────────┐   │
│  │  Context Assembler               │   │
│  └──────────────────────────────────┘   │
└──────┬────────────────────┬──────────────┘
       │                    │
┌──────▼──────────┐   ┌────▼──────────────┐
│ Obsidian Vault  │   │  Vector Database  │
│ (File System)   │   │  (Embeddings)     │
└─────────────────┘   └───────────────────┘
```

## Tech Stack

### Core Runtime & Framework
- **Bun**: Runtime (fast, TypeScript-native, built-in bundler)
- **Hono**: Web framework (lightweight, fast, TypeScript-first)
- **TypeScript**: Language (strict mode enabled)

### Key Dependencies (to be added)
- **@modelcontextprotocol/sdk**: MCP server implementation
- **Zod**: Schema validation
- **Pino**: Structured logging
- **dotenv**: Environment variable management

### Future Dependencies (later phases)
- **ChromaDB** or **SQLite with vector extensions**: Vector storage
- **@xenova/transformers**: Local embeddings (Transformers.js)
- **Chokidar**: File watching (if Bun's watch is insufficient)

## Your Mission: Phase 0 - Project Foundation

You need to complete ALL tasks in Phase 0 before we move to Phase 1. This phase establishes the foundation that everything else builds on.

---

## Task 0.1: Initialize Project Structure

### Objective
Create base repository with proper Bun + Hono + TypeScript setup.

### Requirements

1. **Initialize Bun Project**
   - Create new directory: `claude-brain`
   - Run `bun init` with TypeScript
   - Configure `tsconfig.json` with:
     - Strict mode enabled
     - Path aliases: `@/*` maps to `src/*`
     - ES modules
     - Target: ESNext
     - Module resolution: bundler

2. **Install Core Dependencies**
   ```bash
   bun add hono @modelcontextprotocol/sdk zod pino pino-pretty dotenv
   bun add -d @types/node @types/bun
   ```

3. **Create Directory Structure**
   ```
   claude-brain/
   ├── src/
   │   ├── index.ts              # Main entry point
   │   ├── server/               # MCP server code (Phase 1)
   │   ├── vault/                # Obsidian integration (Phase 2)
   │   ├── memory/               # Vector DB & embeddings (Phase 3)
   │   ├── orchestrator/         # Event coordination (Phase 4)
   │   ├── context/              # Context assembly (Phase 5)
   │   ├── tools/                # MCP tool implementations (Phase 6)
   │   ├── config/               # Configuration management
   │   ├── utils/                # Shared utilities
   │   └── types/                # TypeScript type definitions
   ├── data/                     # Local data storage (gitignored)
   ├── logs/                     # Log files (gitignored)
   ├── dist/                     # Build output (gitignored)
   ├── tests/                    # Test files
   ├── .env.example              # Environment template
   ├── .gitignore
   ├── package.json
   ├── tsconfig.json
   ├── bunfig.toml               # Bun configuration
   └── README.md
   ```

4. **Create .gitignore**
   ```
   node_modules/
   dist/
   build/
   data/
   logs/
   .env
   .env.local
   *.log
   .DS_Store
   *.swp
   *.swo
   .vscode/
   .idea/
   ```

5. **Create .env.example**
   ```env
   # Obsidian Vault Configuration
   VAULT_PATH=/path/to/your/obsidian/vault

   # Server Configuration
   MCP_SERVER_NAME=claude-brain
   MCP_SERVER_VERSION=0.1.0
   LOG_LEVEL=info

   # Database Configuration (Phase 3)
   DB_PATH=./data/memory.db

   # Development
   NODE_ENV=development
   ```

6. **Initialize package.json Scripts**
   ```json
   {
     "scripts": {
       "dev": "bun --watch src/index.ts",
       "build": "bun build src/index.ts --outdir dist --target bun",
       "build:binary": "bun build src/index.ts --compile --outfile claude-brain",
       "start": "bun dist/index.js",
       "test": "bun test",
       "clean": "rm -rf dist build claude-brain",
       "install:setup": "bun install && bun run setup"
     }
   }
   ```

7. **Create Basic README.md**
   - Project description
   - Installation instructions
   - Basic usage
   - Development setup
   - Project structure overview

### Deliverable
A complete project skeleton with all directories, configuration files, and dependencies installed.

---

## Task 0.2: Define Configuration Schema

### Objective
Create a robust configuration system that validates settings and supports multiple environments.

### Requirements

1. **Create `src/config/schema.ts`**
   - Define configuration interface using Zod
   - Include fields for:
     - `vaultPath`: string (absolute path to Obsidian vault)
     - `serverName`: string (MCP server identifier)
     - `serverVersion`: string (semver format)
     - `logLevel`: enum ('debug' | 'info' | 'warn' | 'error')
     - `logFilePath`: string (path to log file)
     - `dbPath`: string (path to vector database)
     - `port`: number (for future HTTP interface)
     - `enableFileWatch`: boolean
     - `cacheSize`: number (MB for context cache)

2. **Create `src/config/loader.ts`**
   - Load from environment variables
   - Load from config file if exists (`.claudebrainrc.json`)
   - Merge with sensible defaults
   - Validate using Zod schema
   - Export validated config object
   - Handle validation errors gracefully with helpful messages

3. **Create `src/config/defaults.ts`**
   - Define default configuration values:
     ```typescript
     {
       serverName: 'claude-brain',
       serverVersion: '0.1.0',
       logLevel: 'info',
       logFilePath: './logs/claude-brain.log',
       dbPath: './data/memory.db',
       port: 3000,
       enableFileWatch: true,
       cacheSize: 100 // MB
     }
     ```

4. **Create `src/config/watcher.ts`**
   - Watch config file for changes
   - Emit event when config changes
   - Reload config on change (hot-reload)
   - Validate new config before applying

5. **Create `src/config/index.ts`**
   - Export unified config interface
   - Export config loader function
   - Export config validation function
   - Export type definitions

### Deliverable
Complete configuration system that loads, validates, and hot-reloads settings from multiple sources.

---

## Task 0.3: Setup Logging System

### Objective
Implement structured logging for debugging and monitoring throughout the system.

### Requirements

1. **Create `src/utils/logger.ts`**
   - Initialize Pino logger with configuration:
     - Log level from config
     - Timestamp on every log entry
     - Context fields (component, requestId)
     - File output with rotation
     - Console output with pretty printing in development
   
2. **Configure Log Levels**
   ```typescript
   - debug: Detailed debugging information
   - info: General informational messages
   - warn: Warning messages for non-critical issues
   - error: Error messages for failures
   ```

3. **Create Child Loggers**
   - Method to create child loggers with component context
   - Example: `logger.child({ component: 'mcp-server' })`
   - Each major component should have its own child logger

4. **Implement Log Rotation**
   - Daily rotation of log files
   - Keep last 7 days of logs
   - Max file size: 10MB before rotation
   - Compress old logs

5. **Create Log Utilities**
   - `src/utils/logger-utils.ts`:
     - `logToolCall(toolName, params)`: Log MCP tool invocations
     - `logAgentActivity(action, context)`: Log agent decisions
     - `logPerformance(operation, duration)`: Log performance metrics
     - `logError(error, context)`: Log errors with stack traces

6. **Add Request ID Tracking**
   - Generate unique ID for each MCP request
   - Include in all log entries for that request
   - Enables request tracing through system

### Deliverable
Comprehensive logging system that helps debug issues and monitor system behavior.

---

## Task 0.4: Create Development Scripts

### Objective
Setup convenient workflows for development, building, and testing.

### Requirements

1. **Development Mode Script (`dev`)**
   - Run with hot reload using `bun --watch`
   - Load development environment variables
   - Enable verbose logging
   - Show startup banner with configuration
   - Auto-restart on crash

2. **Build Scripts**
   
   **Production Build (`build`)**
   - Bundle for production
   - Minify output
   - Generate source maps
   - Output to `dist/`
   - Validate build success
   
   **Binary Build (`build:binary`)**
   - Compile to standalone executable
   - Include all necessary assets
   - Target current platform
   - Output to root as `claude-brain`
   
   **Multi-Platform Build (`build:all`)**
   - Build for Windows (x64)
   - Build for macOS (Intel + ARM)
   - Build for Linux (x64)
   - Output to `build/` with platform names

3. **Testing Script (`test`)**
   - Run all tests using Bun test runner
   - Generate coverage report
   - Fail on coverage below 80%
   - Watch mode for development

4. **Clean Script (`clean`)**
   - Remove `dist/` directory
   - Remove `build/` directory
   - Remove compiled binaries
   - Remove log files (optional)
   - Reset data directory (optional, with prompt)

5. **Setup Script (`setup`)**
   - Check Bun version (>= 1.0.0)
   - Verify all dependencies installed
   - Create necessary directories (data, logs)
   - Check vault path if configured
   - Validate configuration
   - Run initial health checks
   - Display success message with next steps

6. **Create `src/scripts/` directory**
   - `setup.ts`: Initial setup logic
   - `health-check.ts`: System health validation
   - `version-check.ts`: Dependency version verification

### Deliverable
Complete set of development scripts that make working on the project smooth and efficient.

---

## Acceptance Criteria for Phase 0

Before proceeding to Phase 1, verify:

### Structure
- [ ] All directories created with proper organization
- [ ] All configuration files present and valid
- [ ] .gitignore prevents committing sensitive data
- [ ] README.md provides clear project overview

### Configuration
- [ ] Configuration loads from environment variables
- [ ] Configuration loads from config file
- [ ] Configuration validates with Zod
- [ ] Defaults are sensible and documented
- [ ] Hot-reload works for config changes

### Logging
- [ ] Logs write to both console and file
- [ ] Log levels work correctly
- [ ] Child loggers include component context
- [ ] Log rotation works (test by creating large logs)
- [ ] Performance logging utilities work

### Scripts
- [ ] `bun run dev` starts development server with hot reload
- [ ] `bun run build` creates production bundle
- [ ] `bun run build:binary` creates standalone executable
- [ ] `bun run test` runs tests (even if no tests yet)
- [ ] `bun run clean` removes all generated files
- [ ] `bun run setup` validates environment

### Code Quality
- [ ] TypeScript strict mode enabled
- [ ] No TypeScript errors
- [ ] Path aliases work (`@/` imports)
- [ ] All files have proper JSDoc comments
- [ ] Code follows consistent style

### Testing
- [ ] Create at least one test file for config loading
- [ ] Test validates config schema
- [ ] Test verifies defaults are applied
- [ ] All tests pass

---

## Implementation Notes

### Start Small
Begin with `src/index.ts` that just:
1. Loads configuration
2. Initializes logger
3. Logs startup message
4. Waits for SIGTERM/SIGINT to shutdown

### Code Organization
- Keep files small and focused (< 200 lines)
- Use clear, descriptive names
- Export only what's needed
- Write JSDoc comments for public APIs
- Use TypeScript types everywhere

### Error Handling
- Never let errors crash the process silently
- Always log errors with context
- Validate inputs at boundaries
- Use Result types or try-catch appropriately

### Testing
- Create test file alongside source file
- Test configuration loading thoroughly
- Test error cases, not just happy paths
- Use descriptive test names

---

## Example Minimal `src/index.ts`

```typescript
#!/usr/bin/env bun

import { loadConfig } from '@/config'
import { createLogger } from '@/utils/logger'

async function main() {
  // Load and validate configuration
  const config = await loadConfig()
  
  // Initialize logger with configuration
  const logger = createLogger(config.logLevel, config.logFilePath)
  
  // Log startup
  logger.info({
    serverName: config.serverName,
    serverVersion: config.serverVersion,
    vaultPath: config.vaultPath
  }, 'Claude Brain starting...')
  
  // Setup graceful shutdown
  const shutdown = (signal: string) => {
    logger.info({ signal }, 'Shutting down gracefully...')
    process.exit(0)
  }
  
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
  
  logger.info('Claude Brain ready. Phase 0 complete!')
  logger.info('Phase 1: MCP Server will be implemented next.')
}

main().catch((error) => {
  console.error('Fatal error during startup:', error)
  process.exit(1)
})
```

---

## Next Steps After Phase 0

Once Phase 0 is complete and verified:
1. Create git repository and make initial commit
2. Tag as `v0.0.1-phase0`
3. Test that binary compiles successfully
4. Run on a clean machine to verify portability
5. Proceed to **Phase 1: MCP Server Foundation**

---

## Questions or Issues?

If you encounter problems:
1. Check Bun documentation: https://bun.sh/docs
2. Check Hono documentation: https://hono.dev/
3. Check MCP SDK: https://docs.anthropic.com/en/docs/build-with-claude/mcp
4. Review error messages carefully - they usually indicate the issue
5. Test each component in isolation before integration

---

## Summary

Phase 0 creates:
- ✅ Complete project structure
- ✅ Validated configuration system
- ✅ Production-ready logging
- ✅ Convenient development scripts
- ✅ Solid foundation for Phase 1

**Time Estimate**: 4-6 hours for a developer familiar with TypeScript and Bun.

**Completion Signal**: When you can run `bun run build:binary` and get a working executable that starts up, loads config, logs messages, and shuts down gracefully.

---

Ready to build? Start with Task 0.1 and work through sequentially. Good luck! 🚀
