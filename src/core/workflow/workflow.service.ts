import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  WorkflowState,
  WorkflowStatus,
  createWorkflowState,
  addAgentExecution,
  updateWorkflowStatus,
} from './graph/state/workflow-state';
import { WorkflowGraph, WorkflowNode } from './graph/workflow-graph.builder';
import { AgentService } from '../agent/agent.service';
import { AgentResult } from '../agent/interfaces/agent.interface';

/**
 * Workflow Execution Result
 */
export interface WorkflowExecutionResult {
  /**
   * Whether execution was successful.
   */
  success: boolean;

  /**
   * Final output from the workflow.
   */
  output?: string;

  /**
   * Error message if execution failed.
   */
  error?: string;

  /**
   * Final workflow state.
   */
  state?: WorkflowState;

  /**
   * Execution metadata.
   */
  metadata?: {
    /**
     * Total execution time (milliseconds).
     */
    executionTime?: number;

    /**
     * Number of agents executed.
     */
    agentsExecuted?: number;

    /**
     * Number of steps executed.
     */
    stepsExecuted?: number;
  };
}

/**
 * Execution Trace Entry
 */
export interface ExecutionTraceEntry {
  /**
   * Timestamp of the entry.
   */
  timestamp: Date;

  /**
   * Type of trace entry.
   */
  type: 'info' | 'debug' | 'warning' | 'error';

  /**
   * Message content.
   */
  message: string;

  /**
   * Additional metadata.
   */
  metadata?: Record<string, unknown>;
}

/**
 * Workflow Service
 *
 * Manages workflow execution with multi-agent routing.
 * Integrates with LangGraph for state management and orchestration.
 * Provides execution tracing and debugging hooks.
 *
 * Usage:
 * ```typescript
 * // Create a workflow graph
 * const graph = new WorkflowGraphBuilder('my-workflow')
 *   .addAgentNode('agent1', 'research-agent')
 *   .addAgentNode('agent2', 'writer-agent')
 *   .setEntryNode('agent1')
 *   .addExitNode('agent2')
 *   .build();
 *
 * // Register workflow
 * await workflowService.registerWorkflow(graph);
 *
 * // Execute workflow
 * const result = await workflowService.executeWorkflow('my-workflow', 'Hello', 'session-123');
 * ```
 */
@Injectable()
export class WorkflowService implements OnModuleInit {
  private readonly logger = new Logger(WorkflowService.name);

  // Storage for workflow graphs
  private workflows = new Map<string, WorkflowGraph>();

  // Storage for active executions
  private activeExecutions = new Map<string, WorkflowState>();

  // Execution traces
  private executionTraces = new Map<string, ExecutionTraceEntry[]>();

  // Debug mode flag
  private debugMode = false;

  constructor(private readonly agentService: AgentService) {}

  onModuleInit(): void {
    this.logger.log('WorkflowService initialized');
  }

  /**
   * Register a workflow graph.
   */
  registerWorkflow(graph: WorkflowGraph): void {
    this.workflows.set(graph.entryNodeId, graph);
    this.logger.log(`Workflow registered: ${graph.entryNodeId}`);
  }

  /**
   * Unregister a workflow graph.
   */
  unregisterWorkflow(entryNodeId: string): boolean {
    return this.workflows.delete(entryNodeId);
  }

  /**
   * Get a workflow graph.
   */
  getWorkflow(entryNodeId: string): WorkflowGraph | undefined {
    return this.workflows.get(entryNodeId);
  }

  /**
   * List all registered workflows.
   */
  listWorkflows(): WorkflowGraph[] {
    return Array.from(this.workflows.values());
  }

  /**
   * Enable debug mode.
   */
  enableDebugMode(): void {
    this.debugMode = true;
    this.logger.log('Debug mode enabled');
  }

  /**
   * Disable debug mode.
   */
  disableDebugMode(): void {
    this.debugMode = false;
    this.logger.log('Debug mode disabled');
  }

  /**
   * Execute a workflow.
   */
  async executeWorkflow(
    workflowId: string,
    input: string,
    sessionId: string,
    userId?: string,
  ): Promise<WorkflowExecutionResult> {
    const startTime = Date.now();

    this.logger.log(`Executing workflow: ${workflowId}`);

    // Get workflow graph
    const graph = this.workflows.get(workflowId);
    if (!graph) {
      return {
        success: false,
        error: `Workflow not found: ${workflowId}`,
      };
    }

    // Create initial state
    let state = createWorkflowState(
      input,
      workflowId,
      workflowId,
      sessionId,
      userId,
    );

    // Start execution trace
    this.startTrace(workflowId, sessionId);

    try {
      // Execute workflow
      state = await this.executeGraph(graph, state);

      // Update status to completed
      state = updateWorkflowStatus(state, WorkflowStatus.COMPLETED);

      // End execution trace
      this.endTrace(workflowId, sessionId);

      const executionTime = Date.now() - startTime;

      return {
        success: true,
        output: state.output,
        state,
        metadata: {
          executionTime,
          agentsExecuted: state.agentHistory.length,
          stepsExecuted: state.agentHistory.length,
        },
      };
    } catch (error) {
      this.logger.error(`Workflow ${workflowId} execution error:`, error);

      // Update status to failed
      state = updateWorkflowStatus(state, WorkflowStatus.FAILED);

      // End execution trace
      this.endTrace(workflowId, sessionId);

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        state,
      };
    } finally {
      // Remove from active executions
      this.activeExecutions.delete(`${workflowId}:${sessionId}`);
    }
  }

  /**
   * Execute a workflow with streaming output.
   */
  async executeWorkflowStream(
    workflowId: string,
    input: string,
    sessionId: string,
    callback: (chunk: string, done: boolean) => void,
    userId?: string,
  ): Promise<void> {
    this.logger.log(`Streaming workflow: ${workflowId}`);

    // Get workflow graph
    const graph = this.workflows.get(workflowId);
    if (!graph) {
      callback('', true);
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    // Create initial state
    let state = createWorkflowState(
      input,
      workflowId,
      workflowId,
      sessionId,
      userId,
    );

    // Start execution trace
    this.startTrace(workflowId, sessionId);

    try {
      // Execute workflow with streaming
      const newState = await this.executeGraphStream(graph, state, callback);
      state = newState;

      // End execution trace
      this.endTrace(workflowId, sessionId);

      this.logger.log(`Workflow ${workflowId} streaming completed`);
    } catch (error) {
      this.logger.error(`Workflow ${workflowId} streaming error:`, error);

      // End execution trace
      this.endTrace(workflowId, sessionId);

      callback('', true);
      throw error;
    } finally {
      // Remove from active executions
      this.activeExecutions.delete(`${workflowId}:${sessionId}`);
    }
  }

  /**
   * Execute the workflow graph.
   */
  private async executeGraph(
    graph: WorkflowGraph,
    state: WorkflowState,
  ): Promise<WorkflowState> {
    let currentNodeId = graph.entryNodeId;
    const maxIterations = 100; // Prevent infinite loops
    let iterations = 0;

    while (iterations < maxIterations) {
      iterations++;

      // Check if we've reached an exit node
      if (graph.exitNodeIds.includes(currentNodeId)) {
        this.addTrace(state.metadata.workflowId, state.metadata.sessionId, {
          timestamp: new Date(),
          type: 'info',
          message: `Reached exit node: ${currentNodeId}`,
        });
        break;
      }

      // Get current node
      const node = graph.nodes.get(currentNodeId);
      if (!node) {
        throw new Error(`Node not found: ${currentNodeId}`);
      }

      this.addTrace(state.metadata.workflowId, state.metadata.sessionId, {
        timestamp: new Date(),
        type: 'debug',
        message: `Executing node: ${currentNodeId} (${node.type})`,
      });

      // Execute node based on type
      switch (node.type) {
        case 'agent':
          state = await this.executeAgentNode(node, state);
          break;
        case 'router':
          currentNodeId = await this.executeRouterNode(node, state);
          continue;
        case 'function':
          state = await this.executeFunctionNode(node, state);
          break;
      }

      // Determine next node
      currentNodeId = state.nextAgentId || currentNodeId;
    }

    return state;
  }

  /**
   * Execute the workflow graph with streaming.
   */
  private async executeGraphStream(
    graph: WorkflowGraph,
    state: WorkflowState,
    callback: (chunk: string, done: boolean) => void,
  ): Promise<WorkflowState> {
    let currentNodeId = graph.entryNodeId;
    const maxIterations = 100;
    let iterations = 0;

    while (iterations < maxIterations) {
      iterations++;

      // Check if we've reached an exit node
      if (graph.exitNodeIds.includes(currentNodeId)) {
        break;
      }

      // Get current node
      const node = graph.nodes.get(currentNodeId);
      if (!node) {
        throw new Error(`Node not found: ${currentNodeId}`);
      }

      // Execute node based on type
      switch (node.type) {
        case 'agent':
          state = await this.executeAgentNodeStream(node, state, callback);
          break;
        case 'router':
          currentNodeId = await this.executeRouterNode(node, state);
          continue;
        case 'function':
          state = await this.executeFunctionNode(node, state);
          break;
      }

      // Determine next node
      currentNodeId = state.nextAgentId || currentNodeId;
    }

    return state;
  }

  /**
   * Execute an agent node.
   */
  private async executeAgentNode(
    node: WorkflowNode,
    state: WorkflowState,
  ): Promise<WorkflowState> {
    if (!node.agentId) {
      throw new Error(`Agent node ${node.id} has no agent ID`);
    }

    const startedAt = new Date();

    this.addTrace(state.metadata.workflowId, state.metadata.sessionId, {
      timestamp: startedAt,
      type: 'info',
      message: `Executing agent: ${node.agentId}`,
    });

    // Execute agent
    const result: AgentResult = await this.agentService.executeAgent(
      node.agentId,
      state.input,
      state.metadata.sessionId,
    );

    const completedAt = new Date();

    // Create execution record
    const execution = {
      agentId: node.agentId,
      input: state.input,
      output: result.response,
      success: result.success,
      error: result.error,
      startedAt,
      completedAt,
      duration: completedAt.getTime() - startedAt.getTime(),
      toolsUsed: result.metadata?.toolsUsed,
    };

    // Add execution to state
    state = addAgentExecution(state, execution);

    // Update output
    if (result.success && result.response) {
      state = { ...state, output: result.response };
    }

    if (!result.success) {
      this.addTrace(state.metadata.workflowId, state.metadata.sessionId, {
        timestamp: completedAt,
        type: 'error',
        message: `Agent ${node.agentId} failed: ${result.error}`,
      });
    }

    return state;
  }

  /**
   * Execute an agent node with streaming.
   */
  private async executeAgentNodeStream(
    node: WorkflowNode,
    state: WorkflowState,
    callback: (chunk: string, done: boolean) => void,
  ): Promise<WorkflowState> {
    if (!node.agentId) {
      throw new Error(`Agent node ${node.id} has no agent ID`);
    }

    const startedAt = new Date();

    this.addTrace(state.metadata.workflowId, state.metadata.sessionId, {
      timestamp: startedAt,
      type: 'info',
      message: `Streaming agent: ${node.agentId}`,
    });

    // Execute agent with streaming
    let fullResponse = '';
    await this.agentService.executeAgentStream(
      node.agentId,
      state.input,
      state.metadata.sessionId,
      (chunk, done) => {
        callback(chunk, done);
        fullResponse += chunk;
      },
    );

    const completedAt = new Date();

    // Create execution record
    const execution = {
      agentId: node.agentId,
      input: state.input,
      output: fullResponse,
      success: true,
      startedAt,
      completedAt,
      duration: completedAt.getTime() - startedAt.getTime(),
    };

    // Add execution to state
    state = addAgentExecution(state, execution);

    // Update output
    state = { ...state, output: fullResponse };

    return state;
  }

  /**
   * Execute a router node.
   */
  private async executeRouterNode(
    node: WorkflowNode,
    state: WorkflowState,
  ): Promise<string> {
    if (!node.router) {
      throw new Error(`Router node ${node.id} has no router function`);
    }

    this.addTrace(state.metadata.workflowId, state.metadata.sessionId, {
      timestamp: new Date(),
      type: 'debug',
      message: `Routing from node: ${node.id}`,
    });

    // Execute router
    const nextNodeId = await node.router(state);

    this.addTrace(state.metadata.workflowId, state.metadata.sessionId, {
      timestamp: new Date(),
      type: 'info',
      message: `Routed to: ${nextNodeId}`,
    });

    return nextNodeId;
  }

  /**
   * Execute a function node.
   */
  private async executeFunctionNode(
    node: WorkflowNode,
    state: WorkflowState,
  ): Promise<WorkflowState> {
    if (!node.function) {
      throw new Error(`Function node ${node.id} has no function`);
    }

    this.addTrace(state.metadata.workflowId, state.metadata.sessionId, {
      timestamp: new Date(),
      type: 'debug',
      message: `Executing function: ${node.id}`,
    });

    // Execute function
    const updates = await node.function(state);

    return { ...state, ...updates };
  }

  /**
   * Start execution trace.
   */
  private startTrace(workflowId: string, sessionId: string): void {
    const key = `${workflowId}:${sessionId}`;
    this.executionTraces.set(key, [
      {
        timestamp: new Date(),
        type: 'info',
        message: `Workflow execution started`,
      },
    ]);

    if (this.debugMode) {
      this.logger.log(`[TRACE] ${key}: Started`);
    }
  }

  /**
   * Add entry to execution trace.
   */
  private addTrace(
    workflowId: string,
    sessionId: string,
    entry: ExecutionTraceEntry,
  ): void {
    const key = `${workflowId}:${sessionId}`;
    const traces = this.executionTraces.get(key) || [];
    traces.push(entry);
    this.executionTraces.set(key, traces);

    if (this.debugMode) {
      this.logger.log(`[TRACE] ${key}: [${entry.type}] ${entry.message}`);
    }
  }

  /**
   * End execution trace.
   */
  private endTrace(workflowId: string, sessionId: string): void {
    const key = `${workflowId}:${sessionId}`;
    const traces = this.executionTraces.get(key) || [];
    traces.push({
      timestamp: new Date(),
      type: 'info',
      message: `Workflow execution completed`,
    });
    this.executionTraces.set(key, traces);

    if (this.debugMode) {
      this.logger.log(`[TRACE] ${key}: Completed (${traces.length} entries)`);
    }
  }

  /**
   * Get execution trace for a workflow.
   */
  getExecutionTrace(
    workflowId: string,
    sessionId: string,
  ): ExecutionTraceEntry[] {
    return this.executionTraces.get(`${workflowId}:${sessionId}`) || [];
  }

  /**
   * Clear execution trace for a workflow.
   */
  clearExecutionTrace(workflowId: string, sessionId: string): void {
    this.executionTraces.delete(`${workflowId}:${sessionId}`);
  }

  /**
   * Get all execution traces.
   */
  getAllExecutionTraces(): Map<string, ExecutionTraceEntry[]> {
    return this.executionTraces;
  }
}
