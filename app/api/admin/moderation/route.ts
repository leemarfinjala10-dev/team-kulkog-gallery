import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { adminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Kailangan ang admin." }, { status: 401 });
  }
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na service key." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get("limit") ?? 40) || 40, 100);

  const [comments, messages] = await Promise.all([
    db
      .from("comments")
      .select("id,photo_id,nickname,text,created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
    db
      .from("messages")
      .select("id,nickname,text,created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  return NextResponse.json(
    { comments: comments.data ?? [], messages: messages.data ?? [] },
    { headers: { "Cache-Control": "no-store" } },
  );
}
