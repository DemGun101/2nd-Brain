# Claude Brain - Phase 1: MCP Server Foundation

## Phase 0 Completion Status ✅

Excellent work! Phase 0 is complete with all components verified:
- ✅ Bun + TypeScript + Hono setup working
- ✅ Configuration system with Zod validation and hot-reload
- ✅ Pino logging with structured output
- ✅ Development scripts all functional
- ✅ Binary compilation working (111 MB executable)

**Project Structure Created:**
```
claude-brain/
├── src/
│   ├── index.ts
│   ├── config/
│   ├── utils/
│   └── types/
├── data/ (gitignored)
├── logs/ (gitignored)
└── dist/
```

---

## Your Mission: Phase 1 - MCP Server Foundation

Phase 1 builds the **Model Context Protocol (MCP) server** that enables Claude Code to communicate with your system. This is the critical bridge between Claude Code and your local project context.

### What You'll Build

The MCP server will:
1. Accept stdio communication from Claude Code
2. Expose tools Claude Code can call (get context, remember decisions, etc.)
3. Handle requests and return formatted responses
4. Manage errors gracefully
5. Support the full MCP protocol specification

### Architecture for This Phase

```
┌─────────────────────────────────────────────┐
│  Claude Code (Client)                        │
│  - Sends tool requests via stdio            │
│  - Receives tool responses                  │
└─────────────┬───────────────────────────────┘
              │ JSON-RPC over stdio
              │
┌─────────────▼───────────────────────────────┐
│  MCP Server (Claude Brain)                  │
│  ┌────────────────────────────────────────┐ │
│  │  Transport Layer (stdio)               │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Request Router                        │ │
│  │  - ListToolsRequest                    │ │
│  │  - CallToolRequest                     │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Tool Handlers (stubs for now)         │ │
│  │  - get_project_context                 │ │
│  │  - update_progress                     │ │
│  │  - remember_decision                   │ │
│  │  - recall_similar                      │ │
│  │  - get_code_standards                  │ │
│  │  - list_projects                       │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │  Protocol Utilities                    │ │
│  │  - Response formatters                 │ │
│  │  - Error handlers                      │ │
│  │  - Validators                          │ │
│  └────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

---

## Task 1.1: Implement Basic MCP Server

### Objective
Create a functional MCP server that communicates with Claude Code via stdio.

### Requirements

1. **Create `src/server/mcp-server.ts`**

   Implement the main MCP server class:
   ```typescript
   import { Server } from '@modelcontextprotocol/sdk/server/index.js'
   import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
   
   export class ClaudeBrainMCPServer {
     private server: Server
     private logger: Logger
     
     constructor(config: Config, logger: Logger)
     async start(): Promise<void>
     async stop(): Promise<void>
   }
   ```

2. **Initialize MCP Server with Metadata**
   - Server name: From config (`claude-brain`)
   - Server version: From config (`0.1.0`)
   - Capabilities:
     ```typescript
     {
       tools: {}, // We provide tools
       // resources and prompts will be added in later phases
     }
     ```

3. **Setup Stdio Transport**
   - Use `StdioServerTransport` from MCP SDK
   - Connect to stdin/stdout for communication
   - Handle transport errors gracefully
   - Log all incoming and outgoing messages (at debug level)

4. **Implement Connection Lifecycle**
   - Log when server starts listening
   - Log when client connects
   - Handle connection errors
   - Implement graceful shutdown on SIGTERM/SIGINT
   - Close transport cleanly on shutdown

5. **Add Server Status Monitoring**
   - Track connection status (disconnected, connecting, connected)
   - Log connection state changes
   - Emit events for connection lifecycle
   - Add health check method returning server status

6. **Error Handling**
   - Catch and log all server errors
   - Don't crash on protocol errors
   - Return proper error responses to client
   - Log stack traces for debugging

### File Structure to Create
```
src/server/
├── mcp-server.ts           # Main server class
├── types.ts                # MCP-specific types
└── index.ts                # Barrel export
```

### Example `src/server/mcp-server.ts` Structure

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError
} from '@modelcontextprotocol/sdk/types.js'

export class ClaudeBrainMCPServer {
  private server: Server
  private logger: Logger
  private config: Config
  private isRunning: boolean = false

  constructor(config: Config, logger: Logger) {
    this.config = config
    this.logger = logger.child({ component: 'mcp-server' })
    
    // Initialize MCP Server
    this.server = new Server(
      {
        name: config.serverName,
        version: config.serverVersion,
      },
      {
        capabilities: {
          tools: {},
        },
      }
    )
    
    // Setup request handlers
    this.setupHandlers()
  }

  private setupHandlers(): void {
    // Will implement in Task 1.3
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Server already running')
      return
    }

    try {
      this.logger.info('Starting MCP server...')
      
      const transport = new StdioServerTransport()
      await this.server.connect(transport)
      
      this.isRunning = true
      this.logger.info({
        name: this.config.serverName,
        version: this.config.serverVersion
      }, 'MCP server started successfully')
      
    } catch (error) {
      this.logger.error({ error }, 'Failed to start MCP server')
      throw error
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return
    }

    try {
      this.logger.info('Stopping MCP server...')
      await this.server.close()
      this.isRunning = false
      this.logger.info('MCP server stopped')
    } catch (error) {
      this.logger.error({ error }, 'Error stopping MCP server')
      throw error
    }
  }

  getStatus(): ServerStatus {
    return {
      running: this.isRunning,
      name: this.config.serverName,
      version: this.config.serverVersion,
    }
  }
}
```

### Update `src/index.ts`

Modify to initialize and start the MCP server:

```typescript
import { loadConfig } from '@/config'
import { createLogger } from '@/utils/logger'
import { ClaudeBrainMCPServer } from '@/server'

async function main() {
  const config = await loadConfig()
  const logger = createLogger(config.logLevel, config.logFilePath)
  
  logger.info('Claude Brain initializing...')
  
  // Create MCP server
  const mcpServer = new ClaudeBrainMCPServer(config, logger)
  
  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down...')
    await mcpServer.stop()
    process.exit(0)
  }
  
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
  
  // Start server
  await mcpServer.start()
  
  logger.info('Claude Brain ready and listening for MCP connections')
}

main().catch((error) => {
  console.error('Fatal error:', error)
  process.exit(1)
})
```

---

## Task 1.2: Define Core MCP Tools Interface

### Objective
Design the tool schemas that Claude Code will use to interact with your system.

### Requirements

1. **Create `src/tools/schemas.ts`**

   Define ALL tool schemas using proper MCP tool format:

   ```typescript
   import { z } from 'zod'
   
   export const TOOLS = {
     GET_PROJECT_CONTEXT: {
       name: 'get_project_context',
       description: 'Retrieves complete project context including standards, progress, past decisions, and relevant memories. This is the primary tool for getting context about a project.',
       inputSchema: {
         type: 'object',
         properties: {
           project_name: {
             type: 'string',
             description: 'Name of the project to get context for'
           },
           include_memories: {
             type: 'boolean',
             description: 'Whether to include similar past decisions from semantic memory',
             default: true
           },
           memory_limit: {
             type: 'number',
             description: 'Maximum number of relevant memories to include',
             default: 5
           }
         },
         required: ['project_name']
       }
     },
     
     UPDATE_PROGRESS: {
       name: 'update_progress',
       description: 'Updates project progress tracking with completed tasks and next steps. Use this when you complete a task or make significant progress.',
       inputSchema: {
         type: 'object',
         properties: {
           project_name: {
             type: 'string',
             description: 'Name of the project'
           },
           completed_task: {
             type: 'string',
             description: 'Description of what was just completed'
           },
           next_steps: {
             type: 'string',
             description: 'What should be done next'
           },
           notes: {
             type: 'string',
             description: 'Optional additional notes or context'
           }
         },
         required: ['project_name', 'completed_task', 'next_steps']
       }
     },
     
     REMEMBER_DECISION: {
       name: 'remember_decision',
       description: 'Stores an important architectural or technical decision in long-term memory. Use this for decisions that should influence future development.',
       inputSchema: {
         type: 'object',
         properties: {
           project_name: {
             type: 'string',
             description: 'Project this decision relates to'
           },
           context: {
             type: 'string',
             description: 'What situation or problem led to this decision'
           },
           decision: {
             type: 'string',
             description: 'The decision that was made'
           },
           reasoning: {
             type: 'string',
             description: 'Why this decision was made'
           },
           alternatives_considered: {
             type: 'string',
             description: 'Other options that were considered'
           },
           tags: {
             type: 'array',
             items: { type: 'string' },
             description: 'Tags for categorizing this decision'
           }
         },
         required: ['project_name', 'context', 'decision', 'reasoning']
       }
     },
     
     RECALL_SIMILAR: {
       name: 'recall_similar',
       description: 'Finds past decisions and context similar to the current situation using semantic search. Helps learn from past experience.',
       inputSchema: {
         type: 'object',
         properties: {
           query: {
             type: 'string',
             description: 'Description of current situation or question'
           },
           project_filter: {
             type: 'string',
             description: 'Optional: only search within specific project'
           },
           limit: {
             type: 'number',
             description: 'Maximum number of results to return',
             default: 5
           },
           min_similarity: {
             type: 'number',
             description: 'Minimum similarity score (0-1)',
             default: 0.7
           }
         },
         required: ['query']
       }
     },
     
     GET_CODE_STANDARDS: {
       name: 'get_code_standards',
       description: 'Retrieves coding standards, patterns, and conventions for a project. Includes global standards merged with project-specific rules.',
       inputSchema: {
         type: 'object',
         properties: {
           project_name: {
             type: 'string',
             description: 'Name of the project'
           },
           language: {
             type: 'string',
             description: 'Optional: filter standards by programming language'
           }
         },
         required: ['project_name']
       }
     },
     
     LIST_PROJECTS: {
       name: 'list_projects',
       description: 'Lists all available projects in the Obsidian vault with their metadata and status.',
       inputSchema: {
         type: 'object',
         properties: {
           status_filter: {
             type: 'string',
             enum: ['active', 'archived', 'planning', 'all'],
             description: 'Filter projects by status',
             default: 'active'
           }
         }
       }
     }
   } as const
   ```

2. **Create `src/tools/types.ts`**

   Define TypeScript types for tool inputs and outputs:

   ```typescript
   // Input types (derived from schemas)
   export interface GetProjectContextInput {
     project_name: string
     include_memories?: boolean
     memory_limit?: number
   }

   export interface UpdateProgressInput {
     project_name: string
     completed_task: string
     next_steps: string
     notes?: string
   }

   export interface RememberDecisionInput {
     project_name: string
     context: string
     decision: string
     reasoning: string
     alternatives_considered?: string
     tags?: string[]
   }

   export interface RecallSimilarInput {
     query: string
     project_filter?: string
     limit?: number
     min_similarity?: number
   }

   export interface GetCodeStandardsInput {
     project_name: string
     language?: string
   }

   export interface ListProjectsInput {
     status_filter?: 'active' | 'archived' | 'planning' | 'all'
   }

   // Output types (for now, simple string responses)
   export interface ToolResponse {
     content: Array<{
       type: 'text'
       text: string
     }>
   }
   ```

3. **Create Tool Registry**

   Create `src/tools/registry.ts`:
   ```typescript
   import { TOOLS } from './schemas'
   
   export class ToolRegistry {
     static getAllTools() {
       return Object.values(TOOLS)
     }
     
     static getToolByName(name: string) {
       return Object.values(TOOLS).find(tool => tool.name === name)
     }
     
     static validateToolExists(name: string): boolean {
       return this.getToolByName(name) !== undefined
     }
   }
   ```

4. **Add JSDoc Documentation**

   Add comprehensive comments to all tool schemas explaining:
   - When to use each tool
   - What parameters do
   - Expected output format
   - Usage examples

---

## Task 1.3: Implement Tool Request Handlers

### Objective
Create the request handling logic that processes MCP requests and routes them to appropriate handlers.

### Requirements

1. **Create `src/server/handlers/list-tools.ts`**

   Handles the `tools/list` request:
   ```typescript
   import { ToolRegistry } from '@/tools/registry'
   
   export async function handleListTools() {
     const tools = ToolRegistry.getAllTools()
     
     return {
       tools: tools
     }
   }
   ```

2. **Create `src/server/handlers/call-tool.ts`**

   Handles the `tools/call` request and routes to specific tool handlers:
   ```typescript
   import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'
   import { ToolRegistry } from '@/tools/registry'
   
   export async function handleCallTool(
     name: string,
     args: Record<string, unknown>,
     logger: Logger
   ) {
     logger.info({ toolName: name, args }, 'Tool called')
     
     // Validate tool exists
     if (!ToolRegistry.validateToolExists(name)) {
       throw new McpError(
         ErrorCode.MethodNotFound,
         `Unknown tool: ${name}`
       )
     }
     
     // Route to specific handler based on tool name
     switch (name) {
       case 'get_project_context':
         return handleGetProjectContext(args)
       case 'update_progress':
         return handleUpdateProgress(args)
       case 'remember_decision':
         return handleRememberDecision(args)
       case 'recall_similar':
         return handleRecallSimilar(args)
       case 'get_code_standards':
         return handleGetCodeStandards(args)
       case 'list_projects':
         return handleListProjects(args)
       default:
         throw new McpError(
           ErrorCode.InternalError,
           `Handler not implemented for tool: ${name}`
         )
     }
   }
   ```

3. **Create Stub Handlers for Each Tool**

   Create `src/server/handlers/tools/` directory with a file for each tool:

   **`get-project-context.ts`** (stub):
   ```typescript
   import { GetProjectContextInput, ToolResponse } from '@/tools/types'
   import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'
   
   export async function handleGetProjectContext(
     args: unknown
   ): Promise<ToolResponse> {
     // TODO: Implement in Phase 6
     // For now, return mock response
     
     const input = args as GetProjectContextInput
     
     return {
       content: [{
         type: 'text',
         text: `[STUB] Getting context for project: ${input.project_name}
         
This is a placeholder response. Full implementation will include:
- Project description and goals
- Current progress state
- Coding standards and conventions
- Recent decisions and their reasoning
- Relevant past memories (if requested)

This will be implemented in Phase 6.`
       }]
     }
   }
   ```

   Create similar stubs for:
   - `update-progress.ts`
   - `remember-decision.ts`
   - `recall-similar.ts`
   - `get-code-standards.ts`
   - `list-projects.ts`

   Each should:
   - Accept typed arguments
   - Return mock response explaining what it will do
   - Note it's a stub for Phase 6
   - Log the invocation

4. **Update `src/server/mcp-server.ts`**

   Add request handlers in `setupHandlers()` method:

   ```typescript
   private setupHandlers(): void {
     // Handle tools/list request
     this.server.setRequestHandler(
       ListToolsRequestSchema,
       async () => {
         this.logger.debug('Handling tools/list request')
         return await handleListTools()
       }
     )
     
     // Handle tools/call request
     this.server.setRequestHandler(
       CallToolRequestSchema,
       async (request) => {
         this.logger.debug({ 
           tool: request.params.name,
           args: request.params.arguments 
         }, 'Handling tools/call request')
         
         return await handleCallTool(
           request.params.name,
           request.params.arguments || {},
           this.logger
         )
       }
     )
   }
   ```

5. **Add Request Logging**
   - Log every incoming request with parameters
   - Log every outgoing response (at debug level for full content)
   - Log timing for each request (performance tracking)
   - Generate unique request ID for correlation

6. **Add Error Handling**
   - Catch all errors in handlers
   - Convert to proper MCP error format
   - Log errors with stack trace
   - Return user-friendly error messages

---

## Task 1.4: Create MCP Protocol Utilities

### Objective
Build helper functions for MCP communication and response formatting.

### Requirements

1. **Create `src/server/utils/response-formatter.ts`**

   ```typescript
   import { ToolResponse } from '@/tools/types'
   
   export class ResponseFormatter {
     /**
      * Format text content for MCP response
      */
     static text(content: string): ToolResponse {
       return {
         content: [{
           type: 'text',
           text: content
         }]
       }
     }
     
     /**
      * Format error as MCP response
      */
     static error(message: string, code: ErrorCode = ErrorCode.InternalError) {
       throw new McpError(code, message)
     }
     
     /**
      * Format structured data as formatted text
      */
     static structured(data: Record<string, any>): ToolResponse {
       const formatted = Object.entries(data)
         .map(([key, value]) => `${key}: ${JSON.stringify(value, null, 2)}`)
         .join('\n\n')
       
       return this.text(formatted)
     }
   }
   ```

2. **Create `src/server/utils/validators.ts`**

   ```typescript
   import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'
   import { z } from 'zod'
   
   export class ToolValidator {
     /**
      * Validate tool arguments against schema
      */
     static validate<T>(
       args: unknown,
       schema: z.ZodSchema<T>
     ): T {
       try {
         return schema.parse(args)
       } catch (error) {
         if (error instanceof z.ZodError) {
           throw new McpError(
             ErrorCode.InvalidParams,
             `Invalid parameters: ${error.message}`
           )
         }
         throw error
       }
     }
     
     /**
      * Validate required string parameter
      */
     static requireString(value: unknown, name: string): string {
       if (typeof value !== 'string' || value.trim() === '') {
         throw new McpError(
           ErrorCode.InvalidParams,
           `${name} is required and must be a non-empty string`
         )
       }
       return value
     }
     
     /**
      * Validate optional string parameter
      */
     static optionalString(value: unknown, defaultValue: string = ''): string {
       if (value === undefined || value === null) {
         return defaultValue
       }
       if (typeof value !== 'string') {
         throw new McpError(
           ErrorCode.InvalidParams,
           'Parameter must be a string'
         )
       }
       return value
     }
   }
   ```

3. **Create `src/server/utils/error-handler.ts`**

   ```typescript
   import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js'
   
   export class ErrorHandler {
     /**
      * Convert any error to MCP error format
      */
     static toMcpError(error: unknown): McpError {
       if (error instanceof McpError) {
         return error
       }
       
       if (error instanceof Error) {
         return new McpError(
           ErrorCode.InternalError,
           error.message
         )
       }
       
       return new McpError(
         ErrorCode.InternalError,
         'An unknown error occurred'
       )
     }
     
     /**
      * Log error with context
      */
     static logError(
       logger: Logger,
       error: unknown,
       context: Record<string, any>
     ): void {
       logger.error({
         error: error instanceof Error ? {
           message: error.message,
           stack: error.stack,
           name: error.name
         } : error,
         ...context
       }, 'Error occurred')
     }
   }
   ```

4. **Create `src/server/utils/request-context.ts`**

   ```typescript
   import { randomUUID } from 'crypto'
   
   export class RequestContext {
     readonly id: string
     readonly startTime: number
     readonly toolName?: string
     
     constructor(toolName?: string) {
       this.id = randomUUID()
       this.startTime = Date.now()
       this.toolName = toolName
     }
     
     getDuration(): number {
       return Date.now() - this.startTime
     }
     
     toLogContext() {
       return {
         requestId: this.id,
         toolName: this.toolName,
         duration: this.getDuration()
       }
     }
   }
   ```

5. **Create Barrel Exports**

   Create `src/server/utils/index.ts`:
   ```typescript
   export * from './response-formatter'
   export * from './validators'
   export * from './error-handler'
   export * from './request-context'
   ```

---

## Testing Phase 1

### Manual Testing with Claude Code

1. **Build the project**
   ```bash
   bun run build
   ```

2. **Configure Claude Code to use your MCP server**

   Add to Claude Code's MCP settings (location varies by OS):
   ```json
   {
     "mcpServers": {
       "claude-brain": {
         "command": "/path/to/your/claude-brain/dist/index.js",
         "args": [],
         "env": {
           "VAULT_PATH": "/path/to/your/obsidian/vault"
         }
       }
     }
   }
   ```

   Or for the compiled binary:
   ```json
   {
     "mcpServers": {
       "claude-brain": {
         "command": "/path/to/claude-brain",
         "args": [],
         "env": {
           "VAULT_PATH": "/path/to/your/obsidian/vault"
         }
       }
     }
   }
   ```

3. **Restart Claude Code**

4. **Test in Claude Code**

   Try these prompts in Claude Code:
   ```
   Use the claude-brain MCP server to list available tools.
   ```

   ```
   Use get_project_context to get context for a project called "test-project"
   ```

   ```
   Use list_projects to see what projects are available
   ```

   You should see stub responses confirming the tools work!

### Automated Testing

Create `tests/server/mcp-server.test.ts`:

```typescript
import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { ClaudeBrainMCPServer } from '@/server/mcp-server'
import { loadConfig } from '@/config'
import { createLogger } from '@/utils/logger'

describe('MCP Server', () => {
  let server: ClaudeBrainMCPServer
  let config: Config
  let logger: Logger

  beforeAll(async () => {
    config = await loadConfig()
    logger = createLogger('debug', './logs/test.log')
    server = new ClaudeBrainMCPServer(config, logger)
  })

  afterAll(async () => {
    await server.stop()
  })

  test('should initialize without errors', () => {
    expect(server).toBeDefined()
  })

  test('should have correct server status', () => {
    const status = server.getStatus()
    expect(status.name).toBe('claude-brain')
    expect(status.running).toBe(false)
  })

  // Note: Full stdio testing is complex - focus on unit tests
  // Integration testing will be done manually with Claude Code
})
```

Create `tests/tools/registry.test.ts`:

```typescript
import { describe, test, expect } from 'bun:test'
import { ToolRegistry } from '@/tools/registry'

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

  test('should validate tool existence', () => {
    expect(ToolRegistry.validateToolExists('get_project_context')).toBe(true)
    expect(ToolRegistry.validateToolExists('nonexistent_tool')).toBe(false)
  })

  test('all tools should have required properties', () => {
    const tools = ToolRegistry.getAllTools()
    tools.forEach(tool => {
      expect(tool.name).toBeDefined()
      expect(tool.description).toBeDefined()
      expect(tool.inputSchema).toBeDefined()
    })
  })
})
```

Run tests:
```bash
bun test
```

---

## Acceptance Criteria for Phase 1

Before proceeding to Phase 2, verify:

### MCP Server
- [ ] Server initializes without errors
- [ ] Server connects via stdio transport
- [ ] Server logs startup message
- [ ] Server handles graceful shutdown
- [ ] Server status method works correctly
- [ ] Connection lifecycle events are logged

### Tool Definitions
- [ ] All 6 tools are defined with proper schemas
- [ ] Tool descriptions are clear and helpful
- [ ] Input schemas are properly typed
- [ ] Tool registry returns all tools correctly
- [ ] Tool validation works

### Request Handling
- [ ] `tools/list` request returns all tools
- [ ] `tools/call` request routes to correct handler
- [ ] Each tool handler returns stub response
- [ ] Invalid tool names throw proper errors
- [ ] Request logging works correctly
- [ ] Request IDs are generated and tracked

### Error Handling
- [ ] Invalid parameters throw `InvalidParams` error
- [ ] Unknown tools throw `MethodNotFound` error
- [ ] Errors include helpful messages
- [ ] Errors are logged with stack traces
- [ ] Server doesn't crash on errors

### Utilities
- [ ] Response formatter creates valid responses
- [ ] Validators catch invalid inputs
- [ ] Error handler converts errors properly
- [ ] Request context tracks timing

### Integration
- [ ] Claude Code can connect to server
- [ ] Claude Code can list tools
- [ ] Claude Code can call each tool
- [ ] Stub responses are returned correctly
- [ ] All interactions are logged

### Code Quality
- [ ] All TypeScript types are defined
- [ ] No TypeScript errors
- [ ] JSDoc comments on public APIs
- [ ] Tests pass
- [ ] Code follows consistent style

---

## Common Issues and Solutions

### Issue: Server won't start
**Solution**: Check logs for errors. Verify `VAULT_PATH` is set in `.env`. Ensure no port conflicts.

### Issue: Claude Code can't connect
**Solution**: Verify the path to your server in MCP config. Check file permissions. Try running server manually to see errors.

### Issue: Tools not appearing
**Solution**: Ensure `handleListTools` is properly connected. Check that tool registry returns tools. Verify server capabilities include `tools`.

### Issue: Tool calls fail
**Solution**: Check request parameters match schema. Verify handler routing in `handleCallTool`. Check error logs for details.

---

## File Structure After Phase 1

```
claude-brain/
├── src/
│   ├── index.ts (updated)
│   ├── server/
│   │   ├── mcp-server.ts
│   │   ├── types.ts
│   │   ├── handlers/
│   │   │   ├── list-tools.ts
│   │   │   ├── call-tool.ts
│   │   │   └── tools/
│   │   │       ├── get-project-context.ts
│   │   │       ├── update-progress.ts
│   │   │       ├── remember-decision.ts
│   │   │       ├── recall-similar.ts
│   │   │       ├── get-code-standards.ts
│   │   │       └── list-projects.ts
│   │   ├── utils/
│   │   │   ├── response-formatter.ts
│   │   │   ├── validators.ts
│   │   │   ├── error-handler.ts
│   │   │   ├── request-context.ts
│   │   │   └── index.ts
│   │   └── index.ts
│   ├── tools/
│   │   ├── schemas.ts
│   │   ├── types.ts
│   │   ├── registry.ts
│   │   └── index.ts
│   ├── config/
│   ├── utils/
│   └── types/
├── tests/
│   ├── server/
│   │   └── mcp-server.test.ts
│   └── tools/
│       └── registry.test.ts
└── ...
```

---

## Next Steps After Phase 1

Once Phase 1 is complete and verified:
1. Commit your work: `git commit -m "Phase 1: MCP Server Foundation complete"`
2. Tag release: `git tag v0.1.0-phase1`
3. Test thoroughly with Claude Code to ensure all tools are callable
4. Document any issues encountered
5. Proceed to **Phase 2: Obsidian Vault Integration**

---

## Success Metrics

You'll know Phase 1 is successful when:
- ✅ Claude Code shows your server in available MCP servers
- ✅ All 6 tools appear when listing tools
- ✅ Each tool can be called and returns a stub response
- ✅ All requests are logged properly
- ✅ Errors are handled gracefully
- ✅ Server can be stopped and restarted without issues

---

## Summary

Phase 1 creates:
- ✅ Functional MCP server with stdio transport
- ✅ Complete tool interface definitions
- ✅ Request routing and handler stubs
- ✅ Protocol utilities for responses and errors
- ✅ Integration with Claude Code

**Time Estimate**: 6-8 hours

**Completion Signal**: When you can successfully call all 6 tools from Claude Code and get stub responses.

Ready to build the MCP bridge! Start with Task 1.1 and work sequentially. 🚀
