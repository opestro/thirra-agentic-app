import { Module } from '@nestjs/common';
import { InMemoryPlugin } from './implementations/in-memory.plugin';

/**
 * Memory Module
 *
 * This module manages memory storage plugins.
 * Provides:
 * - Conversation history persistence
 * - Session management
 * - Configurable scoping (global, user, session)
 *
 * Example memory plugins:
 * - InMemory: In-memory storage for development/testing
 * - Redis: Redis-backed storage for production
 * - PostgreSQL: Database-backed storage for persistence
 * - MongoDB: Document-based storage for scalability
 *
 * This module is exported to allow other modules to access memory capabilities.
 */
@Module({
  providers: [InMemoryPlugin],
  exports: [InMemoryPlugin],
})
export class MemoryModule {}
