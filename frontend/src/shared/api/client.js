/**
 * Axios Client Configuration
 */

import axios from 'axios';
import { handleApiError } from '@/shared/lib/errorHandler';

const client = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
client.interceptors.response.use(
  (response) => response,
  (error) => {
    handleApiError(error);
    return Promise.reject(error);
  }
);

export default client;
