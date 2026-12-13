import { NextResponse } from "next/server";
import { adminConfigured, isAdmin } from "@/lib/admin";
import { hasServiceRole, isConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      admin: await isAdmin(),
      passwordSet: adminConfigured,
      databaseReady: isConfigured && hasServiceRole,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
