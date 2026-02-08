/**
 * Services API Functions
 */

import client from './client';
import { ENDPOINTS } from './endpoints';
import { serviceSchema, servicesArraySchema } from '@/shared/schemas/service.schema';

export const servicesApi = {
  getAll: async () => {
    const { data } = await client.get(ENDPOINTS.services.base);
    return servicesArraySchema.parse(data.data);
  },

  getById: async (id) => {
    const { data } = await client.get(ENDPOINTS.services.byId(id));
    return serviceSchema.parse(data.data);
  },
};
