import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { IPlugin } from '../../core/plugin-registry/interfaces/plugin.interface';
import {
  PluginMetadata,
  PluginStatus,
} from '../../core/plugin-registry/interfaces/plugin-metadata.interface';
import { PluginType } from '../plugin-types.enum';
import {
  IToolPlugin,
  ToolExecutionResult,
} from '../tools/interfaces/tool-plugin.interface';

/**
 * Tool Plugin Template
 *
 * This template provides a starting point for creating new tool plugins.
 * Copy this file and customize it for your specific tool.
 *
 * Usage:
 * 1. Replace 'MyToolPlugin' with your tool name
 * 2. Update the id and metadata (name, version, description, author)
 * 3. Define your input schema using Zod
 * 4. Implement the execute method
 * 5. Register your plugin in the plugin registry
 *
 * Example:
 * ```typescript
 * const myTool = new MyToolPlugin();
 * await pluginRegistryService.register(myTool);
 * ```
 */
@Injectable()
export class MyToolPlugin implements IToolPlugin {
  readonly id: string;

  readonly metadata: PluginMetadata;

  /**
   * Input schema for validation.
   * Define the expected input structure using Zod.
   */
  readonly inputSchema: z.ZodSchema;

  constructor() {
    this.id = 'my-tool@1.0.0';
    this.metadata = {
      name: 'My Tool',
      version: '1.0.0',
      type: PluginType.TOOL,
      description: 'A description of what this tool does',
      author: 'Your Name',
      tags: ['tool', 'custom'],
      configSchema: z.object({}),
      dependencies: [],
      status: PluginStatus.ACTIVE,
    };

    // Define your input schema here
    this.inputSchema = z.object({
      // Define your input fields
      // Example:
      // value: z.number().describe('A numeric value'),
      // options: z.array(z.string()).optional().describe('Optional array of strings'),
    });
  }

  /**
   * Initialize the plugin with optional configuration.
   *
   * @param config - Optional configuration object
   */
  async initialize(config?: Record<string, unknown>): Promise<void> {
    // Perform any initialization logic here
    // e.g., connect to external services, load resources, etc.
  }

  /**
   * Start the plugin.
   */
  async start(): Promise<void> {
    // Perform any startup logic here
  }

  /**
   * Stop the plugin.
   */
  async stop(): Promise<void> {
    // Perform any cleanup logic here
    // e.g., close connections, release resources, etc.
  }

  /**
   * Check if the plugin is active.
   *
   * @returns true if active, false otherwise
   */
  isActive(): boolean {
    return this.metadata.status === PluginStatus.ACTIVE;
  }

  /**
   * Validate the plugin configuration.
   *
   * @returns true if valid, false otherwise
   */
  async validate(): Promise<boolean> {
    // Perform validation logic here
    // e.g., check required configuration, test connections, etc.
    return true;
  }

  /**
   * Execute the tool with the given input.
   *
   * This is where your tool's main logic goes.
   * The input will be validated against inputSchema before this method is called.
   *
   * @param input - Validated input object
   * @returns Tool execution result
   */
  async execute(input: unknown): Promise<ToolExecutionResult> {
    try {
      // Validate input
      const validated = this.inputSchema.parse(input);

      // Your tool logic goes here
      // Example:
      // const result = performCalculation(validated.value);
      // return { success: true, result };

      return {
        success: true,
        result: 'Tool executed successfully',
        metadata: {
          executionTime: Date.now(),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Optional: Get a description of the tool.
   *
   * @returns Human-readable description
   */
  getDescription(): string {
    return this.metadata.description;
  }

  /**
   * Optional: Get examples of tool usage.
   *
   * @returns Array of example inputs with descriptions
   */
  getExamples(): Array<{
    description: string;
    input: Record<string, unknown>;
  }> {
    return [
      {
        description: 'Example usage',
        input: {},
      },
    ];
  }
}
