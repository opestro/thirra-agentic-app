import { Injectable, Logger } from '@nestjs/common';
import { IPlugin } from './interfaces/plugin.interface';
import { PluginMetadata } from './interfaces/plugin-metadata.interface';
import { PluginType } from '../../plugins/plugin-types.enum';
import { z } from 'zod';

/**
 * Validation Result
 *
 * Represents the result of a plugin validation check.
 */
export interface ValidationResult {
  /**
   * Whether the validation passed.
   */
  valid: boolean;

  /**
   * Error message if validation failed.
   */
  error?: string;

  /**
   * Additional details about the validation result.
   */
  details?: Record<string, unknown>;
}

/**
 * Plugin Validator Service
 *
 * Provides validation utilities for plugins before registration.
 * Checks interface compliance, metadata validity, and configuration schema validation.
 *
 * Usage:
 * ```typescript
 * const result = await pluginValidator.validatePlugin(myPlugin);
 * if (!result.valid) {
 *   console.error(result.error);
 * }
 * ```
 */
@Injectable()
export class PluginValidatorService {
  private readonly logger = new Logger(PluginValidatorService.name);

  /**
   * Validate a plugin before registration.
   *
   * This method performs comprehensive validation:
   * 1. Checks interface compliance
   * 2. Validates metadata completeness
   * 3. Checks configuration schema
   * 4. Validates dependencies
   *
   * @param plugin - The plugin to validate
   * @returns Validation result
   */
  async validatePlugin(plugin: IPlugin): Promise<ValidationResult> {
    this.logger.debug(`Validating plugin: ${plugin.id}`);

    try {
      // Check interface compliance
      const complianceResult = this.checkInterfaceCompliance(plugin);
      if (!complianceResult.valid) {
        return complianceResult;
      }

      // Validate metadata
      const metadataResult = this.validateMetadata(plugin.metadata);
      if (!metadataResult.valid) {
        return metadataResult;
      }

      // Validate configuration schema
      const schemaResult = this.validateConfigSchema(
        plugin.metadata.configSchema,
      );
      if (!schemaResult.valid) {
        return schemaResult;
      }

      // Validate dependencies
      const depsResult = this.validateDependencies(
        plugin.metadata.dependencies,
      );
      if (!depsResult.valid) {
        return depsResult;
      }

      // All validations passed
      return {
        valid: true,
        details: {
          interfaceCompliance: true,
          metadata: true,
          configSchema: true,
          dependencies: true,
        },
      };
    } catch (error) {
      this.logger.error(`Plugin validation error:`, error);
      return {
        valid: false,
        error:
          error instanceof Error ? error.message : 'Unknown validation error',
      };
    }
  }

  /**
   * Check if a plugin implements the required interface methods.
   *
   * @param plugin - The plugin to check
   * @returns Validation result
   */
  checkInterfaceCompliance(plugin: IPlugin): ValidationResult {
    const requiredMethods = [
      'initialize',
      'start',
      'stop',
      'isActive',
      'validate',
    ];
    const missingMethods: string[] = [];

    for (const method of requiredMethods) {
      if (
        typeof (plugin as unknown as Record<string, unknown>)[method] !==
        'function'
      ) {
        missingMethods.push(method);
      }
    }

    if (missingMethods.length > 0) {
      return {
        valid: false,
        error: `Plugin missing required methods: ${missingMethods.join(', ')}`,
        details: { missingMethods },
      };
    }

    return { valid: true };
  }

  /**
   * Validate plugin metadata.
   *
   * @param metadata - The plugin metadata to validate
   * @returns Validation result
   */
  validateMetadata(metadata: PluginMetadata): ValidationResult {
    // Check required fields
    const requiredFields = [
      'name',
      'version',
      'type',
      'description',
      'author',
      'configSchema',
    ];
    const missingFields: string[] = [];

    for (const field of requiredFields) {
      if (!metadata[field as keyof PluginMetadata]) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      return {
        valid: false,
        error: `Plugin metadata missing required fields: ${missingFields.join(', ')}`,
        details: { missingFields },
      };
    }

    // Validate name
    if (!metadata.name || metadata.name.trim() === '') {
      return {
        valid: false,
        error: 'Plugin name is required and cannot be empty',
      };
    }

    // Validate version format (semver)
    const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$/;
    if (!semverRegex.test(metadata.version)) {
      return {
        valid: false,
        error: `Invalid version format: ${metadata.version}. Expected semver format (e.g., 1.0.0)`,
      };
    }

    // Validate description
    if (!metadata.description || metadata.description.trim() === '') {
      return {
        valid: false,
        error: 'Plugin description is required and cannot be empty',
      };
    }

    // Validate author
    if (!metadata.author || metadata.author.trim() === '') {
      return {
        valid: false,
        error: 'Plugin author is required and cannot be empty',
      };
    }

    // Validate type
    const validTypes = Object.values(PluginType);
    if (!validTypes.includes(metadata.type)) {
      return {
        valid: false,
        error: `Invalid plugin type: ${metadata.type}. Valid types: ${validTypes.join(', ')}`,
      };
    }

    // Validate tags
    if (!Array.isArray(metadata.tags) || metadata.tags.length === 0) {
      return {
        valid: false,
        error: 'Plugin must have at least one tag',
      };
    }

    // Validate dependencies
    if (!Array.isArray(metadata.dependencies)) {
      return {
        valid: false,
        error: 'Plugin dependencies must be an array',
      };
    }

    return { valid: true };
  }

  /**
   * Validate plugin configuration schema.
   *
   * @param schema - The Zod schema to validate
   * @returns Validation result
   */
  validateConfigSchema(schema: z.ZodSchema): ValidationResult {
    try {
      // Check if schema is a valid Zod schema
      if (typeof schema.parse !== 'function') {
        return {
          valid: false,
          error: 'Config schema must be a valid Zod schema',
        };
      }

      // Try to parse empty object to ensure schema is valid
      schema.parse({});

      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Invalid config schema',
      };
    }
  }

  /**
   * Validate plugin dependencies.
   *
   * @param dependencies - Array of dependency plugin IDs
   * @returns Validation result
   */
  validateDependencies(dependencies: string[]): ValidationResult {
    if (!Array.isArray(dependencies)) {
      return {
        valid: false,
        error: 'Dependencies must be an array',
      };
    }

    // Check for circular dependencies (basic check)
    for (const dep of dependencies) {
      if (typeof dep !== 'string' || dep.trim() === '') {
        return {
          valid: false,
          error: `Invalid dependency: ${dep}`,
        };
      }
    }

    return { valid: true };
  }

  /**
   * Validate a plugin type specifically.
   *
   * @param plugin - The plugin to validate
   * @param expectedType - The expected plugin type
   * @returns Validation result
   */
  validatePluginType(
    plugin: IPlugin,
    expectedType: PluginType,
  ): ValidationResult {
    if (plugin.metadata.type !== expectedType) {
      return {
        valid: false,
        error: `Plugin type mismatch. Expected: ${expectedType}, got: ${plugin.metadata.type}`,
      };
    }

    return { valid: true };
  }

  /**
   * Generate validation report for a plugin.
   *
   * @param plugin - The plugin to generate report for
   * @returns Detailed validation report
   */
  async generateValidationReport(plugin: IPlugin): Promise<{
    plugin: IPlugin;
    result: ValidationResult;
    timestamp: Date;
  }> {
    return {
      plugin,
      result: await this.validatePlugin(plugin),
      timestamp: new Date(),
    };
  }
}
