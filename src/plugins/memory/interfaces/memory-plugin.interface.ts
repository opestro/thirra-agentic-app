import { IPlugin } from '../../../core/plugin-registry/interfaces/plugin.interface';

/**
 * Scope level for memory storage.
 */
export enum MemoryScope {
  /**
   * Global scope - shared across all users and sessions.
   * Useful for system-level knowledge and shared context.
   */
  GLOBAL = 'global',

  /**
   * User scope - shared across all sessions for a specific user.
   * Useful for user-specific preferences and long-term context.
   */
  USER = 'user',

  /**
   * Session scope - isolated to a single conversation session.
   * Useful for ephemeral conversation history.
   */
  SESSION = 'session',
}

/**
 * A single message in a conversation history.
 */
export interface MemoryMessage {
  /**
   * Unique identifier for the message.
   */
  id: string;

  /**
   * Role of the message sender.
   */
  role: 'user' | 'assistant' | 'system';

  /**
   * Content of the message.
   */
  content: string;

  /**
   * Timestamp when the message was created.
   */
  timestamp: Date;

  /**
   * Additional metadata associated with the message.
   */
  metadata?: {
    /**
     * Tokens used for this message.
     */
    tokens?: number;

    /**
     * Model used to generate this message (for assistant messages).
     */
    model?: string;

    /**
     * Additional custom metadata.
     */
    [key: string]: unknown;
  };
}

/**
 * A session representing a conversation context.
 */
export interface MemorySession {
  /**
   * Unique identifier for the session.
   */
  id: string;

  /**
   * User identifier (if scoped to user).
   */
  userId?: string;

  /**
   * Title or name of the session.
   */
  title?: string;

  /**
   * Timestamp when the session was created.
   */
  createdAt: Date;

  /**
   * Timestamp when the session was last updated.
   */
  updatedAt: Date;

  /**
   * Additional metadata associated with the session.
   */
  metadata?: Record<string, unknown>;
}

/**
 * Options for retrieving messages from memory.
 */
export interface GetMessagesOptions {
  /**
   * Maximum number of messages to retrieve.
   * Default: 100
   */
  limit?: number;

  /**
   * Number of messages to skip (for pagination).
   * Default: 0
   */
  offset?: number;

  /**
   * Filter messages by role.
   */
  role?: 'user' | 'assistant' | 'system';

  /**
   * Filter messages created after this timestamp.
   */
  after?: Date;

  /**
   * Filter messages created before this timestamp.
   */
  before?: Date;
}

/**
 * Statistics about memory usage.
 */
export interface MemoryStats {
  /**
   * Total number of messages stored.
   */
  totalMessages: number;

  /**
   * Total number of sessions.
   */
  totalSessions: number;

  /**
   * Total number of users (if user-scoped).
   */
  totalUsers?: number;

  /**
   * Approximate size in bytes.
   */
  sizeBytes?: number;
}

/**
 * Memory Plugin Interface
 *
 * Defines contract for memory storage plugins.
 * Memory plugins persist conversation history with configurable storage backends.
 *
 * Implementing classes must:
 * 1. Extend this interface
 * 2. Implement message storage and retrieval methods
 * 3. Support session management
 * 4. Support different scoping levels (global, user, session)
 *
 * Example:
 * ```typescript
 * class InMemoryPlugin implements IMemoryPlugin {
 *   async addMessage(sessionId: string, message: MemoryMessage): Promise<void> {
 *     this.messages[sessionId].push(message);
 *   }
 *
 *   async getMessages(sessionId: string, options?: GetMessagesOptions): Promise<MemoryMessage[]> {
 *     let messages = this.messages[sessionId] || [];
 *     if (options?.limit) {
 *       messages = messages.slice(-options.limit);
 *     }
 *     return messages;
 *   }
 *
 *   async createSession(userId?: string, metadata?: Record<string, unknown>): Promise<MemorySession> {
 *     const session: MemorySession = {
 *       id: generateId(),
 *       userId,
 *       createdAt: new Date(),
 *       updatedAt: new Date(),
 *       metadata,
 *     };
 *     this.sessions[session.id] = session;
 *     return session;
 *   }
 * }
 * ```
 */
export interface IMemoryPlugin extends IPlugin {
  /**
   * Add a message to memory.
   *
   * This method:
   * 1. Receives session ID and message
   * 2. Stores the message in the appropriate scope
   * 3. Updates session timestamp
   *
   * @param sessionId - ID of the session to add the message to
   * @param message - Message to store
   * @throws Error if session doesn't exist or storage fails
   */
  addMessage(sessionId: string, message: MemoryMessage): Promise<void>;

  /**
   * Retrieve messages from memory.
   *
   * This method:
   * 1. Receives session ID and optional filters
   * 2. Retrieves messages matching criteria
   * 3. Returns messages in chronological order
   *
   * @param sessionId - ID of the session to retrieve messages from
   * @param options - Optional filters (limit, offset, role, date range)
   * @returns Array of messages
   * @throws Error if retrieval fails
   */
  getMessages(
    sessionId: string,
    options?: GetMessagesOptions,
  ): Promise<MemoryMessage[]>;

  /**
   * Clear all messages for a session.
   *
   * This method:
   * 1. Receives session ID
   * 2. Deletes all messages for that session
   * 3. Keeps the session itself intact
   *
   * @param sessionId - ID of the session to clear
   * @throws Error if deletion fails
   */
  clearMessages(sessionId: string): Promise<void>;

  /**
   * Create a new session.
   *
   * This method:
   * 1. Receives optional user ID and metadata
   * 2. Creates a new session with unique ID
   * 3. Stores the session
   *
   * @param userId - Optional user ID for user-scoped sessions
   * @param metadata - Optional metadata for the session
   * @returns Created session
   * @throws Error if creation fails
   */
  createSession(
    userId?: string,
    metadata?: Record<string, unknown>,
  ): Promise<MemorySession>;

  /**
   * Retrieve a session by ID.
   *
   * @param sessionId - ID of the session to retrieve
   * @returns Session or null if not found
   * @throws Error if retrieval fails
   */
  getSession(sessionId: string): Promise<MemorySession | null>;

  /**
   * List sessions.
   *
   * This method:
   * 1. Receives optional filters
   * 2. Returns sessions matching criteria
   *
   * @param userId - Optional user ID to filter sessions
   * @param limit - Maximum number of sessions to return
   * @returns Array of sessions
   * @throws Error if retrieval fails
   */
  listSessions(userId?: string, limit?: number): Promise<MemorySession[]>;

  /**
   * Delete a session and all its messages.
   *
   * @param sessionId - ID of the session to delete
   * @throws Error if deletion fails
   */
  deleteSession(sessionId: string): Promise<void>;

  /**
   * Get memory statistics.
   *
   * @returns Statistics about memory usage
   * @throws Error if retrieval fails
   */
  getStats(): Promise<MemoryStats>;

  /**
   * Get the scope level for this memory plugin.
   *
   * @returns Scope level (GLOBAL, USER, or SESSION)
   */
  getScope(): MemoryScope;

  /**
   * Optional: Get description of memory plugin.
   *
   * @returns Human-readable description
   */
  getDescription?(): string;
}
