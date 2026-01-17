import { Module, Global } from '@nestjs/common';
import { ConfigService } from './config.service';

/**
 * Configuration module for AI Agentic Plugin Infrastructure.
 * Provides environment-based configuration for the application.
 */
@Global()
@Module({
  providers: [ConfigService],
  exports: [ConfigService],
})
export class ConfigModule {}
