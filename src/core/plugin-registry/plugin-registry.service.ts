import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { IPlugin } from './interfaces/plugin.interface';
import {
  PluginMetadata,
  PluginStatus,
} from './interfaces/plugin-metadata.interface';
import { PluginType } from '../../plugins/plugin-types.enum';

/**
 * Plugin Registry Service
 *
 * Manages the lifecycle, discovery, and registration of all plugins.
 * Provides centralized access to plugins and handles dependency resolution.
 *
 * Key Features:
 * - Plugin registration and discovery
 * - Dependency resolution and topological sorting
 * - Plugin status management (enable/disable)
 * - Lifecycle management (initialize, start, stop)
 * - Plugin querying and listing
 */
@Injectable()
export class PluginRegistryService implements OnModuleInit {
  private readonly logger = new Logger(PluginRegistryService.name);

  /**
   * Map of registered plugins by their ID.
   * Key: plugin ID (format: <name>@<version>)
   * Value: Plugin instance
   */
  private readonly plugins = new Map<string, IPlugin>();

  /**
   * Map of plugin IDs to their current status.
   * This allows status tracking without accessing the plugin instance directly.
   */
  private readonly pluginStatuses = new Map<string, PluginStatus>();

  onModuleInit() {
    this.logger.log('Plugin Registry Service initialized');
  }

  /**
   * Register a new plugin in the registry.
   *
   * This method:
   * 1. Validates the plugin's metadata
   * 2. Checks for duplicate registrations
   * 3. Resolves plugin dependencies
   * 4. Initializes and starts the plugin
   *
   * @param plugin - The plugin instance to register
   * @param config - Optional configuration for plugin initialization
   * @throws Error if plugin validation fails or dependency resolution fails
   */
  async register(
    plugin: IPlugin,
    config?: Record<string, unknown>,
  ): Promise<void> {
    const { id, metadata } = plugin;

    // Check for duplicate registration
    if (this.plugins.has(id)) {
      throw new Error(`Plugin ${id} is already registered`);
    }

    this.logger.log(`Registering plugin: ${id}`);

    try {
      // Validate plugin metadata
      this.validatePluginMetadata(metadata);

      // Resolve dependencies
      this.resolveDependencies(metadata.dependencies);

      // Store plugin
      this.plugins.set(id, plugin);
      this.pluginStatuses.set(id, PluginStatus.ACTIVE);

      // Initialize plugin
      await plugin.initialize(config);

      // Start plugin
      await plugin.start();

      this.logger.log(`Plugin ${id} registered successfully`);
    } catch (error) {
      // Clean up on failure
      this.plugins.delete(id);
      this.pluginStatuses.delete(id);
      throw error;
    }
  }

  /**
   * Unregister a plugin from the registry.
   *
   * This method:
   * 1. Stops the plugin
   * 2. Removes it from the registry
   * 3. Checks for dependent plugins that may become invalid
   *
   * @param pluginId - The ID of the plugin to unregister
   * @throws Error if plugin is not found or if other plugins depend on it
   */
  async unregister(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);

    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    // Check if other plugins depend on this one
    const dependents = this.findDependentPlugins(pluginId);
    if (dependents.length > 0) {
      throw new Error(
        `Cannot unregister plugin ${pluginId}. It is required by: ${dependents.join(', ')}`,
      );
    }

    this.logger.log(`Unregistering plugin: ${pluginId}`);

    try {
      // Stop plugin
      await plugin.stop();

      // Remove from registry
      this.plugins.delete(pluginId);
      this.pluginStatuses.delete(pluginId);

      this.logger.log(`Plugin ${pluginId} unregistered successfully`);
    } catch (error) {
      this.logger.error(`Error stopping plugin ${pluginId}:`, error);
      throw error;
    }
  }

  /**
   * Get a plugin by its ID.
   *
   * @param pluginId - The ID of the plugin to retrieve
   * @returns The plugin instance if found
   * @throws Error if plugin is not found
   */
  get(pluginId: string): IPlugin {
    const plugin = this.plugins.get(pluginId);

    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    return plugin;
  }

  /**
   * List all registered plugins.
   *
   * @returns Array of all registered plugin instances
   */
  list(): IPlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * List plugins by type.
   *
   * @param type - The plugin type to filter by
   * @returns Array of plugins of the specified type
   */
  listByType(type: PluginType): IPlugin[] {
    return this.list().filter((plugin) => plugin.metadata.type === type);
  }

  /**
   * Get the status of a plugin.
   *
   * @param pluginId - The ID of the plugin
   * @returns The plugin's current status
   * @throws Error if plugin is not found
   */
  getStatus(pluginId: string): PluginStatus {
    const status = this.pluginStatuses.get(pluginId);

    if (status === undefined) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    return status;
  }

  /**
   * Enable a plugin.
   *
   * This method:
   * 1. Changes the plugin status to ACTIVE
   * 2. Starts the plugin if it's not already running
   *
   * @param pluginId - The ID of the plugin to enable
   * @throws Error if plugin is not found or startup fails
   */
  async enable(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);

    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    const currentStatus = this.pluginStatuses.get(pluginId);

    if (currentStatus === PluginStatus.ACTIVE) {
      this.logger.warn(`Plugin ${pluginId} is already active`);
      return;
    }

    this.logger.log(`Enabling plugin: ${pluginId}`);

    try {
      // Start the plugin
      await plugin.start();

      // Update status
      this.pluginStatuses.set(pluginId, PluginStatus.ACTIVE);

      this.logger.log(`Plugin ${pluginId} enabled successfully`);
    } catch (error) {
      this.logger.error(`Error enabling plugin ${pluginId}:`, error);
      throw error;
    }
  }

  /**
   * Disable a plugin.
   *
   * This method:
   * 1. Changes the plugin status to DISABLED
   * 2. Stops the plugin
   *
   * @param pluginId - The ID of the plugin to disable
   * @throws Error if plugin is not found or shutdown fails
   */
  async disable(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);

    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    const currentStatus = this.pluginStatuses.get(pluginId);

    if (currentStatus === PluginStatus.DISABLED) {
      this.logger.warn(`Plugin ${pluginId} is already disabled`);
      return;
    }

    this.logger.log(`Disabling plugin: ${pluginId}`);

    try {
      // Stop the plugin
      await plugin.stop();

      // Update status
      this.pluginStatuses.set(pluginId, PluginStatus.DISABLED);

      this.logger.log(`Plugin ${pluginId} disabled successfully`);
    } catch (error) {
      this.logger.error(`Error disabling plugin ${pluginId}:`, error);
      throw error;
    }
  }

  /**
   * Validate a plugin's metadata.
   *
   * @param metadata - The plugin metadata to validate
   * @throws Error if validation fails
   */
  private validatePluginMetadata(metadata: PluginMetadata): void {
    if (!metadata.name || metadata.name.trim() === '') {
      throw new Error('Plugin name is required');
    }

    if (!metadata.version || metadata.version.trim() === '') {
      throw new Error('Plugin version is required');
    }

    if (!metadata.description || metadata.description.trim() === '') {
      throw new Error('Plugin description is required');
    }

    if (!metadata.author || metadata.author.trim() === '') {
      throw new Error('Plugin author is required');
    }

    if (!metadata.configSchema) {
      throw new Error('Plugin configSchema is required');
    }

    // Validate version format (semver)
    const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$/;
    if (!semverRegex.test(metadata.version)) {
      throw new Error(
        `Invalid version format: ${metadata.version}. Expected semver format (e.g., 1.0.0)`,
      );
    }
  }

  /**
   * Resolve plugin dependencies.
   *
   * This method:
   * 1. Checks if all dependencies are registered
   * 2. Ensures dependencies are in ACTIVE status
   * 3. Detects circular dependencies
   *
   * @param dependencies - Array of plugin IDs that are dependencies
   * @throws Error if dependencies are not met or circular dependencies exist
   */
  private resolveDependencies(dependencies: string[]): void {
    if (dependencies.length === 0) {
      return;
    }

    this.logger.debug(`Resolving dependencies: ${dependencies.join(', ')}`);

    for (const depId of dependencies) {
      // Check if dependency is registered
      const depPlugin = this.plugins.get(depId);
      if (!depPlugin) {
        throw new Error(`Dependency not found: ${depId}`);
      }

      // Check if dependency is active
      const depStatus = this.pluginStatuses.get(depId);
      if (depStatus !== PluginStatus.ACTIVE) {
        throw new Error(
          `Dependency ${depId} is not active (status: ${depStatus})`,
        );
      }

      // Check for circular dependencies
      if (this.hasCircularDependency(depId, dependencies)) {
        throw new Error(`Circular dependency detected involving ${depId}`);
      }
    }

    this.logger.debug('All dependencies resolved successfully');
  }

  /**
   * Find plugins that depend on a given plugin.
   *
   * @param pluginId - The plugin ID to check for dependents
   * @returns Array of plugin IDs that depend on the given plugin
   */
  private findDependentPlugins(pluginId: string): string[] {
    const dependents: string[] = [];

    for (const [id, plugin] of this.plugins.entries()) {
      if (plugin.metadata.dependencies.includes(pluginId)) {
        dependents.push(id);
      }
    }

    return dependents;
  }

  /**
   * Check for circular dependencies.
   *
   * @param pluginId - The plugin ID to check
   * @param dependencies - Array of dependencies to check against
   * @returns true if a circular dependency is detected
   */
  private hasCircularDependency(
    pluginId: string,
    dependencies: string[],
  ): boolean {
    const plugin = this.plugins.get(pluginId);

    if (!plugin) {
      return false;
    }

    // Check if the plugin depends on any of the given dependencies
    for (const dep of plugin.metadata.dependencies) {
      if (dependencies.includes(dep)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get a list of all plugin statuses.
   *
   * @returns Map of plugin IDs to their current status
   */
  getAllStatuses(): Map<string, PluginStatus> {
    return new Map(this.pluginStatuses);
  }

  /**
   * Check if a plugin is registered.
   *
   * @param pluginId - The ID of the plugin to check
   * @returns true if the plugin is registered, false otherwise
   */
  has(pluginId: string): boolean {
    return this.plugins.has(pluginId);
  }

  /**
   * Get the total count of registered plugins.
   *
   * @returns The number of registered plugins
   */
  count(): number {
    return this.plugins.size;
  }
}
