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
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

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
  "src/actions/ai.ts",
  "src/actions/versions.ts",
  "src/actions/feedback.ts",
  ...["usage", "parse-resume", "stream", "copilot", "profile-review", "profile-snapshot", "profile-job"].map(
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
  const session = await cookies();
  const id = session.get("new-user")?.value || "fixture";
  return { userId: session.get("fixture")?.value === "signed" ? id : null };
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
// Exercise real Prisma queries against an isolated, disposable database.
// The fixture's environment contains no credentials from the development app.
// PGlite has one backend, so share one connection between Next.js routes.
edit("src/server/db/prisma.ts", "max: 10,", "max: 1,");
edit(
  "src/server/db/prisma.ts",
  'if (process.env.NODE_ENV !== "production") {\n  globalForPrisma.prisma',
  "{\n  globalForPrisma.prisma"
);
const db = await PGlite.create();
write(
  "prisma.config.ts",
  `import { defineConfig } from "prisma/config"; export default defineConfig({datasource:{url:"postgresql://localhost/fixture"}});`
);
const schema = execFileSync(
  process.execPath,
  [
    resolve("node_modules/prisma/build/index.js"),
    "migrate",
    "diff",
    "--from-empty",
    "--to-schema",
    resolve("prisma/schema.prisma"),
    "--script",
  ],
  { cwd, env, encoding: "utf8" }
);
await db.exec(schema);
const server = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 0 });
await server.start();
env.DATABASE_URL =
  "postgresql://postgres:postgres@" + server.getServerConn() + "/postgres";
const sample = {
  personalInfo: {
    fullName: "Example Candidate",
    role: "Engineer",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    github: "",
    portfolio: "",
  },
  summary: "Engineer building data products and accessible dashboards.",
  experience: [
    {
      id: "job",
      role: "Developer",
      company: "Sample",
      location: "",
      startDate: "2023",
      endDate: "Present",
      bullets: [
        "Responsible for building dashboards for 200 customers.",
        "Responsible for automating data imports.",
      ],
    },
  ],
  projects: [],
  skills: [
    { id: "group", category: "Development", items: ["CSS", "Python", "SQL"] },
  ],
  education: [],
  sectionOrder: ["summary", "experience", "skills", "education", "projects"],
};
await db.query(
  `INSERT INTO "Resume" ("id","userId","title","content","jobDescription","updatedAt","isMaster") VALUES ($1,$2,$3,$4,$5,now(),true)`,
  [
    "phase8",
    "fixture",
    "Version fixture",
    JSON.stringify(sample),
    "Develop Python and SQL dashboards for customers.",
  ]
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
