// Build a disposable, loopback-only app. No test authentication path in production.
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { resolve } from "node:path";

mkdirSync(".next", { recursive: true });
const cwd = mkdtempSync(resolve(".next/browser-"));
const env = {
  NEXT_PUBLIC_APP_URL: "http://127.0.0.1:3012",
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  NEXT_TELEMETRY_DISABLED: "1",
};
const next = resolve("node_modules/next/dist/bin/next");
const write = (file, data) => writeFileSync(resolve(cwd, file), data);
function edit(file, from, to) {
  const data = readFileSync(resolve(cwd, file), "utf8");
  if (!data.includes(from)) throw Error("Fixture target missing in " + file);
  write(file, data.replace(from, to));
}
process.on("exit", () => rmSync(cwd, { recursive: true, force: true }));
for (const path of [
  "src",
  "e2e/fixtures",
  "jest.setup.ts",
  "public",
  "package.json",
  "tsconfig.json",
  "next.config.ts",
  "postcss.config.mjs",
]) {
  cpSync(path, resolve(cwd, path), { recursive: true });
}
write(
  "src/server/env.ts",
  "export function validateProductionEnv(env: NodeJS.ProcessEnv) { void env; }"
);
edit(
  "next.config.ts",
  "serverExternalPackages:",
  'turbopack: { root: process.cwd() + "/../.." }, serverExternalPackages:'
);
edit(
  "src/proxy.ts",
  "return access(req, false);",
  'return access(req, req.cookies.get("fixture")?.value === "signed");'
);
for (const file of [
  "src/actions/resume.ts",
  ...["usage", "parse-resume", "stream", "copilot"].map(
    (name) => "src/app/api/ai/" + name + "/route.ts"
  ),
]) {
  edit(
    file,
    'import { auth } from "@clerk/nextjs/server";',
    'import { auth } from "@/fixture";'
  );
}
write(
  "src/fixture.ts",
  `import { cookies } from "next/headers";
export async function auth() {
  return { userId: (await cookies()).get("fixture")?.value === "signed" ? "fixture" : null };
}`
);
write(
  "src/app/(auth)/login/[[...sign-in]]/page.tsx",
  `import { cookies } from "next/headers";
import { redirect } from "next/navigation";
export default async function Login({searchParams}:{searchParams:Promise<{redirect_url?:string}>}) {
  const path = (await searchParams).redirect_url || "/dashboard";
  async function login() {
    "use server";
    (await cookies()).set("fixture","signed",{httpOnly:true,sameSite:"lax"});
    redirect(path);
  }
  return <form action={login}><button>Test login</button></form>;
}`
);
write(
  "src/server/db/prisma.ts",
  `import type { PrismaClient } from "@/generated/prisma/client";
export const prisma = {
  $queryRaw: async () => [{ok:1}], aiUsageLog: { count: async () => 0, create: async () => ({}) },
  resume: { findMany: async () => [], findFirst: async () => null },
} as unknown as PrismaClient;`
);
execFileSync(process.execPath, [next, "build"], {
  cwd,
  env,
  stdio: ["ignore", 2, 2],
});
const child = spawn(
  process.execPath,
  [next, "start", "-H", "127.0.0.1", "-p", "3012"],
  { cwd, env, stdio: ["ignore", 2, 2] }
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
