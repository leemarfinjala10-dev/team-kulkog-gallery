import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const supabaseUrl = url.replace(/\/$/, "");

export const isConfigured = Boolean(supabaseUrl && anonKey);
export const hasServiceRole = Boolean(supabaseUrl && serviceKey);

/** Public, read-only client (RLS: select only). */
export function anonClient(): SupabaseClient | null {
  if (!isConfigured) return null;
  return createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { "x-application-name": "team-kulkog-gallery" },
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        fetch(input, { ...init, next: { revalidate: 30 } } as RequestInit),
    },
  });
}

/** Server-only client used by /api/admin/* route handlers. */
export function adminClient(): SupabaseClient | null {
  if (!hasServiceRole) return null;
  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const STORAGE_BUCKET = "photos";

/** Public CDN URL for one of the three generated sizes. */
export function photoUrl(
  prefix: string,
  size: "tiny" | "thumb" | "full",
): string {
  if (!supabaseUrl || !prefix) return "";
  return `${supabaseUrl}/storage/v1/object/public/${STORAGE_BUCKET}/${prefix}/${size}.webp`;
}
