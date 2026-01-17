import { Module } from '@nestjs/common';
import { PluginRegistryModule } from './plugin-registry/plugin-registry.module';
import { ToolsModule } from '../plugins/tools/tools.module';
import { RAGModule } from '../plugins/rag/rag.module';
import { LLMModule } from '../plugins/llm/llm.module';
import { MemoryModule } from '../plugins/memory/memory.module';
import { AgentModule } from './agent/agent.module';
import { WorkflowModule } from './workflow/workflow.module';

/**
 * Development mode provider token.
 * Used to inject development mode into the application.
 */
export const DEV_MODE_TOKEN = 'DEV_MODE';

/**
 * Core module for AI Agentic Plugin Infrastructure.
 * This module provides the foundational infrastructure for plugin management,
 * agent orchestration, and workflow execution.
 *
 * This module will be extended in future phases to include:
 * - PluginRegistryModule: For plugin discovery and lifecycle management
 * - ToolsModule: For tool plugin management and execution
 * - RAGModule: For RAG plugin management and document search
 * - LLMModule: For LLM provider management and chat completions
 * - MemoryModule: For conversation history and session management
 * - AgentModule: For agent execution engine
 * - WorkflowModule: For multi-agent orchestration
 */
@Module({
  imports: [
    PluginRegistryModule,
    ToolsModule,
    RAGModule,
    LLMModule,
    MemoryModule,
    AgentModule,
    WorkflowModule,
  ],
  providers: [
    {
      provide: DEV_MODE_TOKEN,
      useValue:
        process.env.NODE_ENV === 'development' ||
        process.env.DEV_MODE === 'true',
    },
  ],
  exports: [
    PluginRegistryModule,
    ToolsModule,
    RAGModule,
    LLMModule,
    MemoryModule,
    AgentModule,
    WorkflowModule,
  ],
})
export class CoreModule {}
