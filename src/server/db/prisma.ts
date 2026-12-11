import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool, type PoolConfig } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function buildPoolConfig(rawConnectionString?: string): PoolConfig {
  const baseConfig: PoolConfig = {
    max: process.env.VERCEL ? 5 : 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  };

  if (!rawConnectionString) {
    return baseConfig;
  }

  // Supabase transaction pooler (*.pooler.supabase.com / *.supabase.co) on Node 22+/Vercel
  // can reject intermediate CAs under pg's strict sslmode=require parsing unless SSL is explicit.
  const isSupabaseHost = /supabase\.(co|com)/i.test(rawConnectionString);
  const sslDisabled = /sslmode=disable/i.test(rawConnectionString);

  if (isSupabaseHost && !sslDisabled) {
    let cleanedUrl = rawConnectionString;
    try {
      const parsed = new URL(rawConnectionString);
      parsed.searchParams.delete("sslmode");
      cleanedUrl = parsed.toString();
    } catch {
      // Fall back to raw connection string if URL parsing fails
    }

    return {
      ...baseConfig,
      connectionString: cleanedUrl,
      ssl: { rejectUnauthorized: false },
    };
  }

  return {
    ...baseConfig,
    connectionString: rawConnectionString,
  };
}

function createPrismaClient(): PrismaClient {
  const pool =
    globalForPrisma.pgPool ?? new Pool(buildPoolConfig(process.env.DATABASE_URL));
  globalForPrisma.pgPool = pool;

  const adapter = new PrismaPg(pool);

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();
globalForPrisma.prisma = prisma;
