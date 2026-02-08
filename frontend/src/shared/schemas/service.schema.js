/**
 * Service Zod Schemas
 * Runtime validation for service metadata
 */

import { z } from 'zod';

const fieldSchema = z.object({
  name: z.string(),
  type: z.string(),
  label: z.string(),
  required: z.boolean().optional(),
  default: z.unknown().optional(),
  placeholder: z.string().optional(),
  description: z.string().optional(),
});

const triggerSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  fields: z.array(fieldSchema).optional().default([]),
  ingredients: z.array(z.string()).optional().default([]),
});

const actionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  fields: z.array(fieldSchema).optional().default([]),
});

export const serviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  triggers: z.array(triggerSchema).optional().default([]),
  actions: z.array(actionSchema).optional().default([]),
});

export const servicesArraySchema = z.array(serviceSchema);
