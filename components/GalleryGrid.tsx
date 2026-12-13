"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import PhotoTile from "@/components/PhotoTile";
import type { Photo } from "@/lib/photos";

/* Lightbox + comments + reactions live in their own chunks and are
   downloaded only after the first tap. */
const Lightbox = dynamic(() => import("@/components/Lightbox"), { ssr: false });

export default function GalleryGrid({
  initialPhotos,
  initialCursor,
}: {
  initialPhotos: Photo[];
  initialCursor: string | null;
}) {
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loading, setLoading] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const sentinel = useRef<HTMLDivElement | null>(null);
  const inflight = useRef(false);

  const loadMore = useCallback(async () => {
    if (!cursor || inflight.current) return;
    inflight.current = true;
    setLoading(true);
    try {
      const res = await fetch(`/api/photos?cursor=${encodeURIComponent(cursor)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          photos: Photo[];
          nextCursor: string | null;
        };
        setPhotos((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...data.photos.filter((p) => !seen.has(p.id))];
        });
        setCursor(data.nextCursor);
      }
    } catch {
      /* keep the button so the visitor can retry */
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  }, [cursor]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || !cursor) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, loadMore]);

  const handleCountChange = useCallback((photoId: string, count: number) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, comments_count: count } : p)),
    );
  }, []);

  return (
    <>
      <div className="columns-2 gap-2 sm:columns-3 sm:gap-3 lg:columns-4">
        {photos.map((photo, index) => (
          <PhotoTile
            key={photo.id}
            photo={photo}
            index={index}
            onOpen={() => setOpenIndex(index)}
          />
        ))}
      </div>

      {cursor && (
        <div ref={sentinel} className="mt-4 flex justify-center pb-2">
          {loading ? (
            <div className="flex w-full max-w-sm flex-col gap-2" aria-hidden="true">
              <div className="skeleton h-9 rounded-full bg-surface" />
            </div>
          ) : (
            <button
              type="button"
              onClick={loadMore}
              className="rounded-full border border-line bg-surface px-6 py-2.5 font-head text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-fg/80 transition-colors hover:border-rust hover:text-rust"
            >
              Magpakita pa
            </button>
          )}
        </div>
      )}

      {openIndex !== null && (
        <Lightbox
          photos={photos}
          index={openIndex}
          hasMore={Boolean(cursor)}
          onNeedMore={loadMore}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
          onCountChange={handleCountChange}
        />
      )}
    </>
  );
}
