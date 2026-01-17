import { Module } from '@nestjs/common';
import { WorkflowService } from './workflow.service';

/**
 * Workflow Module
 *
 * This module manages workflow orchestration.
 * Provides:
 * - Multi-agent workflow execution
 * - Routing and handoffs
 * - Execution tracing
 *
 * This module is exported to allow other modules to access workflow capabilities.
 */
@Module({
  providers: [WorkflowService],
  exports: [WorkflowService],
})
export class WorkflowModule {}
