"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import {
  avatarColor,
  getClientId,
  getNickname,
  initialOf,
  setNickname as saveNickname,
} from "@/lib/identity";
import { newOutboxId, pushOutbox, readOutbox, removeOutbox } from "@/lib/outbox";
import { relativeTime } from "@/lib/time";
import { MAX_CHAT_LENGTH } from "@/lib/site";

type Row = {
  id: string;
  nickname: string;
  text: string;
  client_id: string;
  created_at: string;
  failed?: boolean;
};

const SEEN_KEY = "tk-chat-seen";

export default function Chat({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [nickname, setNickname] = useState("");
  const [text, setText] = useState("");
  const [live, setLive] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const clientId = useRef("");
  const supabaseRef = useRef<SupabaseClient | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const load = useCallback(async (before?: string) => {
    try {
      const res = await fetch(
        `/api/chat${before ? `?before=${encodeURIComponent(before)}` : ""}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("load");
      const data = (await res.json()) as {
        messages: Row[];
        nextCursor: string | null;
        admin: boolean;
      };
      setAdmin(Boolean(data.admin));
      if (before) {
        setRows((current) => {
          const seen = new Set(current.map((row) => row.id));
          return [...data.messages.filter((row) => !seen.has(row.id)), ...current].slice(0, 200);
        });
      } else {
        setRows((current) => {
          const pending = current.filter((row) => row.failed);
          return [...data.messages, ...pending].slice(-200);
        });
      }
      setCursor(data.nextCursor);
    } catch {
      /* offline: keep what we have */
    } finally {
      setLoading(false);
      setLoadingOlder(false);
    }
  }, []);

  useEffect(() => {
    clientId.current = getClientId();
    setNickname(getNickname());
    load();
    try {
      localStorage.setItem(SEEN_KEY, new Date().toISOString());
    } catch {
      /* ignore */
    }
  }, [load]);

  /* Realtime only while the panel is open. */
  useEffect(() => {
    let cancelled = false;

    async function connect() {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !key) return;
      const { createClient } = await import("@supabase/supabase-js");
      if (cancelled) return;
      const client = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      supabaseRef.current = client;
      const channel = client
        .channel("tk-chat-panel")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages" },
          (payload) => {
            const row = payload.new as Row;
            setRows((current) =>
              current.some((item) => item.id === row.id)
                ? current
                : [...current, row].slice(-200),
            );
            try {
              localStorage.setItem(SEEN_KEY, new Date().toISOString());
            } catch {
              /* ignore */
            }
          },
        )
        .subscribe((status) => {
          if (!cancelled) setLive(status === "SUBSCRIBED");
        });
      channelRef.current = channel;
    }

    connect();

    return () => {
      cancelled = true;
      setLive(false);
      channelRef.current?.unsubscribe();
      channelRef.current = null;
      supabaseRef.current?.removeAllChannels();
      supabaseRef.current = null;
    };
  }, []);

  /* Re-send failed messages when the phone is online again. */
  useEffect(() => {
    async function flush() {
      if (!navigator.onLine) return;
      for (const item of readOutbox("chat")) {
        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item.payload),
          });
          if (!res.ok) continue;
          removeOutbox(item.id);
          setRows((current) => current.filter((row) => row.id !== item.id));
          load();
        } catch {
          return;
        }
      }
    }
    flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [load]);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [rows.length, loading]);

  async function send() {
    const body = text.trim();
    const name = nickname.trim();
    if (!body || !name) return;

    const outboxId = newOutboxId();
    const payload = {
      nickname: name,
      text: body.slice(0, MAX_CHAT_LENGTH),
      client_id: clientId.current,
    };

    setRows((current) =>
      [
        ...current,
        {
          id: outboxId,
          nickname: name,
          text: payload.text,
          client_id: clientId.current,
          created_at: new Date().toISOString(),
        },
      ].slice(-200),
    );
    setText("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("post");
      const data = (await res.json()) as { message: Row };
      setRows((current) =>
        current.map((row) => (row.id === outboxId ? data.message : row)),
      );
    } catch {
      pushOutbox({ id: outboxId, kind: "chat", payload, createdAt: Date.now() });
      setRows((current) =>
        current.map((row) => (row.id === outboxId ? { ...row, failed: true } : row)),
      );
    }
  }

  async function remove(id: string) {
    setRows((current) => current.filter((row) => row.id !== id));
    try {
      const res = await fetch(`/api/chat/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId.current }),
      });
      if (!res.ok) load();
    } catch {
      load();
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Chat ng OLD LANDFILL FIGHTERS"
      className="slide-in fixed inset-x-0 bottom-0 flex h-[40svh] flex-col overflow-hidden rounded-t-2xl border border-line glass shadow-2xl sm:inset-x-auto sm:bottom-20 sm:right-4 sm:h-[min(70vh,560px)] sm:w-[370px] sm:rounded-2xl"
      style={{ zIndex: 45 }}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <div className="min-w-0">
          <h2 className="truncate font-head text-[0.82rem] font-bold uppercase tracking-[0.12em] text-fg">
            Chat ng OLD LANDFILL FIGHTERS
          </h2>
          <p className="flex items-center gap-1 text-[0.6rem] text-muted">
            <span
              className={`h-1.5 w-1.5 rounded-full ${live ? "bg-recycle" : "bg-safety"}`}
              aria-hidden="true"
            />
            {live ? "Live" : "Naka-connect"}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            aria-label="I-minimize ang chat"
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:text-rust"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M6 12h12" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Isara ang chat"
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:text-rust"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
      </div>

      <div ref={listRef} className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto px-3 py-2.5">
        {cursor && (
          <div className="flex justify-center pb-1">
            <button
              type="button"
              onClick={() => {
                setLoadingOlder(true);
                load(cursor);
              }}
              className="rounded-full border border-line px-3 py-1 text-[0.66rem] text-muted hover:text-rust"
            >
              {loadingOlder ? "Naglo-load..." : "Magpakita pa"}
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex gap-2">
                <div className="h-6 w-6 shrink-0 rounded-full bg-line" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-2 w-16 rounded-full bg-line" />
                  <div className="h-2 w-3/4 rounded-full bg-line" />
                </div>
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-[0.78rem] text-muted">
            Wala pang mensahe. Mag-hi ka na!
          </p>
        ) : (
          rows.map((row) => (
            <div key={row.id} className="group flex gap-2">
              <span
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.62rem] font-bold text-white"
                style={{ backgroundColor: avatarColor(row.nickname) }}
                aria-hidden="true"
              >
                {initialOf(row.nickname)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[0.7rem] font-semibold text-fg">
                    {row.nickname}
                  </span>
                  <span className="shrink-0 text-[0.58rem] text-muted">
                    {row.failed ? "" : relativeTime(row.created_at)}
                  </span>
                  {admin && !row.failed && (
                    <button
                      type="button"
                      onClick={() => remove(row.id)}
                      className="ml-auto shrink-0 text-[0.58rem] text-muted hover:text-rust"
                    >
                      Burahin
                    </button>
                  )}
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[0.78rem] leading-snug text-fg/85">
                  {row.text}
                </p>
                {row.failed && (
                  <p className="mt-0.5 text-[0.6rem] text-rust">
                    Hindi pa naipapadala - susubukan ulit
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <form
        className="border-t border-line px-2.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        {!nickname && (
          <input
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={24}
            placeholder="Isulat ang pangalan mo"
            className="mb-1.5 w-full rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[0.78rem] text-fg placeholder:text-muted/70"
          />
        )}
        <div className="flex items-end gap-1.5">
          <input
            value={text}
            onChange={(event) => setText(event.target.value.slice(0, MAX_CHAT_LENGTH))}
            placeholder="Mag-chat..."
            className="min-h-[2.2rem] flex-1 rounded-xl border border-line bg-bg px-2.5 py-2 text-[0.8rem] text-fg placeholder:text-muted/70"
            onFocus={() => {
              const name = nickname.trim();
              if (name) saveNickname(name);
            }}
          />
          <button
            type="submit"
            disabled={!text.trim() || !nickname.trim()}
            className="rounded-xl bg-rust px-3 py-2 text-[0.74rem] font-semibold text-white transition-opacity disabled:opacity-40"
          >
            Ipadala
          </button>
        </div>
      </form>
    </div>
  );
}
