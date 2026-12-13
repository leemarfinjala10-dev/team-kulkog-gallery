import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase";
import { allow, clientKey, tooMany } from "@/lib/limits";
import { REACTIONS } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na database key." }, { status: 503 });
  }

  let body: { photo_id?: string; emoji?: string; delta?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Sirang request." }, { status: 400 });
  }

  const photoId = body.photo_id ?? "";
  const emoji = body.emoji ?? "";
  const delta = body.delta === -1 ? -1 : 1;

  if (!photoId || !REACTIONS.includes(emoji as (typeof REACTIONS)[number])) {
    return NextResponse.json({ error: "Invalid na reaksyon." }, { status: 400 });
  }
  if (!allow(clientKey(request, "reaction"), 40, 60_000)) return tooMany(10);

  const { error } = await db.rpc("bump_reaction", {
    p_photo_id: photoId,
    p_emoji: emoji,
    p_delta: delta,
  });
  if (error) {
    return NextResponse.json({ error: "Hindi naisama ang reaksyon." }, { status: 500 });
  }

  const { data } = await db.from("reactions").select("emoji,count").eq("photo_id", photoId);

  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as { emoji: string; count: number }[]) {
    if (row.count > 0) counts[row.emoji] = row.count;
  }

  return NextResponse.json({ counts }, { headers: { "Cache-Control": "no-store" } });
}
