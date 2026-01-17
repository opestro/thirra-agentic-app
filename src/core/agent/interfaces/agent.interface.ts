import { IPlugin } from '../../plugin-registry/interfaces/plugin.interface';
import { IToolPlugin } from '../../../plugins/tools/interfaces/tool-plugin.interface';
import { ILLMPlugin } from '../../../plugins/llm/interfaces/llm-plugin.interface';
import { IMemoryPlugin } from '../../../plugins/memory/interfaces/memory-plugin.interface';
import { IRAGPlugin } from '../../../plugins/rag/interfaces/rag-plugin.interface';

/**
 * Agent configuration.
 */
export interface AgentConfig {
  /**
   * Unique identifier for the agent.
   */
  id: string;

  /**
   * Name of the agent.
   */
  name: string;

  /**
   * Description of the agent's purpose.
   */
  description?: string;

  /**
   * System prompt for the agent.
   */
  systemPrompt?: string;

  /**
   * LLM plugin to use for chat completions.
   */
  llmPlugin: string;

  /**
   * Tools available to this agent.
   */
  tools?: string[];

  /**
   * Memory plugin to use for conversation history.
   */
  memoryPlugin?: string;

  /**
   * RAG plugin to use for document retrieval.
   */
  ragPlugin?: string;

  /**
   * Additional metadata.
   */
  metadata?: Record<string, unknown>;
}

/**
 * Agent execution result.
 */
export interface AgentResult {
  /**
   * Whether the execution was successful.
   */
  success: boolean;

  /**
   * The agent's response.
   */
  response?: string;

  /**
   * Error message if execution failed.
   */
  error?: string;

  /**
   * Metadata about the execution.
   */
  metadata?: {
    /**
     * Agent ID that was executed.
     */
    agentId?: string;

    /**
     * Number of tokens used.
     */
    tokensUsed?: number;

    /**
     * Time taken for execution (milliseconds).
     */
    executionTime?: number;

    /**
     * Tools used during execution.
     */
    toolsUsed?: string[];

    /**
     * Additional metadata.
     */
    [key: string]: unknown;
  };
}

/**
 * Agent Interface
 *
 * Defines contract for AI agents.
 * Agents are autonomous entities that can use tools, LLMs, memory, and RAG to accomplish tasks.
 *
 * Example:
 * ```typescript
 * class ResearchAgent implements IAgent {
 *   async execute(input: string): Promise<AgentResult> {
 *     // 1. Retrieve conversation history from memory
 *     const history = await this.memory.getMessages(this.sessionId);
 *
 *     // 2. Retrieve relevant documents from RAG
 *     const docs = await this.rag.search(input);
 *
 *     // 3. Build context with system prompt, history, and docs
 *     const messages = [
 *       { role: 'system', content: this.systemPrompt },
 *       ...history.map(h => ({ role: h.role, content: h.content })),
 *       { role: 'user', content: input },
 *     ];
 *
 *     // 4. Generate response using LLM
 *     const result = await this.llm.chat(messages);
 *
 *     // 5. Store response in memory
 *     await this.memory.addMessage(this.sessionId, {
 *       id: generateId(),
 *       role: 'assistant',
 *       content: result.content!,
 *       timestamp: new Date(),
 *     });
 *
 *     return { success: true, response: result.content };
 *   }
 * }
 * ```
 */
export interface IAgent extends IPlugin {
  /**
   * Get the agent configuration.
   *
   * @returns Agent configuration
   */
  getConfig(): AgentConfig;

  /**
   * Execute the agent with the given input.
   *
   * This method:
   * 1. Receives user input
   * 2. Retrieves context from memory and RAG
   * 3. Uses LLM to generate response
   * 4. Optionally uses tools
   * 5. Stores response in memory
   * 6. Returns execution result
   *
   * @param input - User input to process
   * @param sessionId - Session ID for memory operations
   * @returns Agent execution result
   * @throws Error if execution fails
   */
  execute(input: string, sessionId: string): Promise<AgentResult>;

  /**
   * Execute the agent with streaming response.
   *
   * This method:
   * 1. Receives user input and callback
   * 2. Retrieves context from memory and RAG
   * 3. Streams LLM response via callback
   * 4. Optionally uses tools
   * 5. Stores final response in memory
   *
   * @param input - User input to process
   * @param sessionId - Session ID for memory operations
   * @param callback - Function called for each chunk of response
   * @returns Promise that resolves when streaming is complete
   * @throws Error if execution fails
   */
  executeStream(
    input: string,
    sessionId: string,
    callback: (chunk: string, done: boolean) => void,
  ): Promise<void>;

  /**
   * Set the LLM plugin for this agent.
   *
   * @param llmPlugin - LLM plugin to use
   */
  setLLMPlugin(llmPlugin: ILLMPlugin): void;

  /**
   * Set the memory plugin for this agent.
   *
   * @param memoryPlugin - Memory plugin to use
   */
  setMemoryPlugin(memoryPlugin: IMemoryPlugin): void;

  /**
   * Set the RAG plugin for this agent.
   *
   * @param ragPlugin - RAG plugin to use
   */
  setRAGPlugin(ragPlugin: IRAGPlugin): void;

  /**
   * Add a tool to this agent.
   *
   * @param tool - Tool plugin to add
   */
  addTool(tool: IToolPlugin): void;

  /**
   * Remove a tool from this agent.
   *
   * @param toolId - ID of the tool to remove
   */
  removeTool(toolId: string): void;

  /**
   * Get all tools available to this agent.
   *
   * @returns Array of tool plugins
   */
  getTools(): IToolPlugin[];

  /**
   * Optional: Get description of agent.
   *
   * @returns Human-readable description
   */
  getDescription?(): string;
}
