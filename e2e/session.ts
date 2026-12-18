import { test as base } from "@playwright/test";

export const test = base.extend<{ signedIn: boolean }>({
  signedIn: [true, { option: true }],
  storageState: async ({ signedIn, baseURL }, provide) => {
    await provide({
      origins: [],
      cookies: signedIn
        ? [
            {
              name: "fixture",
              value: "signed",
              domain: new URL(baseURL!).hostname,
              path: "/",
              expires: -1,
              httpOnly: true,
              secure: false,
              sameSite: "Lax",
            },
          ]
        : [],
    });
  },
});
