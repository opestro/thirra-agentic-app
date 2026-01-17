# Plugin Development Guide

This guide explains how to create and contribute plugins to the AI Agentic Plugin Infrastructure.

## Overview

The plugin system allows you to extend the platform with custom functionality including:

- **Tool Plugins**: Executable functions that agents can invoke
- **RAG Plugins**: Document ingestion and semantic search capabilities
- **LLM Plugins**: AI model providers for chat completions
- **Memory Plugins**: Conversation history and session persistence

## Quick Start

1. Copy a plugin template from `src/plugins/templates/`
2. Customize the plugin for your needs
3. Implement the required interface methods
4. Register the plugin using the Plugin Registry
5. Test your plugin

## Plugin Types

### Tool Plugins

Tool plugins provide executable functions that agents can invoke. They must implement the `IToolPlugin` interface.

**Template**: [`src/plugins/templates/tool.template.ts`](../src/plugins/templates/tool.template.ts)

**Key Methods**:

- `execute(input: unknown): Promise<ToolExecutionResult>` - Execute the tool
- `inputSchema: z.ZodSchema` - Define input validation schema
- `getExamples?()` - Provide usage examples for agents

**Example**:

```typescript
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { PluginType } from '../plugin-types.enum';
import {
  IToolPlugin,
  ToolExecutionResult,
} from '../tools/interfaces/tool-plugin.interface';
import {
  PluginMetadata,
  PluginStatus,
} from '../../core/plugin-registry/interfaces/plugin-metadata.interface';

@Injectable()
export class CalculatorTool implements IToolPlugin {
  readonly id = 'calculator@1.0.0';
  readonly metadata: PluginMetadata = {
    name: 'Calculator',
    version: '1.0.0',
    type: PluginType.TOOL,
    description: 'Performs basic arithmetic operations',
    author: 'Your Name',
    tags: ['math', 'calculator'],
    configSchema: z.object({}),
    dependencies: [],
    status: PluginStatus.ACTIVE,
  };

  readonly inputSchema = z.object({
    operation: z.enum(['add', 'subtract', 'multiply', 'divide']),
    a: z.number(),
    b: z.number(),
  });

  async execute(input: unknown): Promise<ToolExecutionResult> {
    const validated = this.inputSchema.parse(input) as Record<string, unknown>;
    const { operation, a, b } = validated;

    let result: number;
    switch (operation) {
      case 'add':
        result = a + b;
        break;
      case 'subtract':
        result = a - b;
        break;
      case 'multiply':
        result = a * b;
        break;
      case 'divide':
        result = a / b;
        break;
    }

    return {
      success: true,
      result,
      metadata: {
        operation,
        operands: [a, b],
      },
    };
  }

  async initialize(): Promise<void> {}
  async start(): Promise<void> {}
  async stop(): Promise<void> {}
  isActive(): boolean {
    return true;
  }
  async validate(): Promise<boolean> {
    return true;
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
        description: 'Add two numbers',
        input: { operation: 'add', a: 5, b: 3 },
      },
      {
        description: 'Multiply two numbers',
        input: { operation: 'multiply', a: 4, b: 7 },
      },
    ];
  }
}
```

### RAG Plugins

RAG plugins provide document ingestion and semantic search capabilities. They must implement the `IRAGPlugin` interface.

**Template**: [`src/plugins/templates/rag.template.ts`](../src/plugins/templates/rag.template.ts)

**Key Methods**:

- `ingest(document: DocumentInput): Promise<void>` - Ingest documents
- `search(queryEmbedding: number[], options?: SearchOptions): Promise<SearchResult[]>` - Search for relevant documents
- `getChunk(chunkId: string): DocumentChunk | undefined` - Retrieve a specific chunk
- `listChunks(): DocumentChunk[]` - List all chunks
- `deleteDocument(documentId: string): Promise<void>` - Delete a document
- `getStats(): Promise<RAGStats>` - Get RAG system statistics

**Example**:

```typescript
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { PluginType } from '../plugin-types.enum';
import {
  IRAGPlugin,
  DocumentChunk,
  SearchResult,
  RAGStats,
} from '../rag/interfaces/rag-plugin.interface';
import {
  PluginMetadata,
  PluginStatus,
} from '../../core/plugin-registry/interfaces/plugin-metadata.interface';

@Injectable()
export class InMemoryRAGPlugin implements IRAGPlugin {
  readonly id = 'in-memory-rag@1.0.0';
  readonly metadata: PluginMetadata = {
    name: 'In-Memory RAG',
    version: '1.0.0',
    type: PluginType.RAG,
    description: 'Simple in-memory RAG implementation',
    author: 'Platform Team',
    tags: ['rag', 'in-memory'],
    configSchema: z.object({}),
    dependencies: [],
    status: PluginStatus.ACTIVE,
  };

  private chunks = new Map<string, DocumentChunk>();

  async ingest(document: {
    id: string;
    content: string;
    title?: string;
  }): Promise<void> {
    const chunks = this.chunkDocument(document.content, 500, 50);
    for (const chunk of chunks) {
      chunk.metadata = {
        ...chunk.metadata,
        documentId: document.id,
        documentTitle: document.title,
      };
      this.chunks.set(chunk.id, chunk);
    }
  }

  async search(queryEmbedding: number[]): Promise<SearchResult[]> {
    // Simple mock search - implement real vector search
    const results: SearchResult[] = [];
    for (const [id, chunk] of this.chunks.entries()) {
      const score = Math.random();
      results.push({ chunk, score });
    }
    return results.sort((a, b) => b.score - a.score).slice(0, 5);
  }

  // ... implement other required methods
}
```

## Plugin Validation

Before registering your plugin, you can validate it using the Plugin Validator Service:

```typescript
import { PluginValidatorService } from './plugin-validator.service';

const validator = new PluginValidatorService();
const result = await validator.validatePlugin(myPlugin);

if (!result.valid) {
  console.error('Plugin validation failed:', result.error);
  throw new Error(result.error);
}
```

## Registration

Register your plugin using the Plugin Registry Service:

```typescript
import { PluginRegistryService } from './plugin-registry.service';

// Register your plugin
await pluginRegistryService.register(myPlugin);
```

## Configuration

Plugins can be configured during registration:

```typescript
await pluginRegistryService.register(myPlugin, {
  // Your plugin configuration
  apiKey: 'your-api-key',
  endpoint: 'https://api.example.com',
});
```

## Testing

Test your plugin using the test framework:

```bash
# Run unit tests
pnpm test

# Run e2e tests
pnpm test:e2e
```

## Best Practices

1. **Input Validation**: Always use Zod schemas for input validation
2. **Error Handling**: Return structured error results with clear messages
3. **Metadata**: Provide comprehensive metadata for discovery and documentation
4. **Dependencies**: Declare all dependencies for proper initialization order
5. **Examples**: Provide usage examples to help agents understand your tool
6. **Resource Management**: Properly initialize and cleanup resources in `start()` and `stop()`
7. **Logging**: Use the NestJS Logger for debugging and monitoring

## Advanced Topics

### Async Operations

All plugin operations should be async to avoid blocking:

```typescript
async execute(input: unknown): Promise<ToolExecutionResult> {
  // Your implementation
}
```

### Streaming

For LLM and RAG plugins, consider implementing streaming:

```typescript
async streamChat(messages: ChatMessage[], callback: (chunk: string) => void): Promise<void> {
  // Stream chunks as they arrive
}
```

### State Management

For stateful plugins, manage state carefully:

```typescript
private state = new Map<string, unknown>();

async start(): Promise<void> {
  // Initialize state
}

async stop(): Promise<void> {
  // Cleanup state
  this.state.clear();
}
```

## Troubleshooting

### Plugin Not Found

If your plugin isn't found after registration:

1. Check the plugin ID format (should be `name@version`)
2. Verify the plugin is properly exported
3. Check for TypeScript compilation errors

### Validation Errors

If validation fails:

1. Review the validation error message
2. Check metadata completeness
3. Verify required methods are implemented
4. Ensure Zod schema is valid

### Runtime Errors

If your plugin fails at runtime:

1. Check logs for error messages
2. Verify external dependencies (API keys, services)
3. Test with sample inputs
4. Enable debug mode for detailed logging

## Contributing

To contribute your plugin to the platform:

1. Fork the repository
2. Create a feature branch
3. Implement your plugin
4. Add tests
5. Update documentation
6. Submit a pull request

## Additional Resources

- [Plugin Interface Documentation](../src/core/plugin-registry/interfaces/plugin.interface.ts)
- [Tool Plugin Interface](../src/plugins/tools/interfaces/tool-plugin.interface.ts)
- [RAG Plugin Interface](../src/plugins/rag/interfaces/rag-plugin.interface.ts)
- [LLM Plugin Interface](../src/plugins/llm/interfaces/llm-plugin.interface.ts)
- [Memory Plugin Interface](../src/plugins/memory/interfaces/memory-plugin.interface.ts)
- [Plugin Registry Service](../src/core/plugin-registry/plugin-registry.service.ts)
- [Plugin Validator Service](../src/core/plugin-registry/plugin-validator.service.ts)
