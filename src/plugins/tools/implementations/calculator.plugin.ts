import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import {
  IToolPlugin,
  ToolExecutionResult,
} from '../interfaces/tool-plugin.interface';
import {
  PluginMetadata,
  PluginStatus,
} from '../../../core/plugin-registry/interfaces/plugin-metadata.interface';
import { PluginType } from '../../plugin-types.enum';

/**
 * Calculator Tool Plugin
 *
 * Provides basic arithmetic operations (add, subtract, multiply, divide).
 * Example tool plugin demonstrating the IToolPlugin interface.
 *
 * Operations:
 * - add: a + b
 * - subtract: a - b
 * - multiply: a * b
 * - divide: a / b (with division by zero check)
 *
 * Usage:
 * ```typescript
 * const result = await calculator.execute({
 *   operation: 'add',
 *   a: 5,
 *   b: 3,
 * });
 * // result: { success: true, result: 8 }
 * ```
 */
@Injectable()
export class CalculatorTool implements IToolPlugin {
  private readonly logger = new Logger(CalculatorTool.name);

  readonly id = 'calculator@1.0.0';

  readonly metadata: PluginMetadata = {
    name: 'Calculator',
    version: '1.0.0',
    type: PluginType.TOOL,
    description:
      'Performs basic arithmetic operations: add, subtract, multiply, divide',
    author: 'Platform Team',
    tags: ['math', 'calculator', 'arithmetic'],
    configSchema: z.object({}),
    dependencies: [],
    status: PluginStatus.ACTIVE,
  };

  readonly inputSchema = z
    .object({
      operation: z.enum(['add', 'subtract', 'multiply', 'divide'], {
        message: 'Operation must be one of: add, subtract, multiply, divide',
      }),
      a: z.number({
        message: 'First operand (a) must be a number',
      }),
      b: z.number({
        message: 'Second operand (b) must be a number',
      }),
    })
    .strict();

  // eslint-disable-next-line @typescript-eslint/require-await, @typescript-eslint/no-unused-vars
  async initialize(_config?: Record<string, unknown>): Promise<void> {
    this.logger.log('Calculator tool initialized');
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async start(): Promise<void> {
    this.logger.log('Calculator tool started');
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async stop(): Promise<void> {
    this.logger.log('Calculator tool stopped');
  }

  isActive(): boolean {
    return this.metadata.status === PluginStatus.ACTIVE;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async validate(): Promise<boolean> {
    return true;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async execute(input: unknown): Promise<ToolExecutionResult> {
    try {
      // Input is already validated by ToolExecutorService
      const validated = input as { operation: string; a: number; b: number };

      const { operation, a, b } = validated;

      let result: number;

      switch (operation) {
        case 'add':
          result = a + b;
          break;
        case 'subtract':
          result = a - b;
          break;
        case 'multiply':
          result = a * b;
          break;
        case 'divide':
          if (b === 0) {
            return {
              success: false,
              error: 'Division by zero is not allowed',
            };
          }
          result = a / b;
          break;
        default:
          return {
            success: false,
            error: `Unknown operation: ${operation}`,
          };
      }

      // Round to 10 decimal places to avoid floating point issues
      const roundedResult = Math.round(result * 10 ** 10) / 10 ** 10;

      this.logger.debug(
        `Calculator: ${a} ${operation} ${b} = ${roundedResult}`,
      );

      return {
        success: true,
        result: roundedResult,
      };
    } catch (error) {
      this.logger.error('Calculator execution error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  getDescription(): string {
    return this.metadata.description;
  }

  getExamples(): Array<{
    description: string;
    input: Record<string, unknown>;
  }> {
    return [
      {
        description: 'Add two numbers',
        input: {
          operation: 'add',
          a: 5,
          b: 3,
        },
      },
      {
        description: 'Subtract two numbers',
        input: {
          operation: 'subtract',
          a: 10,
          b: 4,
        },
      },
      {
        description: 'Multiply two numbers',
        input: {
          operation: 'multiply',
          a: 6,
          b: 7,
        },
      },
      {
        description: 'Divide two numbers',
        input: {
          operation: 'divide',
          a: 20,
          b: 4,
        },
      },
    ];
  }
}
