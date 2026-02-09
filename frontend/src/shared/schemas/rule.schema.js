/**
 * Rule Zod Schemas
 * Runtime validation for rule data
 */

import { z } from 'zod';

// Enum values matching Prisma schema
const LOGICAL_OPERATORS = ['AND', 'OR'];

/**
 * Schema for a single trigger in a rule
 */
export const ruleTriggerSchema = z.object({
  triggerId: z.uuid(),
  logicalOperator: z.enum(LOGICAL_OPERATORS).default('AND'),
  triggerOrder: z.number().int().min(0).default(0),
  triggerConfig: z.record(z.unknown()).default({}),
});

/**
 * Schema for a single action in a rule
 */
export const ruleActionSchema = z.object({
  actionId: z.uuid(),
  executionOrder: z.number().int().min(0).default(0),
  actionConfig: z.record(z.unknown()).default({}),
});

/**
 * Schema for rule data from API response
 */
export const ruleSchema = z.object({
  id: z.uuid(),
  ruleName: z.string(),
  description: z.string().nullable().optional(),
  isActive: z.boolean(),
  priority: z.number().int().default(0),
  createdBy: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  triggers: z.array(ruleTriggerSchema).optional().default([]),
  actions: z.array(ruleActionSchema).optional().default([]),
});

export const rulesArraySchema = z.array(ruleSchema);

/**
 * Form validation schema (for react-hook-form)
 * Used when creating/editing rules
 */
export const ruleFormSchema = z.object({
  ruleName: z.string().min(3, 'Rule name must be at least 3 characters').max(150),
  description: z.string().max(1000).optional().nullable(),
  isActive: z.boolean().default(true),
  priority: z.number().int().min(0).default(0),
  createdBy: z.string().max(100).optional().nullable(),
  triggers: z.array(ruleTriggerSchema).min(1, 'At least one trigger is required'),
  actions: z.array(ruleActionSchema).min(1, 'At least one action is required'),
});
