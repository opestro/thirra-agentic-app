import { Module } from '@nestjs/common';
import { OpenAIPlugin } from './implementations/openai.plugin';

/**
 * LLM Module
 *
 * This module manages LLM (Large Language Model) provider plugins.
 * Provides:
 * - LLM plugin registration and discovery
 * - Chat/completion capabilities
 * - Embedding generation for RAG
 *
 * Example LLM plugins:
 * - OpenAI: GPT models (gpt-4, gpt-3.5-turbo, etc.)
 * - Anthropic: Claude models (claude-3, claude-3.5, etc.)
 * - Google: PaLM models (future)
 * - Local: Local models (Ollama, llama.cpp) (future)
 *
 * This module is exported to allow other modules to access LLM capabilities.
 */
@Module({
  providers: [OpenAIPlugin],
  exports: [OpenAIPlugin],
})
export class LLMModule {}
