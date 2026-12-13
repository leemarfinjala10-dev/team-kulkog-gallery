import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Cheap badge check. The panel only opens Realtime when it is on screen. */
export async function GET(request: Request) {
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ count: 0 }, { headers: { "Cache-Control": "no-store" } });
  }

  const { searchParams } = new URL(request.url);
  const since = searchParams.get("since");

  let query = db.from("messages").select("id", { count: "exact", head: true });
  if (since) query = query.gt("created_at", since);

  const { count } = await query;

  return NextResponse.json(
    { count: since ? count ?? 0 : 0, admin: await isAdmin() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
