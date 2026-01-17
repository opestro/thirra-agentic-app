import { Module } from '@nestjs/common';
import { AgentService } from './agent.service';

/**
 * Agent Module
 *
 * This module manages AI agents.
 * Provides:
 * - Agent execution engine
 * - Plugin integration (LLM, Tools, Memory, RAG)
 * - Agent lifecycle management
 *
 * This module is exported to allow other modules to access agent capabilities.
 */
@Module({
  providers: [AgentService],
  exports: [AgentService],
})
export class AgentModule {}
