import { getAppBaseUrl } from "@/lib/seo";

describe("getAppBaseUrl", () => {
  const envBackup = {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    VERCEL_URL: process.env.VERCEL_URL,
  };

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.VERCEL_URL;
  });

  afterAll(() => {
    for (const [k, v] of Object.entries(envBackup)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it("prefers NEXT_PUBLIC_APP_URL when valid", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://resumix.dev/extra";
    process.env.VERCEL_URL = "preview.vercel.app";
    expect(getAppBaseUrl()).toBe("https://resumix.dev");
  });

  it("falls back to VERCEL_PROJECT_PRODUCTION_URL and VERCEL_URL with https://", () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "resumix-prod.vercel.app";
    expect(getAppBaseUrl()).toBe("https://resumix-prod.vercel.app");

    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.VERCEL_URL = "resumix-git-branch.vercel.app";
    expect(getAppBaseUrl()).toBe("https://resumix-git-branch.vercel.app");
  });

  it("falls back safely to https://resumix.app when unset", () => {
    expect(getAppBaseUrl()).toBe("https://resumix.app");
  });
});
