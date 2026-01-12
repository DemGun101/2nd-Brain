# Claude Brain Vault Structure

## Overview

This document defines the standardized directory structure for Claude Brain's Obsidian vault integration. The structure is designed to be both human-readable and machine-parseable.

## Directory Layout

```
YourVault/
├── Projects/              # All project contexts
│   ├── project-name/
│   │   ├── context.md     # Project overview, goals, tech stack
│   │   ├── decisions.md   # Architectural and technical decisions
│   │   ├── progress.md    # Current state, completed tasks, next steps
│   │   └── standards.md   # Project-specific coding standards
│   └── another-project/
│       └── ...
├── Global/                # Cross-project resources
│   ├── standards.md       # Global coding standards
│   └── patterns.md        # Reusable patterns and practices
├── Templates/             # File templates
│   ├── project-context.md
│   ├── decision-log.md
│   └── progress-tracker.md
└── Memory/                # Semantic memory storage (managed by system)
    └── decisions/         # Individual decision files for embeddings
```

## File Naming Conventions

- Use kebab-case for all files and directories
- No spaces in names (use hyphens)
- All markdown files use `.md` extension
- Date format: YYYY-MM-DD for dated files

## Frontmatter Schema

All files should include YAML frontmatter with metadata:

### context.md

```yaml
---
type: project-context
project: project-name
status: active | planning | archived
created: YYYY-MM-DD
updated: YYYY-MM-DD
tech_stack:
  - TypeScript
  - React
  - Node.js
tags:
  - web
  - frontend
---
```

### decisions.md

```yaml
---
type: decision-log
project: project-name
decision_count: 0
last_updated: YYYY-MM-DD
---
```

### progress.md

```yaml
---
type: progress-tracker
project: project-name
status: in-progress | blocked | completed
current_phase: phase-name
completion_percentage: 0
last_updated: YYYY-MM-DD
---
```

### standards.md

```yaml
---
type: coding-standards
project: project-name
languages:
  - TypeScript
  - Python
frameworks:
  - React
last_updated: YYYY-MM-DD
---
```

## Content Structure Guidelines

### context.md

This file contains the project's core context information:

1. **Overview** - High-level description of what the project is and its goals
2. **Tech Stack** - Technologies, frameworks, and tools used
3. **Architecture** - System design and component relationships
4. **Key Decisions** - Links to important architectural decisions

### decisions.md

A log of all significant technical and architectural decisions:

1. Each decision has a unique number
2. Includes context, decision, and consequences
3. Decisions are appended chronologically
4. Status can be: proposed, accepted, deprecated, superseded

### progress.md

Tracks the current state and history of the project:

1. **Current Status** - Phase, status, and last update
2. **Completed Tasks** - Chronological list of completed work
3. **Next Steps** - Planned upcoming work
4. **Blockers** - Any issues blocking progress

### standards.md

Defines coding standards specific to the project:

1. **General Principles** - Overarching guidelines
2. **Language-Specific** - Standards per programming language
3. **Framework Patterns** - Conventions for frameworks used
4. **Anti-Patterns** - Common mistakes to avoid

## Integration with Claude Brain

The vault structure enables:

- **Project Context Retrieval**: Quick access to project-specific information
- **Decision Memory**: Store and recall architectural decisions
- **Progress Tracking**: Update and query project progress
- **Standards Enforcement**: Apply consistent coding standards
- **Semantic Search**: Query across all project knowledge

## Best Practices

1. Keep frontmatter up-to-date, especially the `updated` field
2. Use consistent tagging across projects
3. Link between related files using Obsidian's `[[wiki-links]]`
4. Add context to decisions - future you will thank you
5. Update progress regularly to maintain accurate project state
