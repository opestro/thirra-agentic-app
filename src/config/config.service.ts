import { Injectable, Logger } from '@nestjs/common';

/**
 * Application configuration interface.
 */
export interface AppConfig {
  /**
   * Node environment (development, production, test).
   */
  nodeEnv: string;

  /**
   * Port number for the application.
   */
  port: number;

  /**
   * OpenAI API key for LLM plugin.
   */
  openaiApiKey?: string;

  /**
   * OpenAI API base URL (optional).
   */
  openaiApiBase?: string;

  /**
   * OpenAI organization ID (optional).
   */
  openaiOrgId?: string;

  /**
   * Development mode flag.
   */
  isDevelopment: boolean;

  /**
   * Log level (debug, info, warn, error).
   */
  logLevel: string;
}

/**
 * Config Service
 *
 * Provides application configuration from environment variables.
 * Manages LLM API keys and other runtime configuration.
 *
 * Usage:
 * ```typescript
 * @Injectable()
 * class MyService {
 *   constructor(private readonly config: ConfigService) {}
 *
 *   async doSomething() {
 *     if (this.config.isDevelopment) {
 *       // Development-specific behavior
 *     }
 *   }
 * }
 * ```
 */
@Injectable()
export class ConfigService {
  private readonly logger = new Logger(ConfigService.name);

  private readonly config: AppConfig;

  constructor() {
    this.config = this.loadConfig();
    this.logger.log('Configuration loaded', {
      nodeEnv: this.config.nodeEnv,
      port: this.config.port,
      isDevelopment: this.config.isDevelopment,
    });
  }

  /**
   * Load configuration from environment variables.
   *
   * @returns Application configuration object
   */
  private loadConfig(): AppConfig {
    return {
      nodeEnv: process.env.NODE_ENV || 'development',
      port: parseInt(process.env.PORT || '3000', 10),
      openaiApiKey: process.env.OPENAI_API_KEY,
      openaiApiBase: process.env.OPENAI_API_BASE_URL,
      openaiOrgId: process.env.OPENAI_ORG_ID,
      isDevelopment:
        process.env.NODE_ENV === 'development' ||
        process.env.DEV_MODE === 'true',
      logLevel: process.env.LOG_LEVEL || 'info',
    };
  }

  /**
   * Get the application configuration.
   *
   * @returns Application configuration object
   */
  getConfig(): AppConfig {
    return this.config;
  }

  /**
   * Get a specific configuration value.
   *
   * @param key - Configuration key
   * @returns Configuration value or undefined
   */
  get<K extends keyof AppConfig>(key: K): AppConfig[K] | undefined {
    return this.config[key];
  }

  /**
   * Check if the application is running in development mode.
   *
   * @returns true if development mode, false otherwise
   */
  isDev(): boolean {
    return this.config.isDevelopment;
  }

  /**
   * Check if the application is running in production mode.
   *
   * @returns true if production mode, false otherwise
   */
  isProd(): boolean {
    return this.config.nodeEnv === 'production';
  }

  /**
   * Get OpenAI API configuration.
   *
   * @returns OpenAI API configuration
   */
  getOpenAIConfig():
    | {
        apiKey: string;
        apiBase?: string;
        orgId?: string;
      }
    | undefined {
    if (!this.config.openaiApiKey) {
      return undefined;
    }

    return {
      apiKey: this.config.openaiApiKey,
      apiBase: this.config.openaiApiBase,
      orgId: this.config.openaiOrgId,
    };
  }
}
