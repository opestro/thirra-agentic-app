import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import {
  IRAGPlugin,
  DocumentChunk,
  SearchResult,
  DocumentInput,
  SearchOptions,
  RAGStats,
} from '../interfaces/rag-plugin.interface';
import {
  PluginMetadata,
  PluginStatus,
} from '../../../core/plugin-registry/interfaces/plugin-metadata.interface';
import { PluginType } from '../../plugin-types.enum';

/**
 * In-Memory RAG Plugin
 *
 * Provides simple in-memory document storage and similarity search.
 * Uses cosine similarity for semantic search.
 *
 * Features:
 * - Document chunking with configurable chunk size
 * - In-memory storage of chunks and embeddings
 * - Cosine similarity search
 * - Document management (ingest, delete, list)
 *
 * Note: This plugin stores embeddings in-memory. For production,
 * use a vector database plugin (Pinecone, Weaviate, Chroma).
 *
 * Usage:
 * ```typescript
 * await rag.ingest({
 *   id: 'doc1',
 *   content: 'This is a document about AI...',
 *   title: 'AI Guide',
 * });
 *
 * const results = await rag.search(queryEmbedding, { topK: 5 });
 * ```
 */
@Injectable()
export class InMemoryRAGPlugin implements IRAGPlugin {
  private readonly logger = new Logger(InMemoryRAGPlugin.name);

  readonly id = 'in-memory-rag@1.0.0';

  readonly metadata: PluginMetadata = {
    name: 'In-Memory RAG',
    version: '1.0.0',
    type: PluginType.RAG,
    description:
      'Simple in-memory RAG plugin with document chunking and similarity search',
    author: 'Platform Team',
    tags: ['rag', 'in-memory', 'semantic-search'],
    configSchema: z.object({
      chunkSize: z
        .number()
        .min(100)
        .max(5000)
        .default(500)
        .describe('Maximum chunk size in characters'),
      chunkOverlap: z
        .number()
        .min(0)
        .max(1000)
        .default(50)
        .describe('Overlap between chunks in characters'),
    }),
    dependencies: [],
    status: PluginStatus.ACTIVE,
  };

  // Configuration
  private chunkSize = 500;
  private chunkOverlap = 50;

  // Storage
  private chunks = new Map<string, DocumentChunk>();
  private embeddings = new Map<string, number[]>();
  private documents = new Map<string, DocumentInput>();

  // Statistics
  private stats: RAGStats = {
    totalDocuments: 0,
    totalChunks: 0,
    averageChunkSize: 0,
    lastIngestedAt: undefined,
  };

  // eslint-disable-next-line @typescript-eslint/require-await
  async initialize(config?: Record<string, unknown>): Promise<void> {
    if (config) {
      const parsed = this.metadata.configSchema.parse(config) as {
        chunkSize?: number;
        chunkOverlap?: number;
      };
      this.chunkSize = parsed.chunkSize || 500;
      this.chunkOverlap = parsed.chunkOverlap || 50;
      this.logger.log(
        `In-Memory RAG initialized with chunkSize=${this.chunkSize}, chunkOverlap=${this.chunkOverlap}`,
      );
    }
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async start(): Promise<void> {
    this.logger.log('In-Memory RAG started');
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async stop(): Promise<void> {
    this.logger.log('In-Memory RAG stopped');
  }

  isActive(): boolean {
    return this.metadata.status === PluginStatus.ACTIVE;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async validate(): Promise<boolean> {
    return true;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async ingest(document: DocumentInput): Promise<void> {
    this.logger.debug(`Ingesting document: ${document.id}`);

    // Store document
    this.documents.set(document.id, document);

    // Chunk the document
    const chunks = this.chunkDocument(document);

    // Store chunks
    for (const chunk of chunks) {
      this.chunks.set(chunk.id, chunk);
    }

    // Update statistics
    this.stats.totalDocuments += 1;
    this.stats.totalChunks += chunks.length;
    this.stats.averageChunkSize =
      this.stats.totalChunks > 0
        ? Math.round(
            chunks.reduce((sum, c) => sum + c.content.length, 0) /
              chunks.length,
          )
        : 0;
    this.stats.lastIngestedAt = new Date();

    this.logger.log(
      `Document ${document.id} ingested: ${chunks.length} chunks created`,
    );
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async search(
    queryEmbedding: number[],
    options?: SearchOptions,
  ): Promise<SearchResult[]> {
    const topK = options?.topK || 5;
    const scoreThreshold = options?.scoreThreshold || 0.0;

    this.logger.debug(
      `Searching with topK=${topK}, scoreThreshold=${scoreThreshold}`,
    );

    // Calculate similarity scores for all chunks with embeddings
    const results: SearchResult[] = [];

    for (const [chunkId, chunk] of this.chunks.entries()) {
      const embedding = this.embeddings.get(chunkId);

      if (!embedding) {
        continue; // Skip chunks without embeddings
      }

      const score = this.cosineSimilarity(queryEmbedding, embedding);

      if (score >= scoreThreshold) {
        results.push({
          chunk,
          score,
          metadata: {
            index: results.length,
          },
        });
      }
    }

    // Sort by score (descending) and take top K
    results.sort((a, b) => b.score - a.score);
    const topResults = results.slice(0, topK);

    // Add total count to metadata
    topResults.forEach((r) => {
      if (r.metadata) {
        r.metadata.total = results.length;
      }
    });

    this.logger.debug(`Search returned ${topResults.length} results`);

    return topResults;
  }

  getChunk(chunkId: string): DocumentChunk | undefined {
    return this.chunks.get(chunkId);
  }

  listChunks(): DocumentChunk[] {
    return Array.from(this.chunks.values());
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async deleteDocument(documentId: string): Promise<void> {
    this.logger.debug(`Deleting document: ${documentId}`);

    // Find and remove all chunks for this document
    const chunksToDelete: string[] = [];
    for (const [chunkId, chunk] of this.chunks.entries()) {
      if (chunk.metadata?.documentId === documentId) {
        chunksToDelete.push(chunkId);
      }
    }

    // Remove chunks and embeddings
    for (const chunkId of chunksToDelete) {
      this.chunks.delete(chunkId);
      this.embeddings.delete(chunkId);
    }

    // Remove document
    const document = this.documents.get(documentId);
    if (document) {
      this.documents.delete(documentId);
      this.stats.totalDocuments -= 1;
    }

    this.logger.log(
      `Document ${documentId} deleted: ${chunksToDelete.length} chunks removed`,
    );
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async getStats(): Promise<RAGStats> {
    return { ...this.stats };
  }

  getDescription(): string {
    return this.metadata.description;
  }

  /**
   * Chunk a document into smaller pieces.
   *
   * @param document - The document to chunk
   * @returns Array of document chunks
   */
  private chunkDocument(document: DocumentInput): DocumentChunk[] {
    const chunks: DocumentChunk[] = [];
    const content = document.content;

    let startIndex = 0;
    let chunkIndex = 0;

    while (startIndex < content.length) {
      // Calculate end index with overlap
      let endIndex = startIndex + this.chunkSize;
      if (endIndex > content.length) {
        endIndex = content.length;
      }

      // Extract chunk content
      const chunkContent = content.substring(startIndex, endIndex);

      // Create chunk
      const chunk: DocumentChunk = {
        id: `${document.id}_chunk_${chunkIndex}`,
        content: chunkContent,
        metadata: {
          documentId: document.id,
          documentTitle: document.title,
        },
      };

      chunks.push(chunk);

      // Move to next chunk with overlap
      startIndex = endIndex - this.chunkOverlap;
      chunkIndex += 1;
    }

    return chunks;
  }

  /**
   * Calculate cosine similarity between two vectors.
   *
   * @param vecA - First vector
   * @param vecB - Second vector
   * @returns Similarity score between 0.0 and 1.0
   */
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      magnitudeA += vecA[i] * vecA[i];
      magnitudeB += vecB[i] * vecB[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0;
    }

    return dotProduct / (magnitudeA * magnitudeB);
  }

  /**
   * Set embedding for a chunk.
   * Called by LLM plugin after generating embeddings.
   *
   * @param chunkId - ID of the chunk
   * @param embedding - Vector embedding
   */
  setChunkEmbedding(chunkId: string, embedding: number[]): void {
    this.embeddings.set(chunkId, embedding);
  }

  /**
   * Get all chunks without embeddings.
   * Used by LLM plugin to generate embeddings.
   *
   * @returns Array of chunks needing embeddings
   */
  getChunksWithoutEmbeddings(): DocumentChunk[] {
    return Array.from(this.chunks.values()).filter(
      (chunk) => !this.embeddings.has(chunk.id),
    );
  }
}
