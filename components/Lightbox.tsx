"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Reactions from "@/components/Reactions";
import type { Photo } from "@/lib/photos";
import { photoUrl } from "@/lib/supabase";
import { shortDate } from "@/lib/time";

/* Comments (and their composer) download only when the panel is opened. */
const Comments = dynamic(() => import("@/components/Comments"), { ssr: false });

type Zoom = { s: number; x: number; y: number };
const RESET: Zoom = { s: 1, x: 0, y: 0 };

export default function Lightbox({
  photos,
  index,
  hasMore,
  onNeedMore,
  onIndexChange,
  onClose,
  onCountChange,
}: {
  photos: Photo[];
  index: number;
  hasMore: boolean;
  onNeedMore: () => void;
  onIndexChange: (next: number) => void;
  onClose: () => void;
  onCountChange: (photoId: string, count: number) => void;
}) {
  const photo = photos[index];
  const [zoom, setZoom] = useState<Zoom>(RESET);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [slow, setSlow] = useState(false);
  const [count, setCount] = useState(photo?.comments_count ?? 0);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ startX: 0, startY: 0, baseX: 0, baseY: 0, startDist: 0, startScale: 1 });
  const lastTap = useRef(0);

  useEffect(() => {
    setSlow(document.documentElement.dataset.net === "slow");
  }, []);

  useEffect(() => {
    setZoom(RESET);
    setCount(photo?.comments_count ?? 0);
  }, [photo?.id, photo?.comments_count]);

  /* Lock page scroll while the lightbox is open. */
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const go = useCallback(
    (delta: number) => {
      const next = index + delta;
      if (next < 0) return;
      if (next >= photos.length) {
        if (hasMore) onNeedMore();
        return;
      }
      onIndexChange(next);
    },
    [hasMore, index, onIndexChange, onNeedMore, photos.length],
  );

  /* Keyboard, only on devices with a keyboard. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  /* Preload only the next and previous photo, and never on slow links. */
  useEffect(() => {
    if (slow || !photo) return;
    const neighbours = [photos[index + 1], photos[index - 1]].filter(Boolean);
    const images = neighbours.map((neighbour) => {
      const img = new Image();
      img.src = photoUrl(neighbour.storage_prefix, "full");
      return img;
    });
    return () => {
      for (const img of images) img.src = "";
    };
  }, [index, photos, photo, slow]);

  function onPointerDown(event: React.PointerEvent) {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    gesture.current.startX = event.clientX;
    gesture.current.startY = event.clientY;
    gesture.current.baseX = zoom.x;
    gesture.current.baseY = zoom.y;
    if (points.length === 2) {
      gesture.current.startDist = Math.hypot(
        points[0].x - points[1].x,
        points[0].y - points[1].y,
      );
      gesture.current.startScale = zoom.s;
    }
  }

  function onPointerMove(event: React.PointerEvent) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];

    if (points.length >= 2 && gesture.current.startDist > 0) {
      const distance = Math.hypot(
        points[0].x - points[1].x,
        points[0].y - points[1].y,
      );
      const scale = Math.min(
        4,
        Math.max(1, (gesture.current.startScale * distance) / gesture.current.startDist),
      );
      setZoom((current) => ({ ...current, s: scale }));
      return;
    }

    if (zoom.s > 1.02) {
      setZoom((current) => ({
        ...current,
        x: gesture.current.baseX + (event.clientX - gesture.current.startX),
        y: gesture.current.baseY + (event.clientY - gesture.current.startY),
      }));
    }
  }

  function onPointerUp(event: React.PointerEvent) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) gesture.current.startDist = 0;

    if (pointers.current.size > 0) return;

    const dx = event.clientX - gesture.current.startX;
    const dy = event.clientY - gesture.current.startY;
    const tap = Math.abs(dx) < 10 && Math.abs(dy) < 10;
    const now = Date.now();

    if (tap && now - lastTap.current < 300) {
      lastTap.current = 0;
      setZoom((current) => (current.s > 1 ? RESET : { s: 2.4, x: 0, y: 0 }));
      return;
    }
    lastTap.current = now;

    if (zoom.s > 1.02) return;
    if (Math.abs(dx) > 55 && Math.abs(dy) < 70) {
      go(dx < 0 ? 1 : -1);
      return;
    }
    if (zoom.s !== 1 || zoom.x !== 0 || zoom.y !== 0) setZoom(RESET);
  }

  if (!photo) return null;

  const source = photoUrl(photo.storage_prefix, slow ? "thumb" : "full");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buong larawan"
      className="fade fixed inset-0 z-50 flex flex-col bg-[#0b0b0b] text-paper"
    >
      <div className="flex items-start justify-between gap-3 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
        <div className="min-w-0">
          <p className="font-head text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-paper/45">
            {index + 1} / {photos.length}
            {hasMore ? "+" : ""}
          </p>
          {photo.caption && (
            <p className="mt-0.5 truncate font-head text-base font-semibold leading-tight text-paper/90">
              {photo.caption}
            </p>
          )}
          <p className="text-[0.66rem] text-paper/40">{shortDate(photo.created_at)}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Isara"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-paper/80 transition-colors hover:border-rust hover:text-rust"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            className="relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div
              className="absolute inset-0 opacity-40"
              style={{
                backgroundColor: photo.dominant_color ?? "#0b0b0b",
                backgroundImage: photo.blur ? `url("${photo.blur}")` : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
              aria-hidden="true"
            />
            <img
              key={photo.id}
              src={source}
              alt={photo.caption ?? "Larawan ng TEAM KULKOG"}
              className="fade relative max-h-full max-w-full object-contain"
              style={{
                transform: `translate3d(${zoom.x}px, ${zoom.y}px, 0) scale(${zoom.s})`,
                transformOrigin: "center",
                willChange: zoom.s > 1 ? "transform" : "auto",
              }}
              draggable={false}
            />

            <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2 py-1 font-logo text-[0.6rem] tracking-wide text-paper/75">
              <span className="h-1.5 w-1.5 rounded-full bg-safety" aria-hidden="true" />
              TEAM KULKOG
            </span>

            {index > 0 && (
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Dating larawan"
                className="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/35 text-paper/70 transition-colors hover:border-safety hover:text-safety md:flex"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
            )}
            {index < photos.length - 1 && (
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Susunod na larawan"
                className="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/35 text-paper/70 transition-colors hover:border-safety hover:text-safety md:flex"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-5">
            <Reactions photoId={photo.id} initial={photo.reactions ?? {}} />
            <button
              type="button"
              onClick={() => setCommentsOpen((open) => !open)}
              aria-expanded={commentsOpen}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.72rem] font-medium transition-colors ${
                commentsOpen
                  ? "border-rust bg-rust text-white"
                  : "border-white/15 text-paper/75 hover:border-rust hover:text-rust"
              }`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.4-.7L3 21l1.8-4.4A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z" />
              </svg>
              Mga Komento
              {count > 0 && (
                <span className="rounded-full bg-white/15 px-1.5 text-[0.62rem] leading-4">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>

        {commentsOpen && (
          <div className="sheet-up fixed inset-x-0 bottom-0 z-[60] flex max-h-[40svh] flex-col overflow-hidden rounded-t-2xl border-t border-line bg-surface text-fg lg:static lg:z-auto lg:max-h-none lg:w-[380px] lg:shrink-0 lg:rounded-none lg:border-l lg:border-t-0">
            <Comments
              photoId={photo.id}
              onCountChange={(next) => {
                setCount(next);
                onCountChange(photo.id, next);
              }}
              onClose={() => setCommentsOpen(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
