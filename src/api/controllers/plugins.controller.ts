import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PluginRegistryService } from '../../core/plugin-registry/plugin-registry.service';
import { PluginType } from '../../plugins/plugin-types.enum';
import { PluginStatus } from '../../core/plugin-registry/interfaces/plugin-metadata.interface';

/**
 * Plugins Controller
 *
 * Exposes REST endpoints for plugin management.
 * Provides operations for listing, enabling, disabling, and managing plugins.
 */
@Controller('plugins')
export class PluginsController {
  constructor(private readonly pluginRegistryService: PluginRegistryService) {}

  /**
   * Get all registered plugins.
   *
   * @returns Array of all plugins
   */
  @Get()
  findAll() {
    const plugins = this.pluginRegistryService.list();
    return {
      success: true,
      count: plugins.length,
      data: plugins.map((plugin) => ({
        id: plugin.id,
        name: plugin.metadata.name,
        version: plugin.metadata.version,
        type: plugin.metadata.type,
        description: plugin.metadata.description,
        author: plugin.metadata.author,
        tags: plugin.metadata.tags,
        status: this.pluginRegistryService.getStatus(plugin.id),
      })),
    };
  }

  /**
   * Get plugins by type.
   *
   * @param type - Plugin type to filter by
   * @returns Array of plugins of the specified type
   */
  @Get('type/:type')
  findByType(@Param('type') type: PluginType) {
    const plugins = this.pluginRegistryService.listByType(type);
    return {
      success: true,
      count: plugins.length,
      type,
      data: plugins.map((plugin) => ({
        id: plugin.id,
        name: plugin.metadata.name,
        version: plugin.metadata.version,
        type: plugin.metadata.type,
        description: plugin.metadata.description,
        author: plugin.metadata.author,
        tags: plugin.metadata.tags,
        status: this.pluginRegistryService.getStatus(plugin.id),
      })),
    };
  }

  /**
   * Get a specific plugin by ID.
   *
   * @param id - Plugin ID
   * @returns Plugin details
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    const plugin = this.pluginRegistryService.get(id);
    const status = this.pluginRegistryService.getStatus(id);

    return {
      success: true,
      data: {
        id: plugin.id,
        name: plugin.metadata.name,
        version: plugin.metadata.version,
        type: plugin.metadata.type,
        description: plugin.metadata.description,
        author: plugin.metadata.author,
        tags: plugin.metadata.tags,
        status,
        dependencies: plugin.metadata.dependencies,
        isActive: plugin.isActive(),
      },
    };
  }

  /**
   * Enable a plugin.
   *
   * @param id - Plugin ID
   * @returns Success response
   */
  @Post(':id/enable')
  @HttpCode(HttpStatus.OK)
  async enable(@Param('id') id: string) {
    await this.pluginRegistryService.enable(id);
    return {
      success: true,
      message: `Plugin ${id} enabled successfully`,
      status: PluginStatus.ACTIVE,
    };
  }

  /**
   * Disable a plugin.
   *
   * @param id - Plugin ID
   * @returns Success response
   */
  @Post(':id/disable')
  @HttpCode(HttpStatus.OK)
  async disable(@Param('id') id: string) {
    await this.pluginRegistryService.disable(id);
    return {
      success: true,
      message: `Plugin ${id} disabled successfully`,
      status: PluginStatus.DISABLED,
    };
  }

  /**
   * Get all plugin statuses.
   *
   * @returns Map of plugin IDs to their statuses
   */
  @Get('status/all')
  getAllStatuses() {
    const statuses = this.pluginRegistryService.getAllStatuses();
    return {
      success: true,
      count: statuses.size,
      data: Object.fromEntries(statuses),
    };
  }
}
