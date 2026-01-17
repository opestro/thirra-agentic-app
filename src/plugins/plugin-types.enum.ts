/**
 * Plugin type enumeration for categorizing different plugin capabilities.
 * Each plugin type has a specific interface and lifecycle.
 */
export enum PluginType {
  /** Tool plugins provide executable functions that agents can invoke */
  TOOL = 'TOOL',

  /** RAG plugins provide document ingestion and semantic search capabilities */
  RAG = 'RAG',

  /** LLM plugins abstract different AI model providers */
  LLM = 'LLM',

  /** Memory plugins persist conversation history and state */
  MEMORY = 'MEMORY',

  /** Orchestration plugins provide workflow and agent coordination */
  ORCHESTRATION = 'ORCHESTRATION',
}
