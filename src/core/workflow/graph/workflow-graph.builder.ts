import { Logger } from '@nestjs/common';
import { WorkflowState } from './state/workflow-state';

/**
 * Workflow Node
 *
 * Represents a node in the workflow graph.
 * A node can be an agent, a router, or a custom function.
 */
export interface WorkflowNode {
  /**
   * Unique identifier for the node.
   */
  id: string;

  /**
   * Type of node.
   */
  type: 'agent' | 'router' | 'function';

  /**
   * Agent ID if this is an agent node.
   */
  agentId?: string;

  /**
   * Function to execute if this is a function node.
   */
  function?: (state: WorkflowState) => Promise<Partial<WorkflowState>>;

  /**
   * Router function if this is a router node.
   * Returns the ID of the next node to execute.
   */
  router?: (state: WorkflowState) => Promise<string>;

  /**
   * Nodes that can transition to this node.
   */
  incomingEdges: string[];

  /**
   * Nodes that this node can transition to.
   */
  outgoingEdges: string[];

  /**
   * Optional metadata.
   */
  metadata?: Record<string, unknown>;
}

/**
 * Workflow Edge
 *
 * Represents a directed edge between two nodes in the workflow graph.
 */
export interface WorkflowEdge {
  /**
   * Source node ID.
   */
  from: string;

  /**
   * Target node ID.
   */
  to: string;

  /**
   * Condition for traversing this edge.
   * If undefined, edge is always traversable.
   */
  condition?: (state: WorkflowState) => boolean;

  /**
   * Optional metadata.
   */
  metadata?: Record<string, unknown>;
}

/**
 * Workflow Graph
 *
 * Represents the complete workflow graph with nodes and edges.
 */
export interface WorkflowGraph {
  /**
   * Nodes in the workflow.
   */
  nodes: Map<string, WorkflowNode>;

  /**
   * Edges in the workflow.
   */
  edges: Map<string, WorkflowEdge[]>;

  /**
   * Entry node ID (where workflow starts).
   */
  entryNodeId: string;

  /**
   * Exit node IDs (where workflow can end).
   */
  exitNodeIds: string[];
}

/**
 * Workflow Graph Builder
 *
 * Builder for creating workflow graphs.
 * Provides a fluent API for defining workflows.
 *
 * Usage:
 * ```typescript
 * const graph = new WorkflowGraphBuilder('my-workflow')
 *   .addAgentNode('agent1', 'research-agent')
 *   .addAgentNode('agent2', 'writer-agent')
 *   .addRouterNode('router', async (state) => {
 *     return state.input.includes('research') ? 'agent1' : 'agent2';
 *   })
 *   .addEdge('start', 'router')
 *   .addEdge('router', 'agent1')
 *   .addEdge('router', 'agent2')
 *   .addEdge('agent1', 'end')
 *   .addEdge('agent2', 'end')
 *   .build();
 * ```
 */
export class WorkflowGraphBuilder {
  private readonly logger = new Logger(WorkflowGraphBuilder.name);

  private nodes = new Map<string, WorkflowNode>();
  private edges = new Map<string, WorkflowEdge[]>();
  private entryNodeId?: string;
  private exitNodeIds: string[] = [];

  constructor(private workflowId: string) {
    this.logger.debug(`WorkflowGraphBuilder created for ${workflowId}`);
  }

  /**
   * Add an agent node to the workflow.
   */
  addAgentNode(id: string, agentId: string): this {
    this.nodes.set(id, {
      id,
      type: 'agent',
      agentId,
      incomingEdges: [],
      outgoingEdges: [],
    });
    this.logger.debug(`Added agent node: ${id} -> ${agentId}`);
    return this;
  }

  /**
   * Add a function node to the workflow.
   */
  addFunctionNode(
    id: string,
    fn: (state: WorkflowState) => Promise<Partial<WorkflowState>>,
  ): this {
    this.nodes.set(id, {
      id,
      type: 'function',
      function: fn,
      incomingEdges: [],
      outgoingEdges: [],
    });
    this.logger.debug(`Added function node: ${id}`);
    return this;
  }

  /**
   * Add a router node to the workflow.
   */
  addRouterNode(
    id: string,
    router: (state: WorkflowState) => Promise<string>,
  ): this {
    this.nodes.set(id, {
      id,
      type: 'router',
      router,
      incomingEdges: [],
      outgoingEdges: [],
    });
    this.logger.debug(`Added router node: ${id}`);
    return this;
  }

  /**
   * Add an edge between two nodes.
   */
  addEdge(
    from: string,
    to: string,
    condition?: (state: WorkflowState) => boolean,
  ): this {
    const edge: WorkflowEdge = { from, to, condition };

    // Add edge to source node's outgoing edges
    const fromNode = this.nodes.get(from);
    if (fromNode) {
      fromNode.outgoingEdges.push(to);
    }

    // Add edge to target node's incoming edges
    const toNode = this.nodes.get(to);
    if (toNode) {
      toNode.incomingEdges.push(from);
    }

    // Add edge to edges map
    const edges = this.edges.get(from) || [];
    edges.push(edge);
    this.edges.set(from, edges);

    this.logger.debug(`Added edge: ${from} -> ${to}`);
    return this;
  }

  /**
   * Set the entry node for the workflow.
   */
  setEntryNode(id: string): this {
    this.entryNodeId = id;
    this.logger.debug(`Set entry node: ${id}`);
    return this;
  }

  /**
   * Add an exit node to the workflow.
   */
  addExitNode(id: string): this {
    this.exitNodeIds.push(id);
    this.logger.debug(`Added exit node: ${id}`);
    return this;
  }

  /**
   * Build the workflow graph.
   */
  build(): WorkflowGraph {
    if (!this.entryNodeId) {
      throw new Error('Entry node must be set before building workflow graph');
    }

    // Validate graph
    this.validateGraph();

    this.logger.log(`Workflow graph built: ${this.workflowId}`);

    return {
      nodes: this.nodes,
      edges: this.edges,
      entryNodeId: this.entryNodeId,
      exitNodeIds: this.exitNodeIds,
    };
  }

  /**
   * Validate the workflow graph.
   */
  private validateGraph(): void {
    // Check that entry node exists
    if (!this.entryNodeId || !this.nodes.has(this.entryNodeId)) {
      throw new Error(`Entry node ${this.entryNodeId} does not exist`);
    }

    // Check that all nodes have at least one incoming edge (except entry node)
    for (const [id, node] of this.nodes) {
      if (id !== this.entryNodeId && node.incomingEdges.length === 0) {
        this.logger.warn(`Node ${id} has no incoming edges`);
      }
    }

    // Check that exit nodes exist
    for (const exitId of this.exitNodeIds) {
      if (!this.nodes.has(exitId)) {
        throw new Error(`Exit node ${exitId} does not exist`);
      }
    }

    this.logger.debug('Workflow graph validation passed');
  }

  /**
   * Get all nodes in the workflow.
   */
  getNodes(): Map<string, WorkflowNode> {
    return this.nodes;
  }

  /**
   * Get all edges in the workflow.
   */
  getEdges(): Map<string, WorkflowEdge[]> {
    return this.edges;
  }

  /**
   * Get a specific node by ID.
   */
  getNode(id: string): WorkflowNode | undefined {
    return this.nodes.get(id);
  }

  /**
   * Get a specific edge by source and target.
   */
  getEdge(from: string, to: string): WorkflowEdge | undefined {
    const edges = this.edges.get(from);
    return edges?.find((e) => e.to === to);
  }
}
