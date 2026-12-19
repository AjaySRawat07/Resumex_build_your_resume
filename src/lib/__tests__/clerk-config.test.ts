/** @jest-environment node */
import { shouldMountClerkProvider } from "../clerk-config";

const publishable =
  "pk_test_" + Buffer.from("fixture.clerk.accounts.dev$").toString("base64");

afterEach(() => jest.restoreAllMocks());

test.each([
  ["", "", false],
  [publishable, "", false],
  ["", "sk_test_fixture", false],
  ["invalid", "sk_test_fixture", false],
  [publishable, "sk_live_fixture", false],
  [publishable, "sk_test_fixture", true],
] as const)("development Clerk configuration %#", (key, secret, expected) => {
  jest.replaceProperty(process, "env", {
    ...process.env,
    NODE_ENV: "development",
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: key,
    CLERK_SECRET_KEY: secret,
  });
  expect(shouldMountClerkProvider()).toBe(expected);
});
