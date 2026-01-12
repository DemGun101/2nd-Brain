# Claude Brain

A locally-running development assistant that bridges Obsidian knowledge vaults with Claude Code through the Model Context Protocol (MCP).

## Features

- Eliminates repetitive context explanations to Claude Code
- Maintains project memory across sessions using Obsidian vault
- Semantic memory system learns from past decisions
- Runs completely locally with zero cloud dependencies
- Compiles to single portable executable

## Prerequisites

- [Bun](https://bun.sh) >= 1.0.0
- An Obsidian vault (or any markdown folder)

## Installation

```bash
# Clone the repository
git clone <repo-url>
cd claude-brain

# Install dependencies
bun install

# Run setup to create directories and validate config
bun run setup
```

## Configuration

Copy `.env.example` to `.env` and update with your settings:

```bash
cp .env.example .env
```

Required configuration:
- `VAULT_PATH`: Absolute path to your Obsidian vault

## Development

```bash
# Start development server with hot reload
bun run dev

# Run tests
bun run test

# Run tests in watch mode
bun run test:watch
```

## Building

```bash
# Build for production (bundled JS)
bun run build

# Build standalone executable for current platform
bun run build:binary

# Build for all platforms (Windows, macOS, Linux)
bun run build:all
```

## Project Structure

```
claude-brain/
├── src/
│   ├── index.ts          # Main entry point
│   ├── server/           # MCP server code
│   ├── vault/            # Obsidian integration
│   ├── memory/           # Vector DB & embeddings
│   ├── orchestrator/     # Event coordination
│   ├── context/          # Context assembly
│   ├── tools/            # MCP tool implementations
│   ├── config/           # Configuration management
│   ├── utils/            # Shared utilities
│   ├── types/            # TypeScript definitions
│   └── scripts/          # CLI scripts
├── data/                 # Local data storage
├── logs/                 # Log files
├── tests/                # Test files
└── dist/                 # Build output
```

## License

MIT
