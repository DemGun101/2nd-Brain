/**
 * Manual Memory System Test Script
 *
 * Run with: bun run tests/manual/test-memory.ts
 */

import { MemoryManager } from '@/memory'
import { createLogger } from '@/utils/logger'

async function testMemorySystem() {
  console.log('=== Memory System Manual Test ===\n')

  const logger = createLogger('debug', './logs/test.log')
  const memory = new MemoryManager('./data/test-memory.db', logger)

  try {
    // Initialize
    console.log('1. Initializing memory system...')
    await memory.initialize()
    console.log('   Memory system initialized\n')

    // Store some decisions
    console.log('2. Storing test decisions...')

    const decision1 = await memory.store.storeDecision({
      project: 'test-project',
      context: 'Need to choose between REST and GraphQL for our API',
      decision: 'Chose REST API',
      reasoning: 'Simpler to implement, better caching, team is more familiar with REST',
      alternatives: 'GraphQL was considered but added complexity for our use case',
      tags: ['api', 'architecture', 'backend']
    })
    console.log(`   Decision 1 stored: ${decision1}`)

    const decision2 = await memory.store.storeDecision({
      project: 'test-project',
      context: 'Choosing a database for user data storage',
      decision: 'Chose PostgreSQL',
      reasoning: 'ACID compliance, JSON support, mature ecosystem',
      alternatives: 'MongoDB was considered for flexibility, MySQL for familiarity',
      tags: ['database', 'architecture', 'backend']
    })
    console.log(`   Decision 2 stored: ${decision2}`)

    const decision3 = await memory.store.storeDecision({
      project: 'test-project',
      context: 'Frontend state management approach',
      decision: 'Chose Zustand',
      reasoning: 'Lightweight, minimal boilerplate, TypeScript friendly',
      alternatives: 'Redux considered too heavy, Context API too limited',
      tags: ['frontend', 'architecture', 'state-management']
    })
    console.log(`   Decision 3 stored: ${decision3}\n`)

    // Store a general memory
    console.log('3. Storing general memory...')
    const memoryId = await memory.store.storeMemory({
      project: 'test-project',
      content:
        'The project uses a monorepo structure with Bun as the runtime. We prefer TypeScript for all code.',
      metadata: { type: 'project-info' }
    })
    console.log(`   Memory stored: ${memoryId}\n`)

    // Search for similar decisions
    console.log('4. Searching for similar decisions...')

    console.log('\n   Query: "API design choices"')
    const apiResults = await memory.search.search('API design choices', {
      project: 'test-project',
      limit: 3
    })
    console.log(`   Found ${apiResults.length} results:`)
    for (const result of apiResults) {
      console.log(
        `   - ${result.decision?.decision || result.memory.content.slice(0, 50)} (${(result.similarity * 100).toFixed(1)}%)`
      )
    }

    console.log('\n   Query: "database selection"')
    const dbResults = await memory.search.search('database selection', {
      project: 'test-project',
      limit: 3
    })
    console.log(`   Found ${dbResults.length} results:`)
    for (const result of dbResults) {
      console.log(
        `   - ${result.decision?.decision || result.memory.content.slice(0, 50)} (${(result.similarity * 100).toFixed(1)}%)`
      )
    }

    // Find similar decisions
    console.log('\n5. Finding similar decisions to a context...')
    const similarDecisions = await memory.search.findSimilarDecisions(
      'We need to pick a state management solution for our React app',
      'test-project',
      3
    )
    console.log(`   Found ${similarDecisions.length} similar decisions:`)
    for (const result of similarDecisions) {
      console.log(`   - ${result.decision?.decision} (${(result.similarity * 100).toFixed(1)}%)`)
      console.log(`     Reasoning: ${result.decision?.reasoning.slice(0, 80)}...`)
    }

    // Build formatted context
    console.log('\n6. Building formatted context...')
    const context = memory.contextBuilder.buildContext(apiResults, {
      format: 'detailed',
      includeMetadata: true,
      maxTokens: 1000
    })
    console.log('   Formatted context (first 500 chars):')
    console.log('   ' + context.slice(0, 500).replace(/\n/g, '\n   ') + '...\n')

    // Find by tags
    console.log('7. Finding decisions by tags...')
    const tagResults = await memory.search.findByTags(['architecture'], 'test-project', 5)
    console.log(`   Found ${tagResults.length} decisions with 'architecture' tag:`)
    for (const result of tagResults) {
      console.log(`   - ${result.decision?.decision}`)
    }

    // Get recommendations
    console.log('\n8. Getting recommendations...')
    const recommendations = await memory.getRecommendations(
      'Building a new microservice with REST endpoints',
      'test-project',
      3
    )
    console.log('   Recommendations:')
    console.log('   ' + recommendations.replace(/\n/g, '\n   ').slice(0, 400) + '...')

    // Use convenience methods
    console.log('\n9. Testing convenience methods...')

    const recallResult = await memory.recallSimilar('backend architecture decisions', {
      project: 'test-project',
      limit: 3
    })
    console.log('   Recall similar (first 300 chars):')
    console.log('   ' + recallResult.slice(0, 300).replace(/\n/g, '\n   ') + '...')

    // Get stats
    console.log('\n10. System statistics...')
    const stats = memory.getStats()
    console.log(`    Memories: ${stats.database.memories}`)
    console.log(`    Decisions: ${stats.database.decisions}`)
    console.log(`    Database size: ${stats.database.sizeMB} MB`)
    console.log(`    Embedding cache size: ${stats.embeddings.size}`)

    // Health check
    console.log('\n11. Health check...')
    const isHealthy = await memory.healthCheck()
    console.log(`    System healthy: ${isHealthy}`)

    // Close
    memory.close()
    console.log('\n=== Test Complete ===')
    console.log('Memory system closed successfully.')
  } catch (error) {
    console.error('\nError:', error)
    memory.close()
    process.exit(1)
  }
}

// Run the test
testMemorySystem()
