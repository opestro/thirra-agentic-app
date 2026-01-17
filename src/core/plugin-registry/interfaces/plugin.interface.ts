import { PluginMetadata } from './plugin-metadata.interface';

/**
 * Base interface that all plugins must implement.
 * Provides common lifecycle methods and metadata access.
 */
export interface IPlugin {
  /**
   * Unique identifier for the plugin instance.
   * Format: `<plugin-name>@<version>`
   */
  readonly id: string;

  /**
   * Plugin metadata including name, version, type, and configuration schema.
   */
  readonly metadata: PluginMetadata;

  /**
   * Initialize the plugin with provided configuration.
   * Called once when the plugin is first registered.
   *
   * @param config - Plugin-specific configuration object
   * @throws Error if initialization fails
   */
  initialize(config?: Record<string, unknown>): Promise<void>;

  /**
   * Start the plugin and prepare it for use.
   * Called after initialization and before the plugin is used.
   *
   * @throws Error if startup fails
   */
  start(): Promise<void>;

  /**
   * Stop the plugin and release resources.
   * Called when the plugin is being disabled or the application is shutting down.
   *
   * @throws Error if shutdown fails
   */
  stop(): Promise<void>;

  /**
   * Check if the plugin is currently active and ready to handle requests.
   *
   * @returns true if the plugin is active, false otherwise
   */
  isActive(): boolean;

  /**
   * Validate the plugin's current state.
   * Used for health checks and diagnostics.
   *
   * @returns true if the plugin is in a valid state, false otherwise
   */
  validate(): Promise<boolean>;
}
