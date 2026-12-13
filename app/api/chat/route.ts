import { NextResponse } from "next/server";
import { adminClient, isConfigured } from "@/lib/supabase";
import { isAdmin } from "@/lib/admin";
import { allow, clientKey, tooMany } from "@/lib/limits";
import { cleanText, clampNickname } from "@/lib/text";
import { CHAT_PAGE_SIZE, MAX_CHAT_LENGTH } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isConfigured) {
    return NextResponse.json(
      { messages: [], admin: false, nextCursor: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na database key." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const before = searchParams.get("before");

  let query = db
    .from("messages")
    .select("id,nickname,text,client_id,created_at")
    .order("created_at", { ascending: false })
    .limit(CHAT_PAGE_SIZE + 1);

  if (before) query = query.lt("created_at", before);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: "Hindi mabasa ang chat." }, { status: 500 });
  }

  const rows = data ?? [];
  const hasMore = rows.length > CHAT_PAGE_SIZE;
  const page = hasMore ? rows.slice(0, CHAT_PAGE_SIZE) : rows;

  return NextResponse.json(
    {
      messages: page.reverse(),
      nextCursor: hasMore ? page[0]?.created_at ?? null : null,
      admin: await isAdmin(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na database key." }, { status: 503 });
  }

  let body: { nickname?: string; text?: string; client_id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Sirang request." }, { status: 400 });
  }

  const nickname = clampNickname(body.nickname ?? "");
  const text = cleanText(body.text ?? "", MAX_CHAT_LENGTH);
  const clientId = (body.client_id ?? "").slice(0, 64);

  if (!nickname || !text || !clientId) {
    return NextResponse.json({ error: "Kailangan ang pangalan at mensahe." }, { status: 400 });
  }

  if (
    !allow(`chat:${clientId}`, 1, 1500) ||
    !allow(clientKey(request, "chat"), 20, 60_000)
  ) {
    return tooMany(2);
  }

  const { data, error } = await db
    .from("messages")
    .insert({ nickname, text, client_id: clientId })
    .select("id,nickname,text,client_id,created_at")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Hindi naipadala ang mensahe. Subukan ulit." },
      { status: 500 },
    );
  }

  return NextResponse.json({ message: data }, { headers: { "Cache-Control": "no-store" } });
}
