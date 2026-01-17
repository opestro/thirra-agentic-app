import { Module } from '@nestjs/common';
import { PluginRegistryModule } from './plugin-registry/plugin-registry.module';

/**
 * Core module for the AI Agentic Plugin Infrastructure.
 * This module provides the foundational infrastructure for plugin management,
 * agent orchestration, and workflow execution.
 *
 * This module will be extended in future phases to include:
 * - PluginRegistryModule: For plugin discovery and lifecycle management
 * - AgentModule: For agent execution engine
 * - WorkflowModule: For multi-agent orchestration
 */
@Module({
  imports: [PluginRegistryModule],
  providers: [],
  exports: [PluginRegistryModule],
})
export class CoreModule {}
