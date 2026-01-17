/**
 * Workflow State
 *
 * Represents the state of a workflow execution.
 * Used by LangGraph for state management and agent coordination.
 *
 * This state is passed between workflow nodes and agents,
 * allowing for multi-agent workflows with routing and handoffs.
 */

/**
 * Workflow state interface.
 */
export interface WorkflowState {
  /**
   * Current input being processed.
   */
  input: string;

  /**
   * Current output being generated.
   */
  output?: string;

  /**
   * ID of the current agent being executed.
   */
  currentAgentId?: string;

  /**
   * ID of the next agent to execute.
   * Used for routing and handoffs.
   */
  nextAgentId?: string;

  /**
   * History of agent executions in this workflow.
   */
  agentHistory: AgentExecution[];

  /**
   * Workflow execution metadata.
   */
  metadata: WorkflowMetadata;

  /**
   * Additional custom state.
   */
  customState?: Record<string, unknown>;
}

/**
 * Agent execution record.
 */
export interface AgentExecution {
  /**
   * ID of the agent that was executed.
   */
  agentId: string;

  /**
   * Input provided to the agent.
   */
  input: string;

  /**
   * Output from the agent.
   */
  output?: string;

  /**
   * Whether execution was successful.
   */
  success: boolean;

  /**
   * Error message if execution failed.
   */
  error?: string;

  /**
   * Timestamp when execution started.
   */
  startedAt: Date;

  /**
   * Timestamp when execution completed.
   */
  completedAt?: Date;

  /**
   * Duration in milliseconds.
   */
  duration?: number;

  /**
   * Tools used during execution.
   */
  toolsUsed?: string[];

  /**
   * Additional metadata.
   */
  metadata?: Record<string, unknown>;
}

/**
 * Workflow metadata.
 */
export interface WorkflowMetadata {
  /**
   * Unique identifier for the workflow.
   */
  workflowId: string;

  /**
   * Name of the workflow.
   */
  workflowName: string;

  /**
   * ID of the session for this workflow.
   */
  sessionId: string;

  /**
   * ID of the user who initiated the workflow.
   */
  userId?: string;

  /**
   * Current step in the workflow.
   */
  currentStep?: string;

  /**
   * Total number of steps in the workflow.
   */
  totalSteps?: number;

  /**
   * Timestamp when workflow started.
   */
  startedAt: Date;

  /**
   * Timestamp when workflow completed.
   */
  completedAt?: Date;

  /**
   * Duration in milliseconds.
   */
  duration?: number;

  /**
   * Current status of the workflow.
   */
  status: WorkflowStatus;

  /**
   * Additional custom metadata.
   */
  [key: string]: unknown;
}

/**
 * Workflow status enumeration.
 */
export enum WorkflowStatus {
  /**
   * Workflow is currently running.
   */
  RUNNING = 'running',

  /**
   * Workflow completed successfully.
   */
  COMPLETED = 'completed',

  /**
   * Workflow failed.
   */
  FAILED = 'failed',

  /**
   * Workflow was cancelled.
   */
  CANCELLED = 'cancelled',

  /**
   * Workflow is paused.
   */
  PAUSED = 'paused',
}

/**
 * Create a new workflow state.
 */
export function createWorkflowState(
  input: string,
  workflowId: string,
  workflowName: string,
  sessionId: string,
  userId?: string,
): WorkflowState {
  return {
    input,
    agentHistory: [],
    metadata: {
      workflowId,
      workflowName,
      sessionId,
      userId,
      startedAt: new Date(),
      status: WorkflowStatus.RUNNING,
    },
  };
}

/**
 * Add an agent execution to workflow state.
 */
export function addAgentExecution(
  state: WorkflowState,
  execution: AgentExecution,
): WorkflowState {
  return {
    ...state,
    agentHistory: [...state.agentHistory, execution],
    currentAgentId: execution.agentId,
  };
}

/**
 * Update workflow status.
 */
export function updateWorkflowStatus(
  state: WorkflowState,
  status: WorkflowStatus,
): WorkflowState {
  const metadata = { ...state.metadata, status };

  if (
    status === WorkflowStatus.COMPLETED ||
    status === WorkflowStatus.FAILED ||
    status === WorkflowStatus.CANCELLED
  ) {
    metadata.completedAt = new Date();
    metadata.duration =
      metadata.completedAt.getTime() - metadata.startedAt.getTime();
  }

  return { ...state, metadata };
}

/**
 * Set next agent for routing.
 */
export function setNextAgent(
  state: WorkflowState,
  nextAgentId: string,
): WorkflowState {
  return { ...state, nextAgentId };
}
