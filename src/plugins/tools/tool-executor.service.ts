import { Injectable, Logger } from '@nestjs/common';
import { PluginRegistryService } from '../../core/plugin-registry/plugin-registry.service';
import {
  IToolPlugin,
  ToolExecutionResult,
} from './interfaces/tool-plugin.interface';
import { PluginType } from '../plugin-types.enum';

/**
 * Tool Executor Service
 *
 * Manages execution of tool plugins with input validation.
 * Provides a centralized interface for invoking tools.
 *
 * Key Features:
 * - Tool discovery and retrieval
 * - Input validation using Zod schemas
 * - Tool execution with error handling
 * - Execution logging and metrics
 *
 * This service is used by agents to invoke tools as part of their workflows.
 */
@Injectable()
export class ToolExecutorService {
  private readonly logger = new Logger(ToolExecutorService.name);

  constructor(private readonly pluginRegistry: PluginRegistryService) {}

  /**
   * Execute a tool plugin by ID with input validation.
   *
   * This method:
   * 1. Retrieves the tool plugin from the registry
   * 2. Validates the input against the tool's schema
   * 3. Executes the tool
   * 4. Returns the result with execution metadata
   *
   * @param toolId - The ID of the tool to execute (format: <name>@<version>)
   * @param input - The input data to pass to the tool
   * @returns Tool execution result with success status and data
   * @throws Error if tool is not found or validation fails
   */
  async executeTool(
    toolId: string,
    input: unknown,
  ): Promise<ToolExecutionResult> {
    const startTime = Date.now();

    try {
      // Get the tool plugin
      const tool = this.getToolPlugin(toolId);

      this.logger.debug(`Executing tool: ${toolId}`);

      // Validate input using the tool's schema
      const validatedInput = this.validateInput(tool, input);

      // Execute the tool
      const result = await tool.execute(validatedInput);

      const executionTime = Date.now() - startTime;

      // Add execution metadata if not present
      if (!result.metadata) {
        result.metadata = {};
      }
      result.metadata.executionTime = executionTime;

      if (result.success) {
        this.logger.log(
          `Tool ${toolId} executed successfully in ${executionTime}ms`,
        );
      } else {
        this.logger.warn(`Tool ${toolId} execution failed: ${result.error}`);
      }

      return result;
    } catch (error) {
      const executionTime = Date.now() - startTime;

      this.logger.error(`Error executing tool ${toolId}:`, error);

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: {
          executionTime,
          context: {
            toolId,
            input,
          },
        },
      };
    }
  }

  /**
   * Get a tool plugin by ID.
   *
   * @param toolId - The ID of the tool to retrieve
   * @returns The tool plugin instance
   * @throws Error if tool is not found or is not a tool type
   */
  private getToolPlugin(toolId: string): IToolPlugin {
    const plugin = this.pluginRegistry.get(toolId);

    // Verify it's a tool plugin
    if (plugin.metadata.type !== PluginType.TOOL) {
      throw new Error(`Plugin ${toolId} is not a tool plugin`);
    }

    return plugin as IToolPlugin;
  }

  /**
   * Validate input against a tool's schema.
   *
   * @param tool - The tool plugin with schema to validate against
   * @param input - The input data to validate
   * @returns The validated and parsed input
   * @throws Error if validation fails
   */
  private validateInput(tool: IToolPlugin, input: unknown): unknown {
    try {
      return tool.inputSchema.parse(input);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(
          `Input validation failed for tool ${tool.id}: ${error.message}`,
        );
      }
      throw new Error(
        `Input validation failed for tool ${tool.id}: Unknown error`,
      );
    }
  }

  /**
   * List all available tool plugins.
   *
   * @returns Array of all registered tool plugins
   */
  listTools(): IToolPlugin[] {
    return this.pluginRegistry.listByType(PluginType.TOOL) as IToolPlugin[];
  }

  /**
   * Get a tool plugin by ID without executing it.
   *
   * @param toolId - The ID of the tool to retrieve
   * @returns The tool plugin instance
   * @throws Error if tool is not found
   */
  getTool(toolId: string): IToolPlugin {
    return this.getToolPlugin(toolId);
  }

  /**
   * Check if a tool plugin exists.
   *
   * @param toolId - The ID of the tool to check
   * @returns true if the tool exists, false otherwise
   */
  hasTool(toolId: string): boolean {
    try {
      this.getToolPlugin(toolId);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get tool description for documentation.
   *
   * @param toolId - The ID of the tool
   * @returns Tool description or metadata description
   */
  getToolDescription(toolId: string): string {
    const tool = this.getToolPlugin(toolId);

    // Use custom description if available
    if (tool.getDescription) {
      return tool.getDescription();
    }

    // Fall back to metadata description
    return tool.metadata.description;
  }

  /**
   * Get tool usage examples.
   *
   * @param toolId - The ID of the tool
   * @returns Array of usage examples or empty array
   */
  getToolExamples(
    toolId: string,
  ): Array<{ description: string; input: Record<string, unknown> }> {
    const tool = this.getToolPlugin(toolId);

    // Use custom examples if available
    if (tool.getExamples) {
      return tool.getExamples();
    }

    return [];
  }
}
