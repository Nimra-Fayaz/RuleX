/**
 * Rule Zod Schemas
 * Runtime validation for rule data
 */

import { z } from 'zod';

export const ruleSchema = z.object({
  id: z.string(),
  name: z.string(),
  trigger_service: z.string(),
  trigger_type: z.string(),
  trigger_config: z.record(z.unknown()).optional().default({}),
  action_service: z.string(),
  action_type: z.string(),
  action_config: z.record(z.unknown()).optional().default({}),
  enabled: z.boolean(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export const rulesArraySchema = z.array(ruleSchema);

// Form validation schema (for react-hook-form)
export const ruleFormSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  trigger_service: z.string().min(1, 'Trigger service is required'),
  trigger_type: z.string().min(1, 'Trigger type is required'),
  trigger_config: z.record(z.unknown()).optional(),
  action_service: z.string().min(1, 'Action service is required'),
  action_type: z.string().min(1, 'Action type is required'),
  action_config: z.record(z.unknown()).optional(),
  enabled: z.boolean().default(true),
});
