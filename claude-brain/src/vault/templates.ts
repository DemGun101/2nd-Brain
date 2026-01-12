/**
 * Vault File Templates
 * Template definitions for project files with YAML frontmatter
 */

export const TEMPLATES = {
  PROJECT_CONTEXT: `---
type: project-context
project: {{PROJECT_NAME}}
status: planning
created: {{DATE}}
updated: {{DATE}}
tech_stack: []
tags: []
---

# {{PROJECT_TITLE}}

## Overview
<!-- Project description and goals -->

## Tech Stack
<!-- Technologies and frameworks used -->

## Architecture
<!-- High-level architecture overview -->

## Key Decisions
<!-- Link to major architectural decisions -->
`,

  DECISIONS_LOG: `---
type: decision-log
project: {{PROJECT_NAME}}
decision_count: 0
last_updated: {{DATE}}
---

# Decision Log: {{PROJECT_TITLE}}

<!-- Decision entries will be appended below -->
`,

  PROGRESS_TRACKER: `---
type: progress-tracker
project: {{PROJECT_NAME}}
status: in-progress
current_phase: setup
completion_percentage: 0
last_updated: {{DATE}}
---

# Progress: {{PROJECT_TITLE}}

## Current Status
**Phase:** Setup
**Status:** In Progress
**Last Updated:** {{DATE}}

## Completed Tasks
<!-- Tasks will be appended here -->

## Next Steps
<!-- Next steps will be updated here -->

## Blockers
<!-- Any blockers will be noted here -->
`,

  CODING_STANDARDS: `---
type: coding-standards
project: {{PROJECT_NAME}}
languages: []
frameworks: []
last_updated: {{DATE}}
---

# Coding Standards: {{PROJECT_TITLE}}

## General Principles
<!-- General coding principles -->

## Language-Specific Standards
<!-- Standards by language -->

## Framework-Specific Patterns
<!-- Framework-specific patterns and conventions -->

## Common Anti-Patterns to Avoid
<!-- Things to avoid -->
`,

  DECISION_ENTRY: `
## Decision {{DECISION_NUMBER}}: {{DECISION_TITLE}}

**Date:** {{DATE}}
**Status:** {{STATUS}}
**Context:** {{CONTEXT}}

### Decision
{{DECISION}}

### Consequences
{{CONSEQUENCES}}

---
`,

  PROGRESS_ENTRY: `
### {{DATE}} - {{TITLE}}

{{DESCRIPTION}}

**Status:** {{STATUS}}

---
`
}

/**
 * Render a template with variable substitution
 */
export function renderTemplate(
  template: string,
  variables: Record<string, string>
): string {
  let result = template
  for (const [key, value] of Object.entries(variables)) {
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), value)
  }
  return result
}

/**
 * Get today's date in YYYY-MM-DD format
 */
export function getTodayDate(): string {
  const isoDate = new Date().toISOString()
  const datePart = isoDate.split('T')[0]
  return datePart ?? isoDate.substring(0, 10)
}

/**
 * Convert project name to title case
 */
export function projectNameToTitle(projectName: string): string {
  return projectName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Create standard template variables for a project
 */
export function createProjectVariables(projectName: string): Record<string, string> {
  return {
    PROJECT_NAME: projectName,
    PROJECT_TITLE: projectNameToTitle(projectName),
    DATE: getTodayDate()
  }
}
