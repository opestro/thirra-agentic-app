import { IPlugin } from '../../../core/plugin-registry/interfaces/plugin.interface';

/**
 * Document chunk representing a segment of a larger document.
 * Used for splitting documents into smaller, searchable pieces.
 */
export interface DocumentChunk {
  /**
   * Unique identifier for this chunk.
   */
  id: string;

  /**
   * The actual text content of the chunk.
   */
  content: string;

  /**
   * Metadata about the chunk.
   * Can include source document ID, page number, section, etc.
   */
  metadata?: {
    /**
     * ID of the source document.
     */
    documentId?: string;

    /**
     * Title or name of the source document.
     */
    documentTitle?: string;

    /**
     * Page number (if applicable).
     */
    pageNumber?: number;

    /**
     * Section or chapter name.
     */
    section?: string;

    /**
     * Additional custom metadata.
     */
    [key: string]: unknown;
  };

  /**
   * Vector embedding for semantic search.
   * Provided by LLM plugin, not computed by RAG plugin.
   */
  embedding?: number[];
}

/**
 * Search result from a RAG query.
 * Contains the chunk and its similarity score.
 */
export interface SearchResult {
  /**
   * The matching document chunk.
   */
  chunk: DocumentChunk;

  /**
   * Similarity score (0.0 to 1.0).
   * Higher values indicate better matches.
   */
  score: number;

  /**
   * Additional metadata about the search result.
   */
  metadata?: {
    /**
     * Index of the result in the search results.
     */
    index?: number;

    /**
     * Total number of results found.
     */
    total?: number;
  };
}

/**
 * RAG Plugin Interface
 *
 * Defines contract for RAG (Retrieval-Augmented Generation) plugins.
 * RAG plugins provide document ingestion and semantic search capabilities.
 *
 * Implementing classes must:
 * 1. Extend this interface
 * 2. Implement document ingestion
 * 3. Implement similarity search
 * 4. Provide document chunking strategy
 *
 * Note: Vector embeddings are provided by LLM plugins (separation of concerns).
 *
 * Example:
 * ```typescript
 * class InMemoryRAGPlugin implements IRAGPlugin {
 *   private chunks: Map<string, DocumentChunk> = new Map();
 *   private embeddings: Map<string, number[]> = new Map();
 *
 *   async ingest(document: Document): Promise<void> {
 *     const chunks = this.chunkDocument(document);
 *     for (const chunk of chunks) {
 *       this.chunks.set(chunk.id, chunk);
 *     }
 *   }
 *
 *   async search(queryEmbedding: number[], topK: number): Promise<SearchResult[]> {
 *     // Find most similar chunks using cosine similarity
 *     return results;
 *   }
 * }
 * ```
 */
export interface IRAGPlugin extends IPlugin {
  /**
   * Ingest a document into the RAG system.
   *
   * This method:
   * 1. Receives a document (text or structured data)
   * 2. Chunks the document according to the plugin's strategy
   * 3. Stores the chunks for later retrieval
   * 4. Optionally stores metadata about the document
   *
   * @param document - The document to ingest (can be text or structured data)
   * @returns Promise that resolves when ingestion is complete
   * @throws Error if ingestion fails
   */
  ingest(document: DocumentInput): Promise<void>;

  /**
   * Perform semantic search using query embedding.
   *
   * This method:
   * 1. Receives a query embedding (vector from LLM plugin)
   * 2. Finds the most similar document chunks
   * 3. Returns results with similarity scores
   *
   * @param queryEmbedding - The vector embedding of the search query
   * @param options - Search options (topK, filters, etc.)
   * @returns Array of search results sorted by similarity score
   * @throws Error if search fails
   */
  search(
    queryEmbedding: number[],
    options?: SearchOptions,
  ): Promise<SearchResult[]>;

  /**
   * Get a document chunk by ID.
   *
   * @param chunkId - The ID of the chunk to retrieve
   * @returns The document chunk or undefined if not found
   */
  getChunk(chunkId: string): DocumentChunk | undefined;

  /**
   * List all document chunks.
   *
   * @returns Array of all stored document chunks
   */
  listChunks(): DocumentChunk[];

  /**
   * Delete a document and all its chunks.
   *
   * @param documentId - The ID of the document to delete
   * @returns Promise that resolves when deletion is complete
   * @throws Error if document is not found or deletion fails
   */
  deleteDocument(documentId: string): Promise<void>;

  /**
   * Get statistics about the RAG system.
   *
   * @returns Statistics including total documents, total chunks, etc.
   */
  getStats(): Promise<RAGStats>;

  /**
   * Optional: Get description of the RAG plugin.
   *
   * @returns Human-readable description
   */
  getDescription?(): string;
}

/**
 * Input for document ingestion.
 */
export interface DocumentInput {
  /**
   * Unique identifier for the document.
   */
  id: string;

  /**
   * The document content (text).
   */
  content: string;

  /**
   * Document title.
   */
  title?: string;

  /**
   * Additional metadata about the document.
   */
  metadata?: Record<string, unknown>;
}

/**
 * Options for search queries.
 */
export interface SearchOptions {
  /**
   * Maximum number of results to return.
   * Default: 5
   */
  topK?: number;

  /**
   * Minimum similarity score threshold.
   * Results with scores below this value are filtered out.
   * Range: 0.0 to 1.0
   * Default: 0.0 (no threshold)
   */
  scoreThreshold?: number;

  /**
   * Filter results by document metadata.
   * Example: { documentTitle: 'User Guide' }
   */
  filters?: Record<string, unknown>;
}

/**
 * Statistics about the RAG system.
 */
export interface RAGStats {
  /**
   * Total number of documents ingested.
   */
  totalDocuments: number;

  /**
   * Total number of chunks stored.
   */
  totalChunks: number;

  /**
   * Average chunk size (in characters).
   */
  averageChunkSize: number;

  /**
   * Timestamp of last document ingestion.
   */
  lastIngestedAt?: Date;

  /**
   * Additional plugin-specific statistics.
   */
  [key: string]: unknown;
}
