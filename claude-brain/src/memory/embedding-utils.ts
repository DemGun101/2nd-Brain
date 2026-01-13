/**
 * Embedding Utility Functions
 * Phase 3: Memory and Embedding System
 *
 * Helper functions for embedding conversion and manipulation
 */

/**
 * Convert embedding array to Buffer for SQLite storage
 * Stores as float32 array (4 bytes per number)
 */
export function embeddingToBuffer(embedding: number[]): Buffer {
  const buffer = Buffer.allocUnsafe(embedding.length * 4) // 4 bytes per float32
  for (let i = 0; i < embedding.length; i++) {
    buffer.writeFloatLE(embedding[i]!, i * 4)
  }
  return buffer
}

/**
 * Convert Buffer or Uint8Array from SQLite to embedding array
 * Reads float32 values from buffer
 * Note: Bun's SQLite returns BLOBs as Uint8Array, not Buffer
 */
export function bufferToEmbedding(buffer: Buffer | Uint8Array): number[] {
  // Convert Uint8Array to Buffer if needed (Bun SQLite returns Uint8Array for BLOBs)
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)

  const embedding: number[] = []
  for (let i = 0; i < buf.length; i += 4) {
    embedding.push(buf.readFloatLE(i))
  }
  return embedding
}

/**
 * Normalize embedding vector to unit length
 * Required for accurate cosine similarity calculation
 */
export function normalizeEmbedding(embedding: number[]): number[] {
  const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
  if (norm === 0) {
    return embedding
  }
  return embedding.map((val) => val / norm)
}

/**
 * Calculate euclidean distance between two embeddings
 * Lower distance = more similar
 */
export function euclideanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Embeddings must have same dimensions')
  }

  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const diff = a[i]! - b[i]!
    sum += diff * diff
  }

  return Math.sqrt(sum)
}

/**
 * Calculate dot product of two vectors
 */
export function dotProduct(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have same dimensions')
  }

  let sum = 0
  for (let i = 0; i < a.length; i++) {
    sum += a[i]! * b[i]!
  }
  return sum
}

/**
 * Calculate magnitude (L2 norm) of a vector
 */
export function magnitude(v: number[]): number {
  return Math.sqrt(v.reduce((sum, val) => sum + val * val, 0))
}

/**
 * Calculate cosine similarity between two embeddings
 * Returns value between -1 and 1 (1 = identical, 0 = orthogonal, -1 = opposite)
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Embeddings must have same dimensions')
  }

  let dotProd = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dotProd += a[i]! * b[i]!
    normA += a[i]! * a[i]!
    normB += b[i]! * b[i]!
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB)
  if (denominator === 0) {
    return 0
  }

  return dotProd / denominator
}

/**
 * Average multiple embeddings into a single embedding
 * Useful for combining related content
 */
export function averageEmbeddings(embeddings: number[][]): number[] {
  if (embeddings.length === 0) {
    throw new Error('Cannot average empty array of embeddings')
  }

  const firstEmbedding = embeddings[0]!
  const dimensions = firstEmbedding.length
  const result = new Array(dimensions).fill(0) as number[]

  for (const embedding of embeddings) {
    if (embedding.length !== dimensions) {
      throw new Error('All embeddings must have same dimensions')
    }
    for (let i = 0; i < dimensions; i++) {
      result[i]! += embedding[i]!
    }
  }

  const count = embeddings.length
  return result.map((val) => val / count)
}

/**
 * Find the top-k most similar embeddings to a query
 * Returns indices sorted by similarity (descending)
 */
export function topKSimilar(
  query: number[],
  candidates: number[][],
  k: number
): Array<{ index: number; similarity: number }> {
  const similarities = candidates.map((candidate, index) => ({
    index,
    similarity: cosineSimilarity(query, candidate)
  }))

  return similarities.sort((a, b) => b.similarity - a.similarity).slice(0, k)
}
