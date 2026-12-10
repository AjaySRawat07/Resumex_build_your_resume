import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const RESUME_UPLOADS_BUCKET = "resume-uploads";

let cachedAdminClient: SupabaseClient | null = null;

/**
 * Returns a server-only Supabase admin client authenticated with the
 * service role key. Lazily instantiated to avoid build-time crashes before
 * environment variables are populated.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables."
    );
  }

  if (!cachedAdminClient) {
    cachedAdminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return cachedAdminClient;
}

export interface UploadResumeFileOptions {
  path: string;
  file: Blob | ArrayBuffer | Buffer | Uint8Array;
  contentType?: string;
  upsert?: boolean;
}

/**
 * Uploads a resume file (e.g., PDF) to the private `resume-uploads` bucket.
 */
export async function uploadResumeFile({
  path,
  file,
  contentType = "application/pdf",
  upsert = false,
}: UploadResumeFileOptions) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(RESUME_UPLOADS_BUCKET)
    .upload(path, file, {
      contentType,
      upsert,
    });

  if (error) {
    throw new Error(`Failed to upload resume file: ${error.message}`);
  }

  return data;
}
