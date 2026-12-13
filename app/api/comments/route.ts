import { NextResponse } from "next/server";
import { adminClient, isConfigured } from "@/lib/supabase";
import { isAdmin } from "@/lib/admin";
import { allow, clientKey, tooMany } from "@/lib/limits";
import { cleanText, clampNickname } from "@/lib/text";
import { COMMENT_COOLDOWN_MS, COMMENTS_PAGE_SIZE, MAX_COMMENT_LENGTH } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isConfigured) {
    return NextResponse.json(
      { comments: [], total: 0, admin: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const { searchParams } = new URL(request.url);
  const photoId = searchParams.get("photo_id");
  if (!photoId) {
    return NextResponse.json({ error: "Kulang ang photo_id." }, { status: 400 });
  }

  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na database key." }, { status: 503 });
  }

  const { data, error, count } = await db
    .from("comments")
    .select("id,photo_id,nickname,text,client_id,created_at", { count: "exact" })
    .eq("photo_id", photoId)
    .order("created_at", { ascending: false })
    .limit(COMMENTS_PAGE_SIZE);

  if (error) {
    return NextResponse.json({ error: "Hindi mabasa ang mga komento." }, { status: 500 });
  }

  return NextResponse.json(
    { comments: (data ?? []).reverse(), total: count ?? 0, admin: await isAdmin() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na database key." }, { status: 503 });
  }

  let body: { photo_id?: string; nickname?: string; text?: string; client_id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Sirang request." }, { status: 400 });
  }

  const photoId = body.photo_id ?? "";
  const nickname = clampNickname(body.nickname ?? "");
  const text = cleanText(body.text ?? "", MAX_COMMENT_LENGTH);
  const clientId = (body.client_id ?? "").slice(0, 64);

  if (!photoId || !nickname || !text || !clientId) {
    return NextResponse.json({ error: "Kailangan ang pangalan at komento." }, { status: 400 });
  }

  // 1 comment per 5 seconds per browser, plus a wider IP guard.
  if (
    !allow(`comment:${clientId}`, 1, COMMENT_COOLDOWN_MS) ||
    !allow(clientKey(request, "comment"), 12, 60_000)
  ) {
    return tooMany(5);
  }

  const { data, error } = await db
    .from("comments")
    .insert({ photo_id: photoId, nickname, text, client_id: clientId })
    .select("id,photo_id,nickname,text,client_id,created_at")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Hindi naipadala ang komento. Subukan ulit." },
      { status: 500 },
    );
  }

  return NextResponse.json({ comment: data }, { headers: { "Cache-Control": "no-store" } });
}
