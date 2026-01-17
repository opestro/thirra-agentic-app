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
 * Echo Tool Plugin
 *
 * Returns the input data as-is. Useful for testing and debugging.
 * Simple example of a tool plugin implementation.
 *
 * Usage:
 * ```typescript
 * const result = await echo.execute({
 *   message: 'Hello, World!',
 *   repeat: 3,
 * });
 * // result: { success: true, result: 'Hello, World! Hello, World! Hello, World!' }
 * ```
 */
@Injectable()
export class EchoTool implements IToolPlugin {
  private readonly logger = new Logger(EchoTool.name);

  readonly id = 'echo@1.0.0';

  readonly metadata: PluginMetadata = {
    name: 'Echo',
    version: '1.0.0',
    type: PluginType.TOOL,
    description:
      'Returns the input message, optionally repeated multiple times. Useful for testing.',
    author: 'Platform Team',
    tags: ['testing', 'debug', 'echo'],
    configSchema: z.object({}),
    dependencies: [],
    status: PluginStatus.ACTIVE,
  };

  readonly inputSchema = z
    .object({
      message: z.string({
        message: 'Message must be a string',
      }),
      repeat: z
        .number({
          message: 'Repeat count must be a number',
        })
        .int()
        .min(1, {
          message: 'Repeat count must be at least 1',
        })
        .max(100, {
          message: 'Repeat count must be at most 100',
        })
        .optional()
        .default(1),
      separator: z
        .string({
          message: 'Separator must be a string',
        })
        .optional()
        .default(' '),
    })
    .strict();

  // eslint-disable-next-line @typescript-eslint/require-await, @typescript-eslint/no-unused-vars
  async initialize(_config?: Record<string, unknown>): Promise<void> {
    this.logger.log('Echo tool initialized');
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async start(): Promise<void> {
    this.logger.log('Echo tool started');
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async stop(): Promise<void> {
    this.logger.log('Echo tool stopped');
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
      const validated = input as {
        message: string;
        repeat?: number;
        separator?: string;
      };

      const { message, repeat = 1, separator = ' ' } = validated;

      // Repeat the message the specified number of times
      const result = Array(repeat).fill(message).join(separator);

      this.logger.debug(`Echo: ${result}`);

      return {
        success: true,
        result,
      };
    } catch (error) {
      this.logger.error('Echo execution error:', error);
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
        description: 'Echo a message once',
        input: {
          message: 'Hello, World!',
        },
      },
      {
        description: 'Echo a message three times with space separator',
        input: {
          message: 'Testing',
          repeat: 3,
          separator: ' ',
        },
      },
      {
        description: 'Echo a message five times with comma separator',
        input: {
          message: 'Repeat me',
          repeat: 5,
          separator: ', ',
        },
      },
    ];
  }
}
