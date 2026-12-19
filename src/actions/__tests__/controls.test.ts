/** @jest-environment node */
import { deleteAccountAction } from "../account";
import { deleteResumeAction } from "../resume";
import { sendFeedback } from "../feedback";

const mockAuth = jest.fn();
const mockDeleteUser = jest.fn();
const mockSend = jest.fn();
const mockList = jest.fn();
const mockRemove = jest.fn();
const mockDeleteMany = jest.fn();
const mockUsage = jest.fn();
const mockResume = {
  findFirst: jest.fn(),
  delete: jest.fn(),
  update: jest.fn(),
  deleteMany: mockDeleteMany,
};
jest.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
  clerkClient: () => ({ users: { deleteUser: mockDeleteUser } }),
  reverificationError: () => ({ reverify: true }),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("nodemailer", () => ({
  createTransport: () => ({ sendMail: mockSend }),
}));
jest.mock("@/server/db/prisma", () => ({
  prisma: {
    get resume() {
      return mockResume;
    },
    aiUsageLog: { deleteMany: (query: unknown) => mockUsage(query) },
    $transaction: async (fn: unknown) =>
      typeof fn === "function" ? fn({ resume: mockResume }) : fn,
  },
}));
jest.mock("@/server/supabase/admin", () => ({
  RESUME_UPLOADS_BUCKET: "resume-uploads",
  getSupabaseAdmin: () => ({
    storage: {
      getBucket: async () => ({ error: null }),
      from: () => ({ list: mockList, remove: mockRemove }),
    },
  }),
}));

beforeEach(() => {
  jest.resetAllMocks();
  mockAuth.mockResolvedValue({ userId: "owner", has: () => true });
  mockList.mockResolvedValue({ data: [{ name: "first.pdf" }] });
  mockRemove.mockResolvedValue({ error: null });
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.com";
  process.env.FEEDBACK_EMAIL_USER = "sender@example.com";
  process.env.FEEDBACK_EMAIL_TO = "team@example.com";
  process.env.FEEDBACK_EMAIL_APP_PASSWORD = "mock";
  delete process.env.UPSTASH_REDIS_REST_URL;
});
test("account removal requires exact confirmation and fresh authentication", async () => {
  expect(await deleteAccountAction("delete")).toMatchObject({ ok: false });
  mockAuth.mockResolvedValue({ userId: "owner", has: () => false });
  expect(await deleteAccountAction("DELETE")).toMatchObject({ reverify: true });
  expect(mockList).not.toHaveBeenCalled();
  expect(mockDeleteMany).not.toHaveBeenCalled();
  expect(mockDeleteUser).not.toHaveBeenCalled();
});
test("deletes only the signed-in user's files and records before removing sign-in", async () => {
  expect(await deleteAccountAction("DELETE")).toEqual({ ok: true });
  expect(mockList).toHaveBeenCalledWith("owner", { limit: 100 });
  expect(mockRemove).toHaveBeenCalledWith(["owner/first.pdf"]);
  for (const fn of [mockDeleteMany, mockUsage])
    expect(fn).toHaveBeenCalledWith({ where: { userId: "owner" } });
  expect(mockDeleteUser).toHaveBeenCalledWith("owner");
  expect(mockDeleteMany.mock.invocationCallOrder[0]).toBeLessThan(
    mockDeleteUser.mock.invocationCallOrder[0]
  );
});
test("archive failure preserves account for retry", async () => {
  mockRemove.mockResolvedValue({ error: new Error("offline") });
  expect(await deleteAccountAction("DELETE")).toMatchObject({ ok: false });
  expect(mockDeleteUser).not.toHaveBeenCalled();
  expect(mockDeleteMany).not.toHaveBeenCalled();
});
test("denies deletion of another user's resume", async () => {
  mockResume.findFirst.mockResolvedValue(null);
  expect(await deleteResumeAction("other")).toMatchObject({ ok: false });
  expect(mockResume.findFirst.mock.calls[0][0].where).toEqual({
    userId: "owner",
    id: "other",
  });
  expect(mockResume.delete).not.toHaveBeenCalled();
});
test("promotes a remaining resume after master removal", async () => {
  mockResume.findFirst
    .mockResolvedValueOnce({ isMaster: true })
    .mockResolvedValueOnce({ id: "new", isMaster: false });
  expect(await deleteResumeAction("old")).toEqual({ ok: true });
  expect(mockResume.update).toHaveBeenCalledWith({
    where: { id: "new", userId: "owner" },
    data: { isMaster: true, parentResumeId: null },
  });
});
const input = {
  area: "Summary" as const,
  message: "The suggested number was invented.",
};
test("sends only the validated topic and comment to the configured address", async () => {
  const payload = { ...input, to: "someone@example.com", resume: "private" };
  expect(await sendFeedback(payload)).toEqual({ success: true });
  expect(mockSend).toHaveBeenCalledWith({
    from: "sender@example.com",
    to: "team@example.com",
    subject: "Resumix feedback · Summary",
    text: input.message,
  });
});
test("rejects signed-out, malformed or unconfigured feedback", async () => {
  mockAuth.mockResolvedValueOnce({ userId: null });
  expect(await sendFeedback(input)).toHaveProperty("error");
  expect(await sendFeedback({ ...input, message: "ok" })).toHaveProperty(
    "error"
  );
  delete process.env.FEEDBACK_EMAIL_APP_PASSWORD;
  expect(await sendFeedback(input)).toHaveProperty("error");
  expect(mockSend).not.toHaveBeenCalled();
});
