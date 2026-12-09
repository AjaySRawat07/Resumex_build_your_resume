import "server-only";

/**
 * Strips raw stack traces, database error codes, SQL fragments, and environment
 * names so client UI & API JSON responses only show safe, actionable copy.
 */
export function sanitizeServerError(
  error: unknown,
  fallbackMessage = "Something went wrong. Please try again."
): string {
  if (error instanceof Error) {
    // Log high-level message on the server without propagating raw internals
    console.error("[Resumix Server Error]:", error.message);
  }
  return fallbackMessage;
}
