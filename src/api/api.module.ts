import { Module } from '@nestjs/common';
import { PluginsController } from './controllers/plugins.controller';
import { AgentsController } from './controllers/agents.controller';
import { WorkflowsController } from './controllers/workflows.controller';
import { CoreModule } from '../core/core.module';

/**
 * API Module
 *
 * Exposes REST endpoints for agents, workflows, and plugins.
 * Provides HTTP interface for the agentic plugin infrastructure.
 */
@Module({
  imports: [CoreModule],
  controllers: [PluginsController, AgentsController, WorkflowsController],
  exports: [],
})
export class ApiModule {}
