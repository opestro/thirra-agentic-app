import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { z } from 'zod';
import { IAgent, AgentConfig, AgentResult } from './interfaces/agent.interface';
import {
  PluginMetadata,
  PluginStatus,
} from '../plugin-registry/interfaces/plugin-metadata.interface';
import { PluginType } from '../../plugins/plugin-types.enum';
import { IToolPlugin } from '../../plugins/tools/interfaces/tool-plugin.interface';
import {
  ILLMPlugin,
  ChatMessage,
  MessageRole,
} from '../../plugins/llm/interfaces/llm-plugin.interface';
import { IMemoryPlugin } from '../../plugins/memory/interfaces/memory-plugin.interface';
import { IRAGPlugin } from '../../plugins/rag/interfaces/rag-plugin.interface';

/**
 * Agent Service
 *
 * Manages AI agents and their execution.
 * Integrates with LangGraph for state management and orchestration.
 *
 * Usage:
 * ```typescript
 * // Create an agent
 * const agent = await agentService.createAgent({
 *   id: 'research-agent',
 *   name: 'Research Agent',
 *   systemPrompt: 'You are a research assistant.',
 *   llmPlugin: 'openai',
 *   tools: ['calculator', 'web-search'],
 *   memoryPlugin: 'in-memory',
 * });
 *
 * // Execute agent
 * const result = await agentService.executeAgent('research-agent', 'What is 2+2?', 'session-123');
 * ```
 */
@Injectable()
export class AgentService implements OnModuleInit {
  private readonly logger = new Logger(AgentService.name);

  // Storage for agents
  private agents = new Map<string, IAgent>();

  // Storage for plugins
  private llmPlugins = new Map<string, ILLMPlugin>();
  private memoryPlugins = new Map<string, IMemoryPlugin>();
  private ragPlugins = new Map<string, IRAGPlugin>();
  private toolPlugins = new Map<string, IToolPlugin>();

  onModuleInit(): void {
    this.logger.log('AgentService initialized');
  }

  /**
   * Register an LLM plugin.
   */
  registerLLMPlugin(plugin: ILLMPlugin): void {
    this.llmPlugins.set(plugin.id, plugin);
    this.logger.debug(`Registered LLM plugin: ${plugin.id}`);
  }

  /**
   * Register a memory plugin.
   */
  registerMemoryPlugin(plugin: IMemoryPlugin): void {
    this.memoryPlugins.set(plugin.id, plugin);
    this.logger.debug(`Registered memory plugin: ${plugin.id}`);
  }

  /**
   * Register a RAG plugin.
   */
  registerRAGPlugin(plugin: IRAGPlugin): void {
    this.ragPlugins.set(plugin.id, plugin);
    this.logger.debug(`Registered RAG plugin: ${plugin.id}`);
  }

  /**
   * Register a tool plugin.
   */
  registerToolPlugin(plugin: IToolPlugin): void {
    this.toolPlugins.set(plugin.id, plugin);
    this.logger.debug(`Registered tool plugin: ${plugin.id}`);
  }

  /**
   * Create a new agent.
   */
  // eslint-disable-next-line @typescript-eslint/require-await
  async createAgent(config: AgentConfig): Promise<IAgent> {
    this.logger.debug(`Creating agent: ${config.id}`);

    // Get plugins
    const llmPlugin = this.llmPlugins.get(config.llmPlugin);
    if (!llmPlugin) {
      throw new Error(`LLM plugin not found: ${config.llmPlugin}`);
    }

    const memoryPlugin = config.memoryPlugin
      ? this.memoryPlugins.get(config.memoryPlugin)
      : undefined;

    const ragPlugin = config.ragPlugin
      ? this.ragPlugins.get(config.ragPlugin)
      : undefined;

    const tools: IToolPlugin[] = [];
    if (config.tools) {
      for (const toolId of config.tools) {
        const tool = this.toolPlugins.get(toolId);
        if (!tool) {
          throw new Error(`Tool plugin not found: ${toolId}`);
        }
        tools.push(tool);
      }
    }

    // Create agent instance
    const agent = new AgentImpl(
      config,
      llmPlugin,
      memoryPlugin,
      ragPlugin,
      tools,
    );

    // Store agent
    this.agents.set(config.id, agent);

    this.logger.log(`Agent created: ${config.id}`);

    return agent;
  }

  /**
   * Get an agent by ID.
   */
  getAgent(agentId: string): IAgent | undefined {
    return this.agents.get(agentId);
  }

  /**
   * List all agents.
   */
  listAgents(): IAgent[] {
    return Array.from(this.agents.values());
  }

  /**
   * Execute an agent.
   */
  async executeAgent(
    agentId: string,
    input: string,
    sessionId: string,
  ): Promise<AgentResult> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      return {
        success: false,
        error: `Agent not found: ${agentId}`,
      };
    }

    return agent.execute(input, sessionId);
  }

  /**
   * Execute an agent with streaming.
   */
  async executeAgentStream(
    agentId: string,
    input: string,
    sessionId: string,
    callback: (chunk: string, done: boolean) => void,
  ): Promise<void> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      callback('', true);
      throw new Error(`Agent not found: ${agentId}`);
    }

    return agent.executeStream(input, sessionId, callback);
  }

  /**
   * Delete an agent.
   */
  deleteAgent(agentId: string): boolean {
    return this.agents.delete(agentId);
  }
}

/**
 * Agent Implementation
 *
 * Concrete implementation of IAgent interface.
 */
class AgentImpl implements IAgent {
  private readonly logger = new Logger(AgentImpl.name);

  readonly id: string;

  readonly metadata: PluginMetadata;

  private config: AgentConfig;
  private llmPlugin: ILLMPlugin;
  private memoryPlugin?: IMemoryPlugin;
  private ragPlugin?: IRAGPlugin;
  private tools: Map<string, IToolPlugin> = new Map();

  constructor(
    config: AgentConfig,
    llmPlugin: ILLMPlugin,
    memoryPlugin?: IMemoryPlugin,
    ragPlugin?: IRAGPlugin,
    tools: IToolPlugin[] = [],
  ) {
    this.config = config;
    this.llmPlugin = llmPlugin;
    this.memoryPlugin = memoryPlugin;
    this.ragPlugin = ragPlugin;
    this.id = config.id;
    this.metadata = {
      name: config.name,
      version: '1.0.0',
      type: PluginType.ORCHESTRATION,
      description: config.description || `Agent: ${config.name}`,
      author: 'Platform Team',
      tags: ['agent', 'ai'],
      configSchema: z.object({}),
      dependencies: [],
      status: PluginStatus.ACTIVE,
    };

    // Register tools
    for (const tool of tools) {
      this.tools.set(tool.id, tool);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async initialize(_config?: Record<string, unknown>): Promise<void> {
    // Agent is initialized via constructor
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async start(): Promise<void> {
    this.logger.log(`Agent ${this.id} started`);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async stop(): Promise<void> {
    this.logger.log(`Agent ${this.id} stopped`);
  }

  isActive(): boolean {
    return this.metadata.status === PluginStatus.ACTIVE;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async validate(): Promise<boolean> {
    return !!this.llmPlugin;
  }

  getConfig(): AgentConfig {
    return this.config;
  }

  async execute(input: string, sessionId: string): Promise<AgentResult> {
    const startTime = Date.now();

    this.logger.debug(`Executing agent ${this.id} with input: ${input}`);

    try {
      // 1. Retrieve conversation history from memory
      const messages = await this.buildMessages(input, sessionId);

      // 2. Generate response using LLM
      const result = await this.llmPlugin.chat(messages);

      if (!result.success || !result.content) {
        return {
          success: false,
          error: result.error || 'Failed to generate response',
        };
      }

      // 3. Store response in memory
      if (this.memoryPlugin) {
        await this.memoryPlugin.addMessage(sessionId, {
          id: this.generateId(),
          role: 'assistant',
          content: result.content,
          timestamp: new Date(),
          metadata: {
            model: result.metadata?.model,
            tokens: result.metadata?.tokensUsed,
          },
        });
      }

      const executionTime = Date.now() - startTime;

      return {
        success: true,
        response: result.content,
        metadata: {
          agentId: this.id,
          tokensUsed: result.metadata?.tokensUsed,
          executionTime,
          toolsUsed: Array.from(this.tools.keys()),
        },
      };
    } catch (error) {
      this.logger.error(`Agent ${this.id} execution error:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async executeStream(
    input: string,
    sessionId: string,
    callback: (chunk: string, done: boolean) => void,
  ): Promise<void> {
    this.logger.debug(`Streaming agent ${this.id} with input: ${input}`);

    try {
      // 1. Retrieve conversation history from memory
      const messages = await this.buildMessages(input, sessionId);

      // 2. Stream response using LLM
      let fullResponse = '';
      await this.llmPlugin.streamChat(messages, (chunk, done) => {
        callback(chunk, done);
        fullResponse += chunk;
      });

      // 3. Store final response in memory
      if (this.memoryPlugin && fullResponse) {
        await this.memoryPlugin.addMessage(sessionId, {
          id: this.generateId(),
          role: 'assistant',
          content: fullResponse,
          timestamp: new Date(),
        });
      }

      this.logger.log(`Agent ${this.id} streaming completed`);
    } catch (error) {
      this.logger.error(`Agent ${this.id} streaming error:`, error);
      callback('', true);
      throw error;
    }
  }

  setLLMPlugin(llmPlugin: ILLMPlugin): void {
    this.llmPlugin = llmPlugin;
  }

  setMemoryPlugin(memoryPlugin: IMemoryPlugin): void {
    this.memoryPlugin = memoryPlugin;
  }

  setRAGPlugin(ragPlugin: IRAGPlugin): void {
    this.ragPlugin = ragPlugin;
  }

  addTool(tool: IToolPlugin): void {
    this.tools.set(tool.id, tool);
  }

  removeTool(toolId: string): void {
    this.tools.delete(toolId);
  }

  getTools(): IToolPlugin[] {
    return Array.from(this.tools.values());
  }

  getDescription(): string {
    return this.metadata.description;
  }

  /**
   * Build messages array for LLM chat.
   */
  private async buildMessages(
    input: string,
    sessionId: string,
  ): Promise<ChatMessage[]> {
    const messages: ChatMessage[] = [];

    // Add system prompt
    if (this.config.systemPrompt) {
      messages.push({
        role: MessageRole.SYSTEM,
        content: this.config.systemPrompt,
      });
    }

    // Add RAG context if available
    if (this.ragPlugin) {
      try {
        // Generate embedding for input
        const queryEmbedding = await this.llmPlugin.generateEmbeddings([input]);
        const results = await this.ragPlugin.search(queryEmbedding[0], {
          topK: 3,
        });
        if (results.length > 0) {
          const context = results
            .map(
              (r) =>
                `[${r.chunk.metadata?.documentId || r.chunk.id}] ${r.chunk.content}`,
            )
            .join('\n');
          messages.push({
            role: MessageRole.SYSTEM,
            content: `Use the following context to answer:\n${context}`,
          });
        }
      } catch (error) {
        this.logger.warn('Failed to retrieve RAG context:', error);
      }
    }

    // Add conversation history from memory
    if (this.memoryPlugin) {
      try {
        const history = await this.memoryPlugin.getMessages(sessionId, {
          limit: 10,
        });
        for (const msg of history) {
          messages.push({
            role: msg.role as MessageRole,
            content: msg.content,
          });
        }
      } catch (error) {
        this.logger.warn('Failed to retrieve conversation history:', error);
      }
    }

    // Add current user input
    messages.push({ role: MessageRole.USER, content: input });

    return messages;
  }

  /**
   * Generate a unique ID.
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
