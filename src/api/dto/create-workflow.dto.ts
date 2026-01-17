import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Workflow Node DTO
 *
 * Represents a node in the workflow graph.
 */
export class WorkflowNodeDto {
  /**
   * Unique identifier for the node.
   */
  @IsString()
  @IsNotEmpty()
  id: string;

  /**
   * Type of the node (agent, router, function).
   */
  @IsString()
  @IsNotEmpty()
  type: 'agent' | 'router' | 'function';

  /**
   * Agent ID if this is an agent node.
   */
  @IsString()
  @IsOptional()
  agentId?: string;

  /**
   * Next node IDs to route to.
   */
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  nextNodeIds?: string[];
}

/**
 * Create Workflow DTO
 *
 * Request body for creating a new workflow.
 */
export class CreateWorkflowDto {
  /**
   * Unique identifier for the workflow.
   */
  @IsString()
  @IsNotEmpty()
  id: string;

  /**
   * Name of the workflow.
   */
  @IsString()
  @IsNotEmpty()
  name: string;

  /**
   * Description of the workflow.
   */
  @IsString()
  @IsOptional()
  description?: string;

  /**
   * Entry node ID (starting point).
   */
  @IsString()
  @IsNotEmpty()
  entryNodeId: string;

  /**
   * Exit node IDs (end points).
   */
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  exitNodeIds: string[];

  /**
   * Nodes in the workflow graph.
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkflowNodeDto)
  nodes: WorkflowNodeDto[];
}
