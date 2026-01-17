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
import { AgentService } from '../../core/agent/agent.service';
import type { AgentConfig } from '../../core/agent/interfaces/agent.interface';
import { InvokeAgentDto } from '../dto/invoke-agent.dto';

/**
 * Agents Controller
 *
 * Exposes REST endpoints for agent management and execution.
 * Provides operations for creating, listing, invoking agents with streaming support.
 */
@Controller('agents')
export class AgentsController {
  constructor(private readonly agentService: AgentService) {}

  /**
   * Get all registered agents.
   *
   * @returns Array of all agents
   */
  @Get()
  findAll() {
    const agents = this.agentService.listAgents();
    return {
      success: true,
      count: agents.length,
      data: agents.map((agent) => ({
        id: agent.id,
        name: agent.metadata.name,
        type: agent.metadata.type,
        description: agent.metadata.description,
        config: agent.getConfig(),
        isActive: agent.isActive(),
      })),
    };
  }

  /**
   * Get a specific agent by ID.
   *
   * @param id - Agent ID
   * @returns Agent details
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    const agent = this.agentService.getAgent(id);

    if (!agent) {
      return {
        success: false,
        error: `Agent not found: ${id}`,
      };
    }

    return {
      success: true,
      data: {
        id: agent.id,
        name: agent.metadata.name,
        version: agent.metadata.version,
        type: agent.metadata.type,
        description: agent.metadata.description,
        author: agent.metadata.author,
        tags: agent.metadata.tags,
        config: agent.getConfig(),
        isActive: agent.isActive(),
        tools: agent.getTools().map((tool) => ({
          id: tool.id,
          name: tool.metadata.name,
          description: tool.metadata.description,
        })),
      },
    };
  }

  /**
   * Create a new agent.
   *
   * @param config - Agent configuration
   * @returns Created agent details
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() config: AgentConfig) {
    const agent = await this.agentService.createAgent(config);

    return {
      success: true,
      message: 'Agent created successfully',
      data: {
        id: agent.id,
        name: agent.metadata.name,
        type: agent.metadata.type,
        description: agent.metadata.description,
        config: agent.getConfig(),
      },
    };
  }

  /**
   * Delete an agent.
   *
   * @param id - Agent ID
   * @returns Success response
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  delete(@Param('id') id: string) {
    const deleted = this.agentService.deleteAgent(id);

    if (!deleted) {
      return {
        success: false,
        error: `Agent not found: ${id}`,
      };
    }

    return {
      success: true,
      message: `Agent ${id} deleted successfully`,
    };
  }

  /**
   * Invoke an agent with a user input.
   *
   * @param id - Agent ID
   * @param dto - Invoke agent DTO
   * @returns Agent execution result
   */
  @Post(':id/invoke')
  @HttpCode(HttpStatus.OK)
  async invoke(@Param('id') id: string, @Body() dto: InvokeAgentDto) {
    const result = await this.agentService.executeAgent(
      id,
      dto.input,
      dto.sessionId,
    );

    return {
      success: result.success,
      response: result.response,
      error: result.error,
      metadata: result.metadata,
    };
  }

  /**
   * Invoke an agent with streaming response using Server-Sent Events (SSE).
   *
   * @param id - Agent ID
   * @param dto - Invoke agent DTO
   * @returns Observable of message events
   */
  @Sse(':id/stream')
  invokeStream(
    @Param('id') id: string,
    @Body() dto: InvokeAgentDto,
  ): Observable<MessageEvent> {
    return new Observable<MessageEvent>((subscriber) => {
      this.agentService
        .executeAgentStream(id, dto.input, dto.sessionId, (chunk, done) => {
          subscriber.next({
            data: {
              chunk,
              done,
              agentId: id,
            },
          });

          if (done) {
            subscriber.complete();
          }
        })
        .catch((error) => {
          subscriber.error(error);
        });
    });
  }
}
