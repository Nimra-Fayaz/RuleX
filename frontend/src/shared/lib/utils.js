/**
 * Utility Functions
 */

/**
 * Combines class names (simple cn utility)
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

/**
 * Format date string
 */
export function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString();
}

/**
 * Debounce function
 */
export function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}
