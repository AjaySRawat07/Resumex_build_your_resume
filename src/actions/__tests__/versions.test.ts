/** @jest-environment node */
import {
  commitResumeVersionAction,
  listResumeVersionsAction,
  previewResumeVersionAction,
} from "../versions";
const mockAuth = jest.fn();
const mockList = jest.fn();
const mockPreview = jest.fn();
const mockCurrent = jest.fn();
const mockWrite = jest.fn();
jest.mock("@clerk/nextjs/server", () => ({ auth: () => mockAuth() }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("@/server/db/prisma", () => ({
  prisma: {
    resumeVersion: {
      findMany: (args: unknown) => mockList(args),
      findFirst: (args: unknown) => mockPreview(args),
    },
    $transaction: (run: (tx: unknown) => unknown) =>
      run({
        resume: { findFirst: mockCurrent, updateMany: mockWrite },
        resumeVersion: { findFirst: mockPreview },
      }),
  },
}));
const now = new Date().toISOString();
beforeEach(() => {
  jest.resetAllMocks();
  mockAuth.mockResolvedValue({ userId: "owner" });
});
test("no signed-out version access", async () => {
  mockAuth.mockResolvedValue({ userId: null });
  expect((await listResumeVersionsAction("a")).ok).toBe(false);
  expect((await previewResumeVersionAction("a", "v")).ok).toBe(false);
  expect(
    (
      await commitResumeVersionAction("a", now, {
        kind: "restore",
        versionId: "v",
      })
    ).ok
  ).toBe(false);
  expect(mockList).not.toHaveBeenCalled();
  expect(mockPreview).not.toHaveBeenCalled();
  expect(mockCurrent).not.toHaveBeenCalled();
});
test("list and preview scope to resume and signed-in owner", async () => {
  mockList.mockResolvedValue([]);
  await listResumeVersionsAction("a");
  await previewResumeVersionAction("a", "v");
  expect(mockList.mock.calls[0][0].where).toEqual({
    resumeId: "a",
    resume: { userId: "owner" },
  });
  expect(mockPreview.mock.calls[0][0].where).toEqual({
    resumeId: "a",
    id: "v",
    resume: { userId: "owner" },
  });
});
test("a stale or inaccessible resume cannot be overwritten", async () => {
  mockCurrent.mockResolvedValue(null);
  const result = await commitResumeVersionAction("a", now, {
    kind: "restore",
    versionId: "v",
  });
  expect(mockCurrent.mock.calls[0][0].where).toEqual({
    id: "a",
    userId: "owner",
    updatedAt: new Date(now),
  });
  expect(result.ok).toBe(false);
  expect(mockWrite).not.toHaveBeenCalled();
});
