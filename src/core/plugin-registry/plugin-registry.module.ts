import { Module } from '@nestjs/common';
import { PluginRegistryService } from './plugin-registry.service';

/**
 * Plugin Registry Module
 *
 * This module manages the discovery, registration, and lifecycle of all plugins.
 * It provides a centralized registry for plugins of all types (tools, RAG, LLM, memory, orchestration).
 *
 * Features:
 * - Plugin registration and discovery
 * - Dependency resolution and ordering
 * - Plugin status management (enable/disable)
 * - Lifecycle management (initialize, start, stop)
 *
 * This module is exported to allow other modules to access the registry service.
 */
@Module({
  providers: [PluginRegistryService],
  exports: [PluginRegistryService],
})
export class PluginRegistryModule {}
