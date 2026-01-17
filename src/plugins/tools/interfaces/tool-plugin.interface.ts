import { IPlugin } from '../../../core/plugin-registry/interfaces/plugin.interface';
import { z } from 'zod';

/**
 * Result of a tool execution.
 * Provides structured output from tool operations.
 */
export interface ToolExecutionResult {
  /**
   * Whether the tool execution was successful.
   */
  success: boolean;

  /**
   * The result data from the tool execution.
   * Can be any JSON-serializable value.
   */
  result?: unknown;

  /**
   * Error message if execution failed.
   */
  error?: string;

  /**
   * Additional metadata about the execution.
   */
  metadata?: {
    /**
     * Execution time in milliseconds.
     */
    executionTime?: number;

    /**
     * Additional context or debugging information.
     */
    context?: Record<string, unknown>;
  };
}

/**
 * Tool Plugin Interface
 *
 * Defines the contract for tool plugins that agents can invoke.
 * Tool plugins provide executable functions with input validation.
 *
 * Implementing classes must:
 * 1. Extend this interface
 * 2. Provide a Zod schema for input validation
 * 3. Implement the execute method
 * 4. Provide metadata describing the tool's purpose and usage
 *
 * Example:
 * ```typescript
 * class CalculatorTool implements IToolPlugin {
 *   readonly id = 'calculator@1.0.0';
 *   readonly metadata = {
 *     name: 'Calculator',
 *     version: '1.0.0',
 *     type: PluginType.TOOL,
 *     description: 'Performs basic arithmetic operations',
 *     author: 'Platform Team',
 *     tags: ['math', 'calculator'],
 *     configSchema: z.object({}),
 *     dependencies: [],
 *   };
 *   readonly inputSchema = z.object({
 *     operation: z.enum(['add', 'subtract', 'multiply', 'divide']),
 *     a: z.number(),
 *     b: z.number(),
 *   });
 *
 *   async execute(input: unknown): Promise<ToolExecutionResult> {
 *     const validated = this.inputSchema.parse(input);
 *     // ... implementation
 *   }
 * }
 * ```
 */
export interface IToolPlugin extends IPlugin {
  /**
   * Zod schema for validating tool inputs.
   * This schema is used to validate inputs before execution.
   *
   * Example:
   * ```typescript
   * inputSchema = z.object({
   *   query: z.string().min(1),
   *   maxResults: z.number().min(1).max(100).optional(),
   * });
   * ```
   */
  readonly inputSchema: z.ZodSchema;

  /**
   * Execute the tool with the provided input.
   *
   * This method:
   * 1. Receives validated input (or raw input if validation happens elsewhere)
   * 2. Performs the tool's operation
   * 3. Returns a structured result
   *
   * @param input - The input data (should be validated against inputSchema)
   * @returns Tool execution result with success status and data
   * @throws Error if execution fails (will be caught and wrapped in result)
   */
  execute(input: unknown): Promise<ToolExecutionResult>;

  /**
   * Optional: Get a description of the tool's purpose.
   * This can be used for auto-documentation and agent understanding.
   *
   * @returns A human-readable description of what the tool does
   */
  getDescription?(): string;

  /**
   * Optional: Get examples of tool usage.
   * Helps agents understand how to use the tool effectively.
   *
   * @returns Array of example inputs with descriptions
   */
  getExamples?(): Array<{
    description: string;
    input: Record<string, unknown>;
  }>;
}
