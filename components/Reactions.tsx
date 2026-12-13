"use client";

import { useEffect, useState } from "react";
import { REACTIONS, type ReactionEmoji } from "@/lib/site";

const STORE_KEY = "tk-reactions";

type Counts = Record<string, number>;

function readMine(): Record<string, ReactionEmoji[]> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeMine(map: Record<string, ReactionEmoji[]>) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

/** Quick reactions with an optimistic update and a quiet rollback. */
export default function Reactions({
  photoId,
  initial,
}: {
  photoId: string;
  initial: Counts;
}) {
  const [counts, setCounts] = useState<Counts>(initial);
  const [mine, setMine] = useState<ReactionEmoji[]>([]);

  useEffect(() => {
    setCounts(initial);
    setMine(readMine()[photoId] ?? []);
  }, [initial, photoId]);

  async function toggle(emoji: ReactionEmoji) {
    const active = mine.includes(emoji);
    const delta = active ? -1 : 1;

    setMine((current) =>
      active ? current.filter((item) => item !== emoji) : [...current, emoji],
    );
    setCounts((current) => ({
      ...current,
      [emoji]: Math.max(0, (current[emoji] ?? 0) + delta),
    }));

    const mineMap = readMine();
    const nextMine = active
      ? (mineMap[photoId] ?? []).filter((item) => item !== emoji)
      : [...(mineMap[photoId] ?? []), emoji];
    mineMap[photoId] = nextMine;
    writeMine(mineMap);

    try {
      const res = await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo_id: photoId, emoji, delta }),
      });
      if (res.ok) {
        const data = (await res.json()) as { counts?: Counts };
        if (data.counts) setCounts(data.counts);
      }
    } catch {
      /* keep the local count; a later tap will try again */
    }
  }

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label="Mga reaksyon">
      {REACTIONS.map((emoji) => {
        const active = mine.includes(emoji);
        const value = counts[emoji] ?? 0;
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => toggle(emoji)}
            aria-pressed={active}
            aria-label={`${emoji} ${value}`}
            className={`flex items-center gap-1 rounded-full border px-2 py-1 text-[0.8rem] leading-none transition-transform duration-150 active:scale-90 ${
              active
                ? "border-rust bg-rust/20 text-paper"
                : "border-white/15 text-paper/70 hover:border-white/35"
            }`}
          >
            <span aria-hidden="true">{emoji}</span>
            {value > 0 && (
              <span className="text-[0.62rem] tabular-nums text-paper/80">{value}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
