import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import {
  IMemoryPlugin,
  MemoryScope,
  MemoryMessage,
  MemorySession,
  GetMessagesOptions,
  MemoryStats,
} from '../interfaces/memory-plugin.interface';
import {
  PluginMetadata,
  PluginStatus,
} from '../../../core/plugin-registry/interfaces/plugin-metadata.interface';
import { PluginType } from '../../plugin-types.enum';

/**
 * In-Memory Memory Plugin
 *
 * Provides in-memory storage for conversation history.
 * Supports different scoping levels (global, user, session).
 *
 * Usage:
 * ```typescript
 * // Create a session
 * const session = await memory.createSession('user123', { title: 'Chat 1' });
 *
 * // Add messages
 * await memory.addMessage(session.id, {
 *   id: 'msg1',
 *   role: 'user',
 *   content: 'Hello',
 *   timestamp: new Date(),
 * });
 *
 * // Retrieve messages
 * const messages = await memory.getMessages(session.id, { limit: 10 });
 *
 * // Get statistics
 * const stats = await memory.getStats();
 * ```
 */
@Injectable()
export class InMemoryPlugin implements IMemoryPlugin {
  private readonly logger = new Logger(InMemoryPlugin.name);

  readonly id = 'in-memory@1.0.0';

  readonly metadata: PluginMetadata = {
    name: 'In-Memory',
    version: '1.0.0',
    type: PluginType.MEMORY,
    description:
      'In-memory storage for conversation history with configurable scoping (global, user, session).',
    author: 'Platform Team',
    tags: ['memory', 'in-memory', 'session', 'conversation'],
    configSchema: z.object({
      scope: z
        .nativeEnum(MemoryScope)
        .default(MemoryScope.SESSION)
        .describe('Memory scope level (global, user, session)'),
      maxSessions: z
        .number()
        .int()
        .min(1)
        .default(1000)
        .describe('Maximum number of sessions to store'),
      maxMessagesPerSession: z
        .number()
        .int()
        .min(1)
        .default(10000)
        .describe('Maximum messages per session'),
    }),
    dependencies: [],
    status: PluginStatus.ACTIVE,
  };

  // Configuration
  private scope = MemoryScope.SESSION;
  private maxSessions = 1000;
  private maxMessagesPerSession = 10000;

  // Storage
  private sessions = new Map<string, MemorySession>();
  private messages = new Map<string, MemoryMessage[]>();

  // eslint-disable-next-line @typescript-eslint/require-await
  async initialize(config?: Record<string, unknown>): Promise<void> {
    if (config) {
      const parsed = this.metadata.configSchema.parse(config) as {
        scope?: MemoryScope;
        maxSessions?: number;
        maxMessagesPerSession?: number;
      };
      this.scope = parsed.scope ?? MemoryScope.SESSION;
      this.maxSessions = parsed.maxSessions ?? 1000;
      this.maxMessagesPerSession = parsed.maxMessagesPerSession ?? 10000;

      this.logger.log(
        `In-Memory plugin initialized with scope=${this.scope}, maxSessions=${this.maxSessions}`,
      );
    }
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async start(): Promise<void> {
    this.logger.log('In-Memory plugin started');
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async stop(): Promise<void> {
    this.logger.log('In-Memory plugin stopped');
  }

  isActive(): boolean {
    return this.metadata.status === PluginStatus.ACTIVE;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async validate(): Promise<boolean> {
    return true;
  }

  getScope(): MemoryScope {
    return this.scope;
  }

  getDescription(): string {
    return this.metadata.description;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async addMessage(sessionId: string, message: MemoryMessage): Promise<void> {
    this.logger.debug(`Adding message to session ${sessionId}`);

    // Check if session exists
    if (!this.sessions.has(sessionId)) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // Get messages for session
    const sessionMessages = this.messages.get(sessionId) || [];

    // Check message limit
    if (sessionMessages.length >= this.maxMessagesPerSession) {
      throw new Error(
        `Maximum messages per session (${this.maxMessagesPerSession}) reached`,
      );
    }

    // Add message
    sessionMessages.push(message);
    this.messages.set(sessionId, sessionMessages);

    // Update session timestamp
    const session = this.sessions.get(sessionId);
    if (session) {
      session.updatedAt = new Date();
      this.sessions.set(sessionId, session);
    }

    this.logger.debug(`Message added to session ${sessionId}`);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async getMessages(
    sessionId: string,
    options?: GetMessagesOptions,
  ): Promise<MemoryMessage[]> {
    this.logger.debug(`Getting messages for session ${sessionId}`);

    // Check if session exists
    if (!this.sessions.has(sessionId)) {
      throw new Error(`Session ${sessionId} not found`);
    }

    let messages = this.messages.get(sessionId) || [];

    // Apply filters
    if (options?.role) {
      messages = messages.filter((msg) => msg.role === options.role);
    }

    if (options?.after) {
      messages = messages.filter((msg) => msg.timestamp > options.after!);
    }

    if (options?.before) {
      messages = messages.filter((msg) => msg.timestamp < options.before!);
    }

    // Apply offset
    const offset = options?.offset || 0;
    messages = messages.slice(offset);

    // Apply limit
    const limit = options?.limit || 100;
    messages = messages.slice(-limit);

    this.logger.debug(
      `Retrieved ${messages.length} messages for session ${sessionId}`,
    );

    return messages;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async clearMessages(sessionId: string): Promise<void> {
    this.logger.debug(`Clearing messages for session ${sessionId}`);

    // Check if session exists
    if (!this.sessions.has(sessionId)) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // Clear messages
    this.messages.set(sessionId, []);

    // Update session timestamp
    const session = this.sessions.get(sessionId);
    if (session) {
      session.updatedAt = new Date();
      this.sessions.set(sessionId, session);
    }

    this.logger.debug(`Messages cleared for session ${sessionId}`);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async createSession(
    userId?: string,
    metadata?: Record<string, unknown>,
  ): Promise<MemorySession> {
    this.logger.debug(`Creating session for user ${userId || 'global'}`);

    // Check session limit
    if (this.sessions.size >= this.maxSessions) {
      throw new Error(`Maximum sessions (${this.maxSessions}) reached`);
    }

    // Generate unique ID
    const id = this.generateId();

    // Create session
    const session: MemorySession = {
      id,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata,
    };

    // Store session
    this.sessions.set(id, session);
    this.messages.set(id, []);

    this.logger.debug(`Session ${id} created`);

    return session;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async getSession(sessionId: string): Promise<MemorySession | null> {
    return this.sessions.get(sessionId) || null;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async listSessions(
    userId?: string,
    limit?: number,
  ): Promise<MemorySession[]> {
    this.logger.debug(`Listing sessions for user ${userId || 'all'}`);

    let sessions = Array.from(this.sessions.values());

    // Filter by user ID
    if (userId) {
      sessions = sessions.filter((session) => session.userId === userId);
    }

    // Sort by updated date (most recent first)
    sessions.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    // Apply limit
    if (limit) {
      sessions = sessions.slice(0, limit);
    }

    this.logger.debug(`Retrieved ${sessions.length} sessions`);

    return sessions;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async deleteSession(sessionId: string): Promise<void> {
    this.logger.debug(`Deleting session ${sessionId}`);

    // Check if session exists
    if (!this.sessions.has(sessionId)) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // Delete session and messages
    this.sessions.delete(sessionId);
    this.messages.delete(sessionId);

    this.logger.debug(`Session ${sessionId} deleted`);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async getStats(): Promise<MemoryStats> {
    const totalMessages = Array.from(this.messages.values()).reduce(
      (sum, msgs) => sum + msgs.length,
      0,
    );

    const totalSessions = this.sessions.size;

    const users = new Set<string>();
    for (const session of this.sessions.values()) {
      if (session.userId) {
        users.add(session.userId);
      }
    }

    // Estimate size (rough approximation)
    const sizeBytes = totalMessages * 500 + totalSessions * 200; // ~500 bytes per message, ~200 per session

    return {
      totalMessages,
      totalSessions,
      totalUsers: users.size,
      sizeBytes,
    };
  }

  /**
   * Generate a unique ID.
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
