import { Module } from '@nestjs/common';
import { ToolExecutorService } from './tool-executor.service';

/**
 * Tools Module
 *
 * This module manages tool plugins and their execution.
 * Provides:
 * - Tool plugin registration and discovery
 * - Tool execution with validation
 * - Integration with the plugin registry
 *
 * Example tool plugins:
 * - Calculator: Basic arithmetic operations
 * - Echo: Returns input as-is (for testing)
 * - Web Search: Search the internet (future)
 * - Code Execution: Run code safely (future)
 *
 * This module is exported to allow other modules to access tool execution capabilities.
 */
@Module({
  providers: [ToolExecutorService],
  exports: [ToolExecutorService],
})
export class ToolsModule {}
