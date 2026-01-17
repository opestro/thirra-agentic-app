import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  Sse,
  MessageEvent,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { WorkflowService } from '../../core/workflow/workflow.service';
import { CreateWorkflowDto } from '../dto/create-workflow.dto';

/**
 * Workflows Controller
 *
 * Exposes REST endpoints for workflow management and execution.
 * Provides operations for creating, listing, executing workflows with streaming support.
 */
@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowService: WorkflowService) {}

  /**
   * Get all registered workflows.
   *
   * @returns Array of all workflows
   */
  @Get()
  findAll() {
    const workflows = this.workflowService.listWorkflows();
    return {
      success: true,
      count: workflows.length,
      data: workflows.map((workflow) => ({
        id: workflow.entryNodeId,
        entryNodeId: workflow.entryNodeId,
        exitNodeIds: workflow.exitNodeIds,
        nodeCount: workflow.nodes.size,
        nodes: Array.from(workflow.nodes.values()).map((node) => ({
          id: node.id,
          type: node.type,
          agentId: node.agentId,
          incomingEdges: node.incomingEdges,
          outgoingEdges: node.outgoingEdges,
        })),
      })),
    };
  }

  /**
   * Get a specific workflow by ID.
   *
   * @param id - Workflow ID (entry node ID)
   * @returns Workflow details
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    const workflow = this.workflowService.getWorkflow(id);

    if (!workflow) {
      return {
        success: false,
        error: `Workflow not found: ${id}`,
      };
    }

    return {
      success: true,
      data: {
        id: workflow.entryNodeId,
        entryNodeId: workflow.entryNodeId,
        exitNodeIds: workflow.exitNodeIds,
        nodes: Array.from(workflow.nodes.values()).map((node) => ({
          id: node.id,
          type: node.type,
          agentId: node.agentId,
          incomingEdges: node.incomingEdges,
          outgoingEdges: node.outgoingEdges,
        })),
      },
    };
  }

  /**
   * Create a new workflow.
   *
   * @param dto - Create workflow DTO
   * @returns Created workflow details
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateWorkflowDto) {
    // Create workflow graph from DTO
    const nodes = new Map(
      dto.nodes.map((node) => [
        node.id,
        {
          id: node.id,
          type: node.type,
          agentId: node.agentId,
          incomingEdges: [],
          outgoingEdges: node.nextNodeIds || [],
        },
      ]),
    );

    // Create edges from nextNodeIds
    const edges = new Map<string, Array<{ from: string; to: string }>>();
    for (const node of dto.nodes) {
      if (node.nextNodeIds) {
        for (const nextNodeId of node.nextNodeIds) {
          const nodeEdges = edges.get(node.id) || [];
          nodeEdges.push({ from: node.id, to: nextNodeId });
          edges.set(node.id, nodeEdges);
        }
      }
    }

    const graph = {
      entryNodeId: dto.entryNodeId,
      exitNodeIds: dto.exitNodeIds,
      nodes,
      edges,
    };

    this.workflowService.registerWorkflow(graph);

    return {
      success: true,
      message: 'Workflow created successfully',
      data: {
        id: dto.id,
        name: dto.name,
        description: dto.description,
        entryNodeId: dto.entryNodeId,
        exitNodeIds: dto.exitNodeIds,
        nodeCount: dto.nodes.length,
      },
    };
  }

  /**
   * Delete a workflow.
   *
   * @param id - Workflow ID
   * @returns Success response
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  delete(@Param('id') id: string) {
    const deleted = this.workflowService.unregisterWorkflow(id);

    if (!deleted) {
      return {
        success: false,
        error: `Workflow not found: ${id}`,
      };
    }

    return {
      success: true,
      message: `Workflow ${id} deleted successfully`,
    };
  }

  /**
   * Execute a workflow with a user input.
   *
   * @param id - Workflow ID
   * @param body - Request body with input and sessionId
   * @returns Workflow execution result
   */
  @Post(':id/execute')
  @HttpCode(HttpStatus.OK)
  async execute(
    @Param('id') id: string,
    @Body() body: { input: string; sessionId: string; userId?: string },
  ) {
    const result = await this.workflowService.executeWorkflow(
      id,
      body.input,
      body.sessionId,
      body.userId,
    );

    return {
      success: result.success,
      output: result.output,
      error: result.error,
      metadata: result.metadata,
    };
  }

  /**
   * Execute a workflow with streaming response using Server-Sent Events (SSE).
   *
   * @param id - Workflow ID
   * @param body - Request body with input and sessionId
   * @returns Observable of message events
   */
  @Sse(':id/stream')
  executeStream(
    @Param('id') id: string,
    @Body() body: { input: string; sessionId: string; userId?: string },
  ): Observable<MessageEvent> {
    return new Observable<MessageEvent>((subscriber) => {
      this.workflowService
        .executeWorkflowStream(
          id,
          body.input,
          body.sessionId,
          (chunk, done) => {
            subscriber.next({
              data: {
                chunk,
                done,
                workflowId: id,
              },
            });

            if (done) {
              subscriber.complete();
            }
          },
          body.userId,
        )
        .catch((error) => {
          subscriber.error(error);
        });
    });
  }

  /**
   * Enable debug mode for workflow execution.
   *
   * @returns Success response
   */
  @Post('debug/enable')
  @HttpCode(HttpStatus.OK)
  enableDebug() {
    this.workflowService.enableDebugMode();
    return {
      success: true,
      message: 'Debug mode enabled',
    };
  }

  /**
   * Disable debug mode for workflow execution.
   *
   * @returns Success response
   */
  @Post('debug/disable')
  @HttpCode(HttpStatus.OK)
  disableDebug() {
    this.workflowService.disableDebugMode();
    return {
      success: true,
      message: 'Debug mode disabled',
    };
  }
}
