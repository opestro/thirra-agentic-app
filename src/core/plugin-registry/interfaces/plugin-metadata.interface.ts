import { PluginType } from '../../../plugins/plugin-types.enum';
import { z } from 'zod';

/**
 * Plugin status indicating its current operational state.
 * Aligns with spec.md Plugin entity definition.
 */
export enum PluginStatus {
  /** Plugin is active and ready to handle requests */
  ACTIVE = 'ACTIVE',

  /** Plugin is temporarily disabled but can be re-enabled */
  DISABLED = 'DISABLED',

  /** Plugin is deprecated and should not be used for new integrations */
  DEPRECATED = 'DEPRECATED',
}

/**
 * Metadata structure for plugins.
 * Contains information about the plugin's identity, capabilities, and configuration requirements.
 */
export interface PluginMetadata {
  /**
   * Human-readable name of the plugin.
   * Should be short and descriptive (e.g., "Web Search Tool").
   */
  name: string;

  /**
   * Semantic version of the plugin.
   * Format: MAJOR.MINOR.PATCH (e.g., "1.0.0").
   */
  version: string;

  /**
   * Plugin type category.
   * Determines which interface the plugin must implement.
   */
  type: PluginType;

  /**
   * Detailed description of what the plugin does.
   * Should explain the plugin's purpose and key features.
   */
  description: string;

  /**
   * Name of the plugin author or organization.
   */
  author: string;

  /**
   * List of tags for categorization and search.
   * Examples: ["search", "web", "api"] or ["rag", "vector", "embedding"].
   */
  tags: string[];

  /**
   * Zod schema for validating plugin configuration.
   * Defines required and optional configuration parameters.
   */
  configSchema: z.ZodSchema;

  /**
   * List of plugin IDs that this plugin depends on.
   * The registry will ensure dependencies are loaded before this plugin.
   */
  dependencies: string[];

  /**
   * Current operational status of the plugin.
   * Managed by the plugin registry for runtime enable/disable functionality.
   * Defaults to ACTIVE when first registered.
   */
  status?: PluginStatus;

  /**
   * Documentation URL or reference.
   * Optional link to detailed documentation.
   */
  documentationUrl?: string;

  /**
   * Repository URL for the plugin source code.
   * Optional link to the plugin's source repository.
   */
  repositoryUrl?: string;
}
