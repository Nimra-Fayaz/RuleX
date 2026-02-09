/**
 * Error Handler
 * Normalize API errors and handle globally
 */

/**
 * Handle API errors
 * @param {Error} error - Axios error
 */
export function handleApiError(error) {
  const message = getErrorMessage(error);

  // TODO: Integrate with toast notification
  console.error('API Error:', message);

  return message;
}

/**
 * Extract error message from axios error
 * @param {Error} error - Axios error
 * @returns {string} Error message
 */
export function getErrorMessage(error) {
  if (error.response) {
    // Server responded with error
    return error.response.data?.message || `Error: ${error.response.status}`;
  }

  if (error.request) {
    // Network error
    return 'Network error. Please check your connection.';
  }

  // Other errors
  return error.message || 'An unexpected error occurred';
}
