/**
 * @jest-environment node
 */

const mockQueryRaw = jest.fn();

jest.mock("@/server/db/prisma", () => ({
  prisma: {
    $queryRaw: (...args: unknown[]) => mockQueryRaw(...args),
  },
}));

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    errorSpy.mockRestore();
  });

  it("returns 200 with database connected when SELECT 1 succeeds", async () => {
    mockQueryRaw.mockResolvedValueOnce([{ "?column?": 1 }]);
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({
      ok: true,
      service: "resumix",
      database: "connected",
    });
  });

  it("returns 503 with database unreachable when database query throws", async () => {
    mockQueryRaw.mockRejectedValueOnce(new Error("ECONNREFUSED postgresql://secret"));
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body).toMatchObject({
      ok: false,
      service: "resumix",
      database: "unreachable",
    });
    expect(JSON.stringify(body)).not.toContain("ECONNREFUSED");
    expect(JSON.stringify(body)).not.toContain("postgresql://");
  });
});
