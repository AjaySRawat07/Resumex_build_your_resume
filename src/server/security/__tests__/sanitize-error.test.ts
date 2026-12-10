/**
 * @jest-environment node
 */

import { sanitizeServerError } from "@/server/security/sanitize-error";

describe("sanitizeServerError", () => {
  const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

  afterEach(() => {
    errorSpy.mockClear();
  });

  afterAll(() => {
    errorSpy.mockRestore();
  });

  it("returns the safe fallback and never leaks SQL, Prisma, or env details", () => {
    const sensitiveError = new Error(
      "PrismaClientKnownRequestError: password authentication failed for DATABASE_URL=postgresql://secret"
    );

    const safeMessage = sanitizeServerError(
      sensitiveError,
      "Unable to save your resume."
    );

    expect(safeMessage).toBe("Unable to save your resume.");
    expect(safeMessage).not.toContain("Prisma");
    expect(safeMessage).not.toContain("DATABASE_URL");
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("handles non-Error thrown values cleanly with default fallback", () => {
    const safeMessage = sanitizeServerError("raw internal string");
    expect(safeMessage).toBe("Something went wrong. Please try again.");
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
