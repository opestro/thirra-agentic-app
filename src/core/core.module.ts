import { Module } from '@nestjs/common';
import { PluginRegistryModule } from './plugin-registry/plugin-registry.module';
import { ToolsModule } from '../plugins/tools/tools.module';
import { RAGModule } from '../plugins/rag/rag.module';
import { LLMModule } from '../plugins/llm/llm.module';

/**
 * Core module for the AI Agentic Plugin Infrastructure.
 * This module provides the foundational infrastructure for plugin management,
 * agent orchestration, and workflow execution.
 *
 * This module will be extended in future phases to include:
 * - PluginRegistryModule: For plugin discovery and lifecycle management
 * - ToolsModule: For tool plugin management and execution
 * - RAGModule: For RAG plugin management and document search
 * - LLMModule: For LLM provider management and chat completions
 * - AgentModule: For agent execution engine
 * - WorkflowModule: For multi-agent orchestration
 */
@Module({
  imports: [PluginRegistryModule, ToolsModule, RAGModule, LLMModule],
  providers: [],
  exports: [PluginRegistryModule, ToolsModule, RAGModule, LLMModule],
})
export class CoreModule {}
