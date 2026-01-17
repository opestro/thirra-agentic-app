import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

/**
 * Invoke Agent DTO
 *
 * Request body for invoking an agent with a user input.
 */
export class InvokeAgentDto {
  /**
   * User input to send to the agent.
   */
  @IsString()
  @IsNotEmpty()
  input: string;

  /**
   * Session ID for maintaining conversation context.
   */
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  /**
   * Optional user ID for tracking purposes.
   */
  @IsString()
  @IsOptional()
  userId?: string;
}
