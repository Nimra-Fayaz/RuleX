/**
 * Error Message Component
 * Displays error state
 */

export default function ErrorMessage({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="text-center p-4">
      <p className="text-red-600">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 text-blue-600 hover:underline">
          Try again
        </button>
      )}
    </div>
  );
}
