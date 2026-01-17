# Tasks: AI Agentic Plugin Infrastructure

**Feature**: AI Agentic Plugin Infrastructure
**Branch**: `1-agentic-plugin-infra`
**Created**: 2026-01-17
**Spec**: [spec.md](file:///Users/Apple/dev/thirra-ai-opensource/specs/1-agentic-plugin-infra/spec.md)
**Plan**: [plan.md](file:///Users/Apple/dev/thirra-ai-opensource/specs/1-agentic-plugin-infra/plan.md)

---

## Phase 1: Setup

**Goal**: Initialize project dependencies and core module structure.

- [x] T001 Install LangGraph.js, LangChain.js, and Zod dependencies via `pnpm add @langchain/core @langchain/langgraph @langchain/openai zod`
- [x] T002 Create plugin types enum in `src/plugins/plugin-types.enum.ts`
- [x] T003 Create base plugin interface in `src/core/plugin-registry/interfaces/plugin.interface.ts`
- [x] T004 Create plugin metadata interface in `src/core/plugin-registry/interfaces/plugin-metadata.interface.ts`
- [x] T005 Create core module in `src/core/core.module.ts`

---

## Phase 2: Foundational - Plugin Registry

**Goal**: Implement plugin discovery and lifecycle management system.

**Blocking**: All user stories depend on this phase.

- [x] T006 Create plugin registry module in `src/core/plugin-registry/plugin-registry.module.ts`
- [x] T007 Implement plugin registry service in `src/core/plugin-registry/plugin-registry.service.ts`
- [x] T008 Add plugin registration methods (register, unregister, get, list) in `src/core/plugin-registry/plugin-registry.service.ts`
- [x] T009 Implement plugin dependency resolution logic in `src/core/plugin-registry/plugin-registry.service.ts`
- [x] T010 Add plugin status management (enable/disable) in `src/core/plugin-registry/plugin-registry.service.ts`
- [x] T011 Wire plugin registry module into core module at `src/core/core.module.ts`

---

## Phase 3: US1 - Tool Plugin System

**User Story**: Adding a Web Search Tool Plugin
**Goal**: Enable developers to create tool plugins that agents can invoke.

**Independent Test Criteria**:

- Tool plugin interface can be implemented
- Tool plugins are discovered and registered
- Tools can be executed with input validation

- [x] T012 [US1] Create tool plugin interface in `src/plugins/tools/interfaces/tool-plugin.interface.ts`
- [x] T013 [US1] Define tool execution result type in `src/plugins/tools/interfaces/tool-plugin.interface.ts`
- [x] T014 [US1] Create tools module in `src/plugins/tools/tools.module.ts`
- [x] T015 [P] [US1] Implement example calculator tool plugin in `src/plugins/tools/implementations/calculator.plugin.ts`
- [x] T016 [P] [US1] Implement example echo tool plugin in `src/plugins/tools/implementations/echo.plugin.ts`
- [x] T017 [US1] Create tool executor service in `src/plugins/tools/tool-executor.service.ts`
- [x] T018 [US1] Add Zod schema validation for tool inputs in `src/plugins/tools/tool-executor.service.ts`
- [x] T019 [US1] Wire tools module into core module at `src/core/core.module.ts`

---

## Phase 4: US2 - RAG Plugin System

**User Story**: Integrating a Custom RAG System
**Goal**: Enable document ingestion and semantic search through swappable RAG backends.

**Independent Test Criteria**:

- RAG plugin interface can be implemented
- Documents can be ingested
- Semantic search returns relevant results

- [x] T020 [US2] Create RAG plugin interface in `src/plugins/rag/interfaces/rag-plugin.interface.ts`
- [x] T021 [US2] Define document chunk and search result types in `src/plugins/rag/interfaces/rag-plugin.interface.ts`
- [x] T022 [US2] Create RAG module in `src/plugins/rag/rag.module.ts`
- [x] T023 [US2] Implement basic in-memory RAG plugin in `src/plugins/rag/implementations/in-memory-rag.plugin.ts`
- [x] T024 [US2] Add document chunking strategy in `src/plugins/rag/implementations/in-memory-rag.plugin.ts`
- [x] T025 [US2] Add similarity search method in `src/plugins/rag/implementations/in-memory-rag.plugin.ts`
- [x] T026 [US2] Wire RAG module into core module at `src/core/core.module.ts`

---

## Phase 5: LLM Provider Plugin System

**Goal**: Abstract different AI model providers behind a common interface.

- [x] T027 Create LLM plugin interface in `src/plugins/llm/interfaces/llm-plugin.interface.ts`
- [x] T028 Define chat message types and completion options in `src/plugins/llm/interfaces/llm-plugin.interface.ts`
- [x] T029 Create LLM module in `src/plugins/llm/llm.module.ts`
- [x] T030 [P] Implement OpenAI LLM plugin in `src/plugins/llm/implementations/openai.plugin.ts`
- [x] T031 Add streaming response support in `src/plugins/llm/implementations/openai.plugin.ts`
- [x] T032 Wire LLM module into core module at `src/core/core.module.ts`

---

## Phase 6: Memory Plugin System

**Goal**: Persist conversation history with configurable storage backends.

- [x] T033 Create memory plugin interface in `src/plugins/memory/interfaces/memory-plugin.interface.ts`
- [x] T034 Define message and session types in `src/plugins/memory/interfaces/memory-plugin.interface.ts`
- [x] T035 Create memory module in `src/plugins/memory/memory.module.ts`
- [x] T036 Implement in-memory persistence plugin in `src/plugins/memory/implementations/in-memory.plugin.ts`
- [x] T037 Add session scoping (user/session/global) in `src/plugins/memory/implementations/in-memory.plugin.ts`
- [x] T038 Wire memory module into core module at `src/core/core.module.ts`

---

## Phase 7: US3 - Agent Orchestration with LangGraph

**User Story**: Creating a Multi-Agent Workflow
**Goal**: Compose multiple agents into workflows with routing and handoffs.

**Independent Test Criteria**:

- Agents can be defined with plugins
- Workflows route to appropriate agents
- Execution trace is available

- [x] T039 [US3] Create agent interface in `src/core/agent/interfaces/agent.interface.ts`
- [x] T040 [US3] Create agent module in `src/core/agent/agent.module.ts`
- [x] T041 [US3] Implement agent service in `src/core/agent/agent.service.ts`
- [x] T042 [US3] Integrate LangGraph state graph in `src/core/agent/agent.service.ts`
- [x] T043 [US3] Create workflow state definition in `src/core/workflow/graph/state/workflow-state.ts`
- [x] T044 [US3] Create workflow graph builder in `src/core/workflow/graph/workflow-graph.builder.ts`
- [x] T045 [US3] Create workflow module in `src/core/workflow/workflow.module.ts`
- [x] T046 [US3] Implement workflow service in `src/core/workflow/workflow.service.ts`
- [x] T047 [US3] Add multi-agent routing logic in `src/core/workflow/workflow.service.ts`
- [x] T048 [US3] Add execution tracing/debugging hooks in `src/core/workflow/workflow.service.ts`
- [x] T049 [US3] Wire agent and workflow modules into core module at `src/core/core.module.ts`

---

## Phase 8: API Layer

**Goal**: Expose REST endpoints for agents, workflows, and plugins.

- [x] T050 Create API module in `src/api/api.module.ts`
- [x] T051 Create invoke agent DTO in `src/api/dto/invoke-agent.dto.ts`
- [x] T052 Create create workflow DTO in `src/api/dto/create-workflow.dto.ts`
- [x] T053 [P] Implement plugins controller in `src/api/controllers/plugins.controller.ts`
- [x] T054 [P] Implement agents controller in `src/api/controllers/agents.controller.ts`
- [x] T055 [P] Implement workflows controller in `src/api/controllers/workflows.controller.ts`
- [x] T056 Add streaming response support for agent invocation in `src/api/controllers/agents.controller.ts`
- [x] T057 Wire API module into app module at `src/app.module.ts`

---

## Phase 9: US4 - Developer Experience

**User Story**: Contributing a New Plugin
**Goal**: Make plugin development easy with templates and validation tools.

**Independent Test Criteria**:

- Plugin templates are available
- Plugins can be validated before registration
- Documentation is generated from metadata

- [ ] T058 [US4] Create plugin template files in `src/plugins/templates/`
- [ ] T059 [US4] Create tool plugin template in `src/plugins/templates/tool.template.ts`
- [ ] T060 [US4] Create RAG plugin template in `src/plugins/templates/rag.template.ts`
- [ ] T061 [US4] Implement plugin validator utility in `src/core/plugin-registry/plugin-validator.service.ts`
- [ ] T062 [US4] Add interface compliance checks in `src/core/plugin-registry/plugin-validator.service.ts`
- [ ] T063 [US4] Add local development mode flag in `src/core/core.module.ts`

---

## Phase 10: Polish & Cross-Cutting Concerns

**Goal**: Final integration, documentation, and cleanup.

- [ ] T064 Update root app module to import core module at `src/app.module.ts`
- [ ] T065 Add environment configuration for LLM API keys in `src/config/` directory
- [ ] T066 Create configuration module in `src/config/config.module.ts`
- [ ] T067 Add README documentation for plugin development at `docs/plugin-development.md`
- [ ] T068 Add example multi-agent workflow in `examples/multi-agent-workflow.ts`
- [ ] T069 Update root README.md with project overview and quickstart

---

## Dependency Graph

```mermaid
graph TD
    P1[Phase 1: Setup] --> P2[Phase 2: Plugin Registry]
    P2 --> P3[Phase 3: US1 Tools]
    P2 --> P4[Phase 4: US2 RAG]
    P2 --> P5[Phase 5: LLM]
    P2 --> P6[Phase 6: Memory]
    P3 --> P7[Phase 7: US3 Orchestration]
    P4 --> P7
    P5 --> P7
    P6 --> P7
    P7 --> P8[Phase 8: API]
    P8 --> P9[Phase 9: US4 DevEx]
    P9 --> P10[Phase 10: Polish]
```

## Parallel Execution Opportunities

| Phase   | Parallelizable Tasks | Reason                           |
| ------- | -------------------- | -------------------------------- |
| Phase 3 | T015, T016           | Different plugin implementations |
| Phase 5 | T030                 | Independent LLM implementation   |
| Phase 8 | T053, T054, T055     | Independent controllers          |

## Implementation Strategy

**MVP Scope (Phases 1-3):**

- Core plugin registry + Tool plugin system
- Enables first user story: "Adding a Web Search Tool Plugin"
- Estimated: ~15 tasks

**Incremental Delivery:**

1. MVP: Phases 1-3 (Plugin foundation + Tools)
2. Increment 1: Phase 4-6 (RAG + LLM + Memory)
3. Increment 2: Phase 7 (Orchestration)
4. Increment 3: Phases 8-10 (API + DevEx + Polish)

---

## Summary

| Metric                     | Value   |
| -------------------------- | ------- |
| **Total Tasks**            | 69      |
| **US1 Tasks**              | 8       |
| **US2 Tasks**              | 7       |
| **US3 Tasks**              | 11      |
| **US4 Tasks**              | 6       |
| **Foundational Tasks**     | 11      |
| **Parallel Opportunities** | 7 tasks |
| **MVP Task Count**         | 19      |
