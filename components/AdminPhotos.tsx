"use client";

import type { Dispatch, SetStateAction } from "react";
import type { Photo } from "@/lib/photos";
import { photoUrl } from "@/lib/supabase";
import { shortDate } from "@/lib/time";

/** Photo manager: captions, order and delete. */
export default function AdminPhotos({
  photos,
  captions,
  setCaptions,
  onSaveCaption,
  onMove,
  onRemove,
}: {
  photos: Photo[];
  captions: Record<string, string>;
  setCaptions: Dispatch<SetStateAction<Record<string, string>>>;
  onSaveCaption: (id: string) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  onRemove: (id: string) => void;
}) {
  if (photos.length === 0) {
    return <p className="text-[0.78rem] text-muted">Wala pang larawan. Mag-upload muna.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {photos.map((photo, index) => (
        <div key={photo.id} className="flex gap-2.5 rounded-xl border border-line bg-surface p-2.5">
          <img
            src={photoUrl(photo.storage_prefix, "thumb")}
            alt=""
            width={64}
            height={64}
            loading="lazy"
            decoding="async"
            className="h-16 w-16 shrink-0 rounded-lg object-cover"
            style={{ backgroundColor: photo.dominant_color ?? "#1a1a1a" }}
          />
          <div className="min-w-0 flex-1">
            <input
              value={captions[photo.id] ?? ""}
              onChange={(event) =>
                setCaptions((current) => ({ ...current, [photo.id]: event.target.value }))
              }
              onBlur={() => onSaveCaption(photo.id)}
              placeholder="Caption (opsyonal)"
              maxLength={200}
              className="w-full rounded-lg border border-line bg-bg px-2 py-1 text-[0.74rem] text-fg"
            />
            <p className="mt-1 text-[0.62rem] text-muted">
              {shortDate(photo.created_at)} · {photo.comments_count} komento
            </p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onMove(photo.id, "up")}
                disabled={index === 0}
                className="rounded-md border border-line px-1.5 py-0.5 text-[0.62rem] text-muted disabled:opacity-30"
                aria-label="Iakyat"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => onMove(photo.id, "down")}
                disabled={index === photos.length - 1}
                className="rounded-md border border-line px-1.5 py-0.5 text-[0.62rem] text-muted disabled:opacity-30"
                aria-label="Ibaba"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => onRemove(photo.id)}
                className="ml-auto rounded-md border border-rust/40 px-2 py-0.5 text-[0.62rem] font-semibold text-rust"
              >
                Burahin
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
