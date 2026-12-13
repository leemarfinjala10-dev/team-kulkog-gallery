import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na database key." }, { status: 503 });
  }

  let clientId = "";
  try {
    const body = await request.json();
    clientId = String(body?.client_id ?? "").slice(0, 64);
  } catch {
    clientId = "";
  }

  const admin = await isAdmin();
  const { data: row } = await db
    .from("comments")
    .select("id,client_id")
    .eq("id", id)
    .maybeSingle();

  if (!row) {
    return NextResponse.json({ error: "Wala na ang komentong ito." }, { status: 404 });
  }
  if (!admin && row.client_id !== clientId) {
    return NextResponse.json({ error: "Hindi mo ito puwedeng burahin." }, { status: 403 });
  }

  const { error } = await db.from("comments").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: "Hindi nabura. Subukan ulit." }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
