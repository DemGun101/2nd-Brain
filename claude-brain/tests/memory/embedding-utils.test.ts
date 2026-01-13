/**
 * Embedding Utilities Tests
 */

import { describe, test, expect } from 'bun:test'
import {
  embeddingToBuffer,
  bufferToEmbedding,
  normalizeEmbedding,
  euclideanDistance,
  cosineSimilarity,
  dotProduct,
  magnitude,
  averageEmbeddings,
  topKSimilar
} from '@/memory/embedding-utils'

describe('embedding-utils', () => {
  describe('embeddingToBuffer / bufferToEmbedding', () => {
    test('should convert embedding to buffer and back', () => {
      const embedding = [0.1, 0.2, 0.3, -0.4, 0.5]
      const buffer = embeddingToBuffer(embedding)
      const restored = bufferToEmbedding(buffer)

      expect(restored.length).toBe(embedding.length)
      for (let i = 0; i < embedding.length; i++) {
        expect(restored[i]!).toBeCloseTo(embedding[i]!, 5)
      }
    })

    test('should handle empty embedding', () => {
      const embedding: number[] = []
      const buffer = embeddingToBuffer(embedding)
      const restored = bufferToEmbedding(buffer)

      expect(restored).toEqual([])
    })

    test('should handle large embedding', () => {
      const embedding = Array.from({ length: 384 }, () => Math.random() - 0.5)
      const buffer = embeddingToBuffer(embedding)
      const restored = bufferToEmbedding(buffer)

      expect(restored.length).toBe(384)
      for (let i = 0; i < embedding.length; i++) {
        expect(restored[i]!).toBeCloseTo(embedding[i]!, 5)
      }
    })
  })

  describe('normalizeEmbedding', () => {
    test('should normalize embedding to unit length', () => {
      const embedding = [3, 4]
      const normalized = normalizeEmbedding(embedding)

      expect(normalized[0]).toBeCloseTo(0.6, 5)
      expect(normalized[1]).toBeCloseTo(0.8, 5)

      // Check magnitude is 1
      const mag = Math.sqrt(normalized[0]! ** 2 + normalized[1]! ** 2)
      expect(mag).toBeCloseTo(1.0, 5)
    })

    test('should handle zero vector', () => {
      const embedding = [0, 0, 0]
      const normalized = normalizeEmbedding(embedding)

      expect(normalized).toEqual([0, 0, 0])
    })
  })

  describe('euclideanDistance', () => {
    test('should calculate distance correctly', () => {
      const a = [0, 0]
      const b = [3, 4]
      const distance = euclideanDistance(a, b)

      expect(distance).toBeCloseTo(5.0, 5)
    })

    test('should return 0 for identical vectors', () => {
      const a = [1, 2, 3]
      const distance = euclideanDistance(a, a)

      expect(distance).toBeCloseTo(0.0, 5)
    })

    test('should throw on dimension mismatch', () => {
      const a = [1, 2]
      const b = [1, 2, 3]

      expect(() => euclideanDistance(a, b)).toThrow('Embeddings must have same dimensions')
    })
  })

  describe('cosineSimilarity', () => {
    test('should return 1 for identical vectors', () => {
      const a = [1, 2, 3]
      const similarity = cosineSimilarity(a, a)

      expect(similarity).toBeCloseTo(1.0, 5)
    })

    test('should return 0 for orthogonal vectors', () => {
      const a = [1, 0, 0]
      const b = [0, 1, 0]
      const similarity = cosineSimilarity(a, b)

      expect(similarity).toBeCloseTo(0.0, 5)
    })

    test('should return -1 for opposite vectors', () => {
      const a = [1, 0, 0]
      const b = [-1, 0, 0]
      const similarity = cosineSimilarity(a, b)

      expect(similarity).toBeCloseTo(-1.0, 5)
    })

    test('should work with normalized vectors', () => {
      const a = normalizeEmbedding([1, 2, 3])
      const b = normalizeEmbedding([1, 2, 3])
      const similarity = cosineSimilarity(a, b)

      expect(similarity).toBeCloseTo(1.0, 5)
    })

    test('should throw on dimension mismatch', () => {
      const a = [1, 2]
      const b = [1, 2, 3]

      expect(() => cosineSimilarity(a, b)).toThrow('Embeddings must have same dimensions')
    })

    test('should handle zero vectors', () => {
      const a = [0, 0, 0]
      const b = [1, 2, 3]
      const similarity = cosineSimilarity(a, b)

      expect(similarity).toBe(0)
    })
  })

  describe('dotProduct', () => {
    test('should calculate dot product correctly', () => {
      const a = [1, 2, 3]
      const b = [4, 5, 6]
      const result = dotProduct(a, b)

      expect(result).toBe(32) // 1*4 + 2*5 + 3*6
    })

    test('should throw on dimension mismatch', () => {
      const a = [1, 2]
      const b = [1, 2, 3]

      expect(() => dotProduct(a, b)).toThrow('Vectors must have same dimensions')
    })
  })

  describe('magnitude', () => {
    test('should calculate magnitude correctly', () => {
      const v = [3, 4]
      const mag = magnitude(v)

      expect(mag).toBeCloseTo(5.0, 5)
    })

    test('should return 0 for zero vector', () => {
      const v = [0, 0, 0]
      const mag = magnitude(v)

      expect(mag).toBe(0)
    })
  })

  describe('averageEmbeddings', () => {
    test('should average embeddings correctly', () => {
      const embeddings = [
        [1, 2, 3],
        [3, 4, 5],
        [5, 6, 7]
      ]
      const avg = averageEmbeddings(embeddings)

      expect(avg[0]).toBeCloseTo(3, 5)
      expect(avg[1]).toBeCloseTo(4, 5)
      expect(avg[2]).toBeCloseTo(5, 5)
    })

    test('should throw on empty array', () => {
      expect(() => averageEmbeddings([])).toThrow('Cannot average empty array of embeddings')
    })

    test('should throw on dimension mismatch', () => {
      const embeddings = [[1, 2], [1, 2, 3]]

      expect(() => averageEmbeddings(embeddings)).toThrow('All embeddings must have same dimensions')
    })
  })

  describe('topKSimilar', () => {
    test('should find top k similar embeddings', () => {
      const query = [1, 0, 0]
      const candidates = [
        [0, 1, 0],      // orthogonal
        [1, 0, 0],      // identical
        [0.9, 0.1, 0],  // very similar
        [-1, 0, 0]      // opposite
      ]

      const results = topKSimilar(query, candidates, 2)

      expect(results.length).toBe(2)
      expect(results[0]!.index).toBe(1) // identical
      expect(results[0]!.similarity).toBeCloseTo(1.0, 5)
      expect(results[1]!.index).toBe(2) // very similar
    })

    test('should handle k larger than candidates', () => {
      const query = [1, 0]
      const candidates = [[0, 1], [1, 0]]

      const results = topKSimilar(query, candidates, 10)

      expect(results.length).toBe(2)
    })
  })
})
