# AI Agentic Plugin Infrastructure

A NestJS-based plugin infrastructure for building AI agents with swappable tools, RAG systems, LLM providers, and memory backends.

## Overview

This project provides a flexible, plugin-based architecture for creating and managing AI agents. It enables developers to:

- Create custom tool plugins that agents can invoke
- Integrate different RAG systems for document retrieval
- Swap between LLM providers (OpenAI, Anthropic, etc.)
- Configure memory backends for conversation persistence
- Orchestrate multi-agent workflows with LangGraph.js

## Features

- **Plugin System**: Extensible architecture with type-safe plugin interfaces
- **Agent Orchestration**: Multi-agent workflows with routing and handoffs
- **REST API**: Full HTTP interface for agents, workflows, and plugins
- **Validation**: Built-in plugin validation before registration
- **Developer Tools**: Plugin templates and comprehensive documentation
- **Streaming Support**: Server-Sent Events (SSE) for real-time responses
- **Type Safety**: Full TypeScript support with Zod validation

## Quick Start

### Prerequisites

- Node.js 18+ or 20+
- pnpm package manager
- OpenAI API key (for LLM functionality)

### Installation

```bash
# Install dependencies
pnpm install
```

### Configuration

Create a `.env` file in the project root:

```env
# Application
NODE_ENV=development
PORT=3000

# OpenAI Configuration
OPENAI_API_KEY=your-openai-api-key-here
OPENAI_API_BASE_URL=https://api.openai.com/v1
OPENAI_ORG_ID=optional-org-id

# Development Mode
DEV_MODE=true

# Logging
LOG_LEVEL=debug
```

### Running the Application

```bash
# Development mode
pnpm run start:dev

# Production mode
pnpm run start:prod
```

### API Endpoints

Once running, the API will be available at `http://localhost:3000`:

- `GET /plugins` - List all registered plugins
- `GET /plugins/type/:type` - List plugins by type
- `GET /plugins/:id` - Get specific plugin details
- `POST /plugins/:id/enable` - Enable a plugin
- `POST /plugins/:id/disable` - Disable a plugin
- `GET /agents` - List all agents
- `GET /agents/:id` - Get specific agent details
- `POST /agents` - Create a new agent
- `DELETE /agents/:id` - Delete an agent
- `POST /agents/:id/invoke` - Invoke an agent
- `SSE /agents/:id/stream` - Stream agent responses
- `GET /workflows` - List all workflows
- `GET /workflows/:id` - Get specific workflow details
- `POST /workflows` - Create a new workflow
- `DELETE /workflows/:id` - Delete a workflow
- `POST /workflows/:id/execute` - Execute a workflow
- `SSE /workflows/:id/stream` - Stream workflow responses
- `POST /workflows/debug/enable` - Enable debug mode
- `POST /workflows/debug/disable` - Disable debug mode

## Project Structure

```
src/
├── api/                          # REST API layer
│   ├── controllers/              # API controllers
│   │   ├── plugins.controller.ts
│   │   ├── agents.controller.ts
│   │   └── workflows.controller.ts
│   ├── dto/                     # Data transfer objects
│   │   ├── invoke-agent.dto.ts
│   │   └── create-workflow.dto.ts
│   └── api.module.ts
├── config/                        # Configuration management
│   ├── config.module.ts
│   └── config.service.ts
├── core/                          # Core infrastructure
│   ├── core.module.ts
│   ├── plugin-registry/          # Plugin discovery and lifecycle
│   │   ├── plugin-registry.module.ts
│   │   ├── plugin-registry.service.ts
│   │   ├── plugin-validator.service.ts
│   │   └── interfaces/
│   ├── agent/                    # Agent execution engine
│   │   ├── agent.module.ts
│   │   ├── agent.service.ts
│   │   └── interfaces/
│   └── workflow/                 # Multi-agent orchestration
│       ├── workflow.module.ts
│       ├── workflow.service.ts
│       └── graph/
│           ├── workflow-graph.builder.ts
│           └── state/
│               └── workflow-state.ts
├── plugins/                       # Plugin implementations
│   ├── plugin-types.enum.ts
│   ├── templates/              # Plugin templates for developers
│   │   ├── tool.template.ts
│   │   └── rag.template.ts
│   ├── tools/                  # Tool plugins
│   │   ├── tools.module.ts
│   │   ├── tool-executor.service.ts
│   │   ├── interfaces/
│   │   └── implementations/
│   │       ├── calculator.plugin.ts
│   │       └── echo.plugin.ts
│   ├── llm/                     # LLM provider plugins
│   │   ├── llm.module.ts
│   │   ├── interfaces/
│   │   └── implementations/
│   │       └── openai.plugin.ts
│   ├── memory/                  # Memory plugins
│   │   ├── memory.module.ts
│   │   ├── interfaces/
│   │   └── implementations/
│   │       └── in-memory.plugin.ts
│   └── rag/                     # RAG plugins
│       ├── rag.module.ts
│       ├── interfaces/
│       └── implementations/
│           └── in-memory-rag.plugin.ts
├── docs/                          # Documentation
│   └── plugin-development.md
├── examples/                       # Example workflows
│   └── multi-agent-workflow.ts
├── app.module.ts                   # Root application module
├── app.controller.ts
├── app.service.ts
└── main.ts                        # Application entry point
```

## Documentation

- [Plugin Development Guide](docs/plugin-development.md) - Comprehensive guide for creating plugins
- [API Documentation](#api-endpoints) - Available REST endpoints
- [Examples](#examples) - Example workflows and usage patterns

## Plugin Development

For detailed information on creating plugins, see the [Plugin Development Guide](docs/plugin-development.md).

### Creating a Tool Plugin

1. Copy the tool plugin template from `src/plugins/templates/tool.template.ts`
2. Implement the `execute` method with your tool logic
3. Define input schema using Zod
4. Register your plugin using the Plugin Registry

### Creating a RAG Plugin

1. Copy the RAG plugin template from `src/plugins/templates/rag.template.ts`
2. Implement document ingestion and search methods
3. Register your plugin using the Plugin Registry

### Creating an LLM Plugin

1. Implement the `ILLMPlugin` interface
2. Provide chat completion methods
3. Configure API keys in `.env`

## Examples

See the [examples/multi-agent-workflow.ts](examples/multi-agent-workflow.ts) file for examples of creating multi-agent workflows.

## Testing

```bash
# Run unit tests
pnpm test

# Run e2e tests
pnpm test:e2e
```

## Contributing

Contributions are welcome! Please see the [Plugin Development Guide](docs/plugin-development.md) for guidelines on creating plugins.

## License

This project is licensed under the UNLICENSED license.

## Tech Stack

- **Framework**: NestJS 11
- **Language**: TypeScript 5.7
- **AI Orchestration**: LangGraph.js + LangChain.js
- **Validation**: Zod
- **Testing**: Jest

## Acknowledgments

Built with [NestJS](https://nestjs.com/)
