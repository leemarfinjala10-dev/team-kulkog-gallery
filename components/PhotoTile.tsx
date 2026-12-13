"use client";

import { useState } from "react";
import type { Photo } from "@/lib/photos";
import { photoUrl } from "@/lib/supabase";

export default function PhotoTile({
  photo,
  index,
  onOpen,
}: {
  photo: Photo;
  index: number;
  onOpen: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const ratio = photo.width && photo.height ? photo.width / photo.height : 1;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="tile group relative mb-2 block w-full overflow-hidden rounded-xl bg-surface text-left shadow-sm ring-1 ring-line transition-transform duration-200 will-change-transform active:scale-[0.985] sm:rounded-2xl"
      aria-label={`Buksan ang larawan${photo.caption ? `: ${photo.caption}` : ""}`}
      style={{
        aspectRatio: ratio.toFixed(4),
        backgroundColor: photo.dominant_color ?? "#1a1a1a",
        backgroundImage: photo.blur ? `url("${photo.blur}")` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
        animationDelay: `${Math.min(index, 12) * 35}ms`,
      }}
    >
      <img
        src={photoUrl(photo.storage_prefix, "thumb")}
        alt={photo.caption ?? "Larawan ng TEAM KULKOG"}
        width={photo.width}
        height={photo.height}
        loading="lazy"
        decoding="async"
        fetchPriority={index < 2 ? "high" : "auto"}
        onLoad={() => setLoaded(true)}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        } rise`}
      />

      {photo.comments_count > 0 && (
        <span className="pointer-events-none absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[0.62rem] font-medium text-white backdrop-blur-sm">
          <svg
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.4-.7L3 21l1.8-4.4A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z" />
          </svg>
          {photo.comments_count}
        </span>
      )}
    </button>
  );
}
