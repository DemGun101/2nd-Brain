/**
 * MCP Server Types
 * Type definitions specific to the MCP server implementation
 */

/** Server connection states */
export type ConnectionState = 'disconnected' | 'connecting' | 'connected'

/** Server status information */
export interface ServerStatus {
  /** Whether the server is currently running */
  running: boolean
  /** Server name from config */
  name: string
  /** Server version from config */
  version: string
  /** Current connection state */
  connectionState: ConnectionState
  /** Timestamp when server started */
  startedAt?: Date
  /** Number of requests processed */
  requestCount: number
}

/** Server events for lifecycle monitoring */
export interface ServerEvents {
  onConnectionStateChange?: (state: ConnectionState) => void
  onError?: (error: Error) => void
  onRequest?: (toolName: string, requestId: string) => void
  onResponse?: (toolName: string, requestId: string, durationMs: number) => void
}

/** Options for server initialization */
export interface ServerOptions {
  /** Event handlers for server lifecycle */
  events?: ServerEvents
}
