"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";

/* The whole chat (and supabase-js) loads only when the button is tapped. */
const Chat = dynamic(() => import("@/components/Chat"), { ssr: false });

const SEEN_KEY = "tk-chat-seen";
const POLL_MS = 18_000;

export default function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const markSeen = useCallback(() => {
    try {
      localStorage.setItem(SEEN_KEY, new Date().toISOString());
    } catch {
      /* private mode */
    }
    setUnread(0);
  }, []);

  /* While the panel is closed we only ask for a number, every ~18s. */
  useEffect(() => {
    if (open) return;

    let cancelled = false;

    async function poll() {
      if (document.hidden || !navigator.onLine) return;
      let since = "";
      try {
        since = localStorage.getItem(SEEN_KEY) ?? "";
        if (!since) {
          markSeen();
          return;
        }
      } catch {
        return;
      }
      try {
        const res = await fetch(`/api/chat/unread?since=${encodeURIComponent(since)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { count?: number };
        if (!cancelled) setUnread(Math.min(data.count ?? 0, 99));
      } catch {
        /* offline: keep the old badge */
      }
    }

    const timer = setInterval(poll, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [open, markSeen]);

  return (
    <>
      {open && (
        <Chat
          onClose={() => {
            markSeen();
            setOpen(false);
          }}
        />
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mag-chat"
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg shadow-rust/25 transition-transform duration-150 active:scale-95"
          style={{
            backgroundImage: "linear-gradient(135deg,#E8590C 0%,#F97316 55%,#FFC107 100%)",
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.4-.7L3 21l1.8-4.4A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z" />
          </svg>
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-bg bg-rust px-1 text-[0.6rem] font-bold leading-none text-white">
              {unread}
            </span>
          )}
        </button>
      )}
    </>
  );
}
