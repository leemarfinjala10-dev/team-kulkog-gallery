import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin";
import { adminClient, STORAGE_BUCKET } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function ensureBucket(db: NonNullable<ReturnType<typeof adminClient>>) {
  try {
    const { data } = await db.storage.getBucket(STORAGE_BUCKET);
    if (data) return true;
  } catch {
    /* missing bucket, create it below */
  }
  const { error } = await db.storage.createBucket(STORAGE_BUCKET, {
    public: true,
    fileSizeLimit: 6 * 1024 * 1024,
    allowedMimeTypes: ["image/webp"],
  });
  return !error;
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Kailangan ang admin." }, { status: 401 });
  }
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na service key." }, { status: 503 });
  }

  const { data, error } = await db
    .from("photos")
    .select(
      "id,caption,storage_prefix,width,height,blur,dominant_color,comments_count,sort_order,created_at",
    )
    .order("sort_order", { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json({ error: "Hindi mabasa ang mga larawan." }, { status: 500 });
  }
  return NextResponse.json(
    { photos: data ?? [] },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Kailangan ang admin." }, { status: 401 });
  }
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na service key." }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Hindi mabasa ang upload." }, { status: 400 });
  }

  const isBlob = (value: unknown): value is File =>
    typeof value === "object" &&
    value !== null &&
    typeof (value as Blob).size === "number" &&
    typeof (value as Blob).arrayBuffer === "function";

  const full = form.get("full");
  const thumb = form.get("thumb");
  const tiny = form.get("tiny");

  if (!isBlob(full) || !isBlob(thumb) || !isBlob(tiny)) {
    return NextResponse.json({ error: "Kulang ang mga file." }, { status: 400 });
  }

  const MAX = 6 * 1024 * 1024;
  if (full.size > MAX || thumb.size > MAX || tiny.size > MAX) {
    return NextResponse.json({ error: "Masyadong malaki ang larawan." }, { status: 413 });
  }

  const ready = await ensureBucket(db);
  if (!ready) {
    return NextResponse.json(
      { error: "Hindi ma-setup ang storage bucket 'photos'." },
      { status: 500 },
    );
  }

  const id = crypto.randomUUID();
  const prefix = `p/${id}`;

  const uploads: [File, string][] = [
    [tiny, "tiny.webp"],
    [thumb, "thumb.webp"],
    [full, "full.webp"],
  ];

  for (const [file, name] of uploads) {
    const { error } = await db.storage
      .from(STORAGE_BUCKET)
      .upload(`${prefix}/${name}`, file, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: true,
      });
    if (error) {
      return NextResponse.json(
        { error: `Hindi na-upload: ${error.message}` },
        { status: 500 },
      );
    }
  }

  const caption = String(form.get("caption") ?? "").trim().slice(0, 200) || null;
  const width = Number(form.get("width") ?? 1) || 1;
  const height = Number(form.get("height") ?? 1) || 1;
  const blur = String(form.get("blur") ?? "").slice(0, 4000) || null;
  const dominant = String(form.get("dominant_color") ?? "#1a1a1a").slice(0, 16);

  const { data, error } = await db
    .from("photos")
    .insert({
      id,
      caption,
      storage_prefix: prefix,
      width,
      height,
      blur,
      dominant_color: dominant,
      sort_order: Date.now(),
    })
    .select(
      "id,caption,storage_prefix,width,height,blur,dominant_color,comments_count,sort_order,created_at",
    )
    .single();

  if (error) {
    await db.storage
      .from(STORAGE_BUCKET)
      .remove([`${prefix}/tiny.webp`, `${prefix}/thumb.webp`, `${prefix}/full.webp`]);
    return NextResponse.json({ error: "Hindi na-save sa database." }, { status: 500 });
  }

  revalidatePath("/");
  return NextResponse.json({ photo: data }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Kailangan ang admin." }, { status: 401 });
  }
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na service key." }, { status: 503 });
  }

  let body: { id?: string; caption?: string; direction?: "up" | "down" };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Sirang request." }, { status: 400 });
  }

  const id = body.id ?? "";
  if (!id) return NextResponse.json({ error: "Kulang ang id." }, { status: 400 });

  if (typeof body.caption === "string") {
    const { error } = await db
      .from("photos")
      .update({ caption: body.caption.trim().slice(0, 200) || null })
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: "Hindi na-save ang caption." }, { status: 500 });
    }
    revalidatePath("/");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }

  if (body.direction) {
    const { data: rows } = await db
      .from("photos")
      .select("id,sort_order")
      .order("sort_order", { ascending: false })
      .limit(500);

    const list = rows ?? [];
    const index = list.findIndex((row) => row.id === id);
    const swapWith = body.direction === "up" ? index - 1 : index + 1;
    if (index < 0 || swapWith < 0 || swapWith >= list.length) {
      return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    }

    const a = list[index];
    const b = list[swapWith];
    await db.from("photos").update({ sort_order: b.sort_order }).eq("id", a.id);
    await db.from("photos").update({ sort_order: a.sort_order }).eq("id", b.id);

    revalidatePath("/");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }

  return NextResponse.json({ error: "Walang gagawin." }, { status: 400 });
}

export async function DELETE(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Kailangan ang admin." }, { status: 401 });
  }
  const db = adminClient();
  if (!db) {
    return NextResponse.json({ error: "Wala pang naka-set na service key." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Kulang ang id." }, { status: 400 });

  const { data: row } = await db
    .from("photos")
    .select("storage_prefix")
    .eq("id", id)
    .maybeSingle();

  if (row?.storage_prefix) {
    await db.storage
      .from(STORAGE_BUCKET)
      .remove([
        `${row.storage_prefix}/tiny.webp`,
        `${row.storage_prefix}/thumb.webp`,
        `${row.storage_prefix}/full.webp`,
      ]);
  }

  const { error } = await db.from("photos").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: "Hindi nabura ang larawan." }, { status: 500 });
  }

  revalidatePath("/");
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
