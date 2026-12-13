import { anonClient } from "@/lib/supabase";
import { PAGE_SIZE } from "@/lib/site";

export type Photo = {
  id: string;
  caption: string | null;
  storage_prefix: string;
  width: number;
  height: number;
  blur: string | null;
  dominant_color: string | null;
  comments_count: number;
  sort_order: number;
  created_at: string;
  reactions?: Record<string, number>;
};

export type PhotoPage = {
  photos: Photo[];
  nextCursor: string | null;
};

/**
 * Reads the gallery feed straight from Postgres (RLS: select only).
 * Returns an empty list when Supabase is not configured yet, so the
 * site builds and renders the empty state before setup is done.
 */
export async function fetchPhotos(
  limit = PAGE_SIZE,
  before?: string | null,
): Promise<PhotoPage> {
  const db = anonClient();
  if (!db) return { photos: [], nextCursor: null };

  let query = db
    .from("photos")
    .select(
      "id,caption,storage_prefix,width,height,blur,dominant_color,comments_count,sort_order,created_at",
    )
    .order("sort_order", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (before) query = query.lt("sort_order", Number(before));

  const { data, error } = await query;
  if (error) {
    console.error("[photos] fetch failed:", error.message);
    return { photos: [], nextCursor: null };
  }

  const rows = (data ?? []) as Photo[];
  const hasMore = rows.length > limit;
  const photos = hasMore ? rows.slice(0, limit) : rows;

  if (photos.length > 0) {
    const { data: reactionRows } = await db
      .from("reactions")
      .select("photo_id,emoji,count")
      .in(
        "photo_id",
        photos.map((photo) => photo.id),
      );

    const byPhoto = new Map<string, Record<string, number>>();
    for (const row of (reactionRows ?? []) as {
      photo_id: string;
      emoji: string;
      count: number;
    }[]) {
      if (!row.count) continue;
      const target = byPhoto.get(row.photo_id) ?? {};
      target[row.emoji] = row.count;
      byPhoto.set(row.photo_id, target);
    }
    for (const photo of photos) photo.reactions = byPhoto.get(photo.id) ?? {};
  }

  return {
    photos,
    nextCursor: hasMore ? String(photos[photos.length - 1].sort_order) : null,
  };
}

export async function countPhotos(): Promise<number> {
  const db = anonClient();
  if (!db) return 0;
  const { count, error } = await db
    .from("photos")
    .select("id", { count: "exact", head: true });
  if (error) return 0;
  return count ?? 0;
}
