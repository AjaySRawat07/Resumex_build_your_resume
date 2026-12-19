"use server";

import { auth, clerkClient, reverificationError } from "@clerk/nextjs/server";
import { prisma } from "@/server/db/prisma";
import {
  getSupabaseAdmin,
  RESUME_UPLOADS_BUCKET,
} from "@/server/supabase/admin";

async function removeArchivedScans(userId: string) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    return;
  const storage = getSupabaseAdmin().storage;
  const { error } = await storage.getBucket(RESUME_UPLOADS_BUCKET);
  if (error) {
    if (/bucket not found/i.test(error.message)) return;
    throw error;
  }
  const bucket = storage.from(RESUME_UPLOADS_BUCKET);
  // Re-read the first page after each removal so offsets never skip objects.
  for (let batch = 0; batch < 100; batch++) {
    const page = await bucket.list(userId, { limit: 100 });
    if (page.error) throw page.error;
    if (!page.data.length) return;
    const paths = page.data.map(({ name }) => {
      if (name.includes("/") || name === ".." || name === ".")
        throw new Error("Invalid archive path");
      return userId + "/" + name;
    });
    const result = await bucket.remove(paths);
    if (result.error) throw result.error;
    if (paths.length < 100) return;
  }
  throw new Error("More files remain");
}

export async function deleteAccountAction(confirmation: string) {
  const { userId, has } = await auth();
  if (!userId || confirmation !== "DELETE")
    return { ok: false, error: "Sign in and type DELETE to confirm." };
  if (!has({ reverification: "strict" })) return reverificationError("strict");
  try {
    const clerk = await clerkClient();
    // Keep sign-in available for retries until the user's app data is removed.
    await removeArchivedScans(userId);
    await prisma.$transaction([
      prisma.resume.deleteMany({ where: { userId } }),
      prisma.aiUsageLog.deleteMany({ where: { userId } }),
    ]);
    await clerk.users.deleteUser(userId);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        "Deletion did not finish. Some data may already have been removed. Please retry.",
    };
  }
}
