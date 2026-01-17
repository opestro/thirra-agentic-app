import { WorkflowGraphBuilder } from '../src/core/workflow/graph/workflow-graph.builder';
import { WorkflowService } from '../src/core/workflow/workflow.service';

/**
 * Multi-Agent Workflow Example
 *
 * This example demonstrates how to create a workflow with multiple agents
 * that collaborate to complete a complex task.
 *
 * Scenario:
 * 1. Research Agent: Gathers information about a topic
 * 2. Analysis Agent: Analyzes the gathered information
 * 3. Writer Agent: Creates a final summary
 *
 * The workflow routes between agents based on the task requirements.
 */

/**
 * Create and register a multi-agent workflow.
 *
 * This function demonstrates:
 * 1. Creating a workflow graph with multiple agent nodes
 * 2. Adding a router to control agent selection
 * 3. Registering the workflow with the Workflow Service
 *
 * @param workflowService - The workflow service to use for registration
 * @returns The workflow ID
 */
export async function createMultiAgentWorkflow(
  workflowService: WorkflowService,
): Promise<string> {
  const workflowId = 'multi-agent-research-workflow';

  // Create workflow graph
  const graph = new WorkflowGraphBuilder(workflowId)
    .addAgentNode('research-agent', 'research-agent')
    .addAgentNode('analysis-agent', 'analysis-agent')
    .addAgentNode('writer-agent', 'writer-agent')
    .addRouterNode('router', async (state) => {
      // Route based on input keywords
      const input = state.input.toLowerCase();

      if (input.includes('analyze') || input.includes('analysis')) {
        return 'analysis-agent';
      }
      if (input.includes('write') || input.includes('summarize')) {
        return 'writer-agent';
      }
      // Default to research
      return 'research-agent';
    })
    .addEdge('start', 'router')
    .addEdge('router', 'research-agent')
    .addEdge('router', 'analysis-agent')
    .addEdge('router', 'writer-agent')
    .addEdge('research-agent', 'end')
    .addEdge('analysis-agent', 'end')
    .addEdge('writer-agent', 'end')
    .setEntryNode('start')
    .addExitNode('end')
    .build();

  // Register the workflow
  workflowService.registerWorkflow(graph);

  return workflowId;
}

/**
 * Example: Execute the multi-agent workflow.
 *
 * This demonstrates how to execute the workflow and handle the results.
 *
 * @param workflowService - The workflow service to use
 * @param sessionId - The session ID for conversation context
 */
export async function executeMultiAgentWorkflow(
  workflowService: any,
  sessionId: string,
): Promise<void> {
  const workflowId = 'multi-agent-research-workflow';

  // Execute the workflow
  const result = await workflowService.executeWorkflow(
    workflowId,
    'Analyze the latest trends in AI technology',
    sessionId,
  );

  if (result.success) {
    console.log('Workflow completed successfully');
    console.log('Output:', result.output);
    console.log('Metadata:', result.metadata);
  } else {
    console.error('Workflow failed:', result.error);
  }
}

/**
 * Example: Execute the multi-agent workflow with streaming.
 *
 * This demonstrates how to execute the workflow with streaming output.
 *
 * @param workflowService - The workflow service to use
 * @param sessionId - The session ID for conversation context
 */
export async function executeMultiAgentWorkflowStream(
  workflowService: any,
  sessionId: string,
): Promise<void> {
  const workflowId = 'multi-agent-research-workflow';

  // Execute the workflow with streaming
  await workflowService.executeWorkflowStream(
    workflowId,
    'Analyze the latest trends in AI technology',
    sessionId,
    (chunk, done) => {
      if (done) {
        console.log('\nWorkflow completed');
      } else {
        process.stdout.write(chunk);
      }
    },
  );
}

/**
 * Example: Create a more complex workflow with conditional routing.
 *
 * This example shows a more advanced workflow with:
 * - Multiple agent nodes
 * - Conditional routing based on state
 * - Error handling and fallback paths
 */
export async function createAdvancedMultiAgentWorkflow(
  workflowService: WorkflowService,
): Promise<string> {
  const workflowId = 'advanced-multi-agent-workflow';

  const graph = new WorkflowGraphBuilder(workflowId)
    .addAgentNode('researcher', 'research-agent')
    .addAgentNode('analyst', 'analysis-agent')
    .addAgentNode('writer', 'writer-agent')
    .addAgentNode('reviewer', 'writer-agent')
    .addRouterNode('quality-check', async (state) => {
      // Check quality of previous output
      const quality = (state.metadata as any)?.quality || 'unknown';

      if (quality === 'high') {
        return 'end';
      }
      if (quality === 'low') {
        return 'reviewer';
      }
      return 'end';
    })
    .addEdge('start', 'researcher')
    .addEdge('researcher', 'analyst')
    .addEdge('analyst', 'writer')
    .addEdge('writer', 'quality-check')
    .addEdge('quality-check', 'end')
    .addEdge('quality-check', 'reviewer')
    .addEdge('reviewer', 'end')
    .setEntryNode('start')
    .addExitNode('end')
    .build();

  workflowService.registerWorkflow(graph);

  return workflowId;
}

/**
 * Main execution example.
 *
 * This demonstrates how to use the workflow examples.
 */
async function main() {
  console.log('Multi-Agent Workflow Examples');
  console.log('============================\n');

  console.log('Example 1: Simple multi-agent workflow');
  console.log('----------------------------------------');
  console.log(
    'This example creates a workflow with 3 agents that collaborate:',
  );
  console.log('  1. Research Agent: Gathers information');
  console.log('  2. Analysis Agent: Analyzes the information');
  console.log('  3. Writer Agent: Creates a summary');
  console.log('');
  console.log('The router determines which agent to use based on keywords.\n');

  console.log('Example 2: Advanced multi-agent workflow');
  console.log('----------------------------------------');
  console.log(
    'This example creates a workflow with quality checks and conditional routing:',
  );
  console.log('  1. Researcher: Gathers information');
  console.log('  2. Analyst: Analyzes the information');
  console.log('  3. Writer: Creates a summary');
  console.log('  4. Reviewer: Reviews and improves the summary');
  console.log('');
  console.log(
    'The workflow includes quality checks and can route to a reviewer if needed.\n',
  );

  console.log('To run these examples:');
  console.log('  1. Import the functions');
  console.log('  2. Create and register agents');
  console.log('  3. Create and register the workflow');
  console.log('  4. Execute the workflow');
  console.log('');
  console.log('See docs/plugin-development.md for more information.\n');
}

// Run main if called directly
if (require.main === module) {
  main();
}
