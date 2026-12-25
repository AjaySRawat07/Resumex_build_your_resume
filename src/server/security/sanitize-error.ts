import "server-only";

export function logFailure(
  stage: string,
  code: string,
  message: string,
  requestId: string,
  cause?: unknown
) {
  // Provider messages, validation issues and database errors can contain input or credentials.
  const status =
    cause && typeof cause === "object" && "status" in cause
      ? cause.status
      : undefined;
  console.error(
    JSON.stringify({
      stage,
      code,
      message,
      requestId,
      status: typeof status === "number" ? status : undefined,
      kind:
        cause instanceof SyntaxError
          ? "SyntaxError"
          : cause instanceof Error &&
              [
                "AbortError",
                "TimeoutError",
                "ZodError",
                "ApiError",
                "TypeError",
                "PasswordException",
                "InvalidPDFException",
                "FormatError",
                "MissingPDFException",
                "UnknownErrorException",
              ].includes(cause.name)
            ? cause.name
            : undefined,
    })
  );
}

export function sanitizeServerError(
  error: unknown,
  fallbackMessage = "Something went wrong. Please try again."
) {
  if (error instanceof Error)
    logFailure(
      "server",
      "REQUEST_FAILED",
      fallbackMessage,
      crypto.randomUUID(),
      error
    );
  return fallbackMessage;
}
