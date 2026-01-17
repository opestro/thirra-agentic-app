import { Module } from '@nestjs/common';

/**
 * RAG Module
 *
 * This module manages RAG (Retrieval-Augmented Generation) plugins.
 * Provides:
 * - RAG plugin registration and discovery
 * - Document ingestion capabilities
 * - Semantic search functionality
 *
 * Example RAG plugins:
 * - In-Memory RAG: Simple in-memory vector store
 * - Vector Database RAG: Pinecone, Weaviate, Chroma (future)
 * - File System RAG: Local file-based storage (future)
 *
 * This module is exported to allow other modules to access RAG capabilities.
 */
@Module({
  providers: [],
  exports: [],
})
export class RAGModule {}
