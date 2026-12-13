"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  avatarColor,
  getClientId,
  getNickname,
  initialOf,
  setNickname as saveNickname,
} from "@/lib/identity";
import { newOutboxId, pushOutbox, readOutbox, removeOutbox } from "@/lib/outbox";
import { relativeTime } from "@/lib/time";
import { COMMENT_COOLDOWN_MS, MAX_COMMENT_LENGTH } from "@/lib/site";

type Row = {
  id: string;
  photo_id: string;
  nickname: string;
  text: string;
  client_id: string;
  created_at: string;
  failed?: boolean;
};

export default function Comments({
  photoId,
  onCountChange,
  onClose,
}: {
  photoId: string;
  onCountChange: (count: number) => void;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [admin, setAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [offlineError, setOfflineError] = useState(false);

  const [nickname, setNickname] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [text, setText] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const listRef = useRef<HTMLDivElement | null>(null);
  const clientId = useRef("");
  /* Kept in a ref so a new parent callback never restarts the loader. */
  const countChangeRef = useRef(onCountChange);
  countChangeRef.current = onCountChange;

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/comments?photo_id=${photoId}`, { cache: "no-store" });
      if (!res.ok) throw new Error("load");
      const data = (await res.json()) as { comments: Row[]; total: number; admin: boolean };
      setRows(data.comments);
      setTotal(data.total);
      setAdmin(Boolean(data.admin));
      countChangeRef.current(data.total);
      setOfflineError(false);
    } catch {
      setOfflineError(true);
    } finally {
      setLoading(false);
    }
  }, [photoId]);

  useEffect(() => {
    clientId.current = getClientId();
    setNickname(getNickname());
    load();
  }, [load]);

  /* Re-send anything that failed while the phone had no signal. */
  useEffect(() => {
    let cancelled = false;

    async function flush() {
      if (!navigator.onLine) return;
      const pending = readOutbox("comment").filter(
        (item) => item.payload.photo_id === photoId,
      );
      for (const item of pending) {
        try {
          const res = await fetch("/api/comments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item.payload),
          });
          if (res.ok) {
            removeOutbox(item.id);
            if (!cancelled) {
              setRows((current) => current.filter((row) => row.id !== item.id));
              await load();
            }
          }
        } catch {
          return;
        }
      }
    }

    flush();
    window.addEventListener("online", flush);
    return () => {
      cancelled = true;
      window.removeEventListener("online", flush);
    };
  }, [photoId, load]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [rows.length, loading]);

  async function post() {
    const body = text.trim();
    const name = nickname.trim();
    if (!body || cooldown > 0) return;

    if (!name) {
      setEditingName(true);
      return;
    }

    const outboxId = newOutboxId();
    const payload = {
      photo_id: photoId,
      nickname: name,
      text: body.slice(0, MAX_COMMENT_LENGTH),
      client_id: clientId.current,
    };

    const optimistic: Row = {
      id: outboxId,
      photo_id: photoId,
      nickname: name,
      text: payload.text,
      client_id: clientId.current,
      created_at: new Date().toISOString(),
    };

    setRows((current) => [...current, optimistic]);
    const optimisticTotal = total + 1;
    setTotal(optimisticTotal);
    countChangeRef.current(optimisticTotal);
    setText("");
    setCooldown(Math.ceil(COMMENT_COOLDOWN_MS / 1000));

    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("post");
      await load();
    } catch {
      pushOutbox({ id: outboxId, kind: "comment", payload, createdAt: Date.now() });
      setRows((current) =>
        current.map((row) => (row.id === outboxId ? { ...row, failed: true } : row)),
      );
    }
  }

  async function remove(id: string) {
    setRows((current) => current.filter((row) => row.id !== id));
    const nextTotal = Math.max(0, total - 1);
    setTotal(nextTotal);
    countChangeRef.current(nextTotal);
    try {
      await fetch(`/api/comments/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId.current }),
      });
    } catch {
      load();
    }
  }

  const canDelete = (row: Row) => admin || row.client_id === clientId.current;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="flex items-baseline gap-2">
          <h2 className="font-head text-sm font-bold uppercase tracking-[0.14em] text-fg">
            Mga Komento
          </h2>
          {total > 0 && <span className="text-[0.7rem] text-muted">{total}</span>}
        </div>
        <div className="flex items-center gap-1">
          {nickname && (
            <button
              type="button"
              onClick={() => setEditingName((value) => !value)}
              className="max-w-[9rem] truncate rounded-full border border-line px-2 py-0.5 text-[0.66rem] text-muted"
            >
              {nickname}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Isara ang mga komento"
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:text-rust"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
      </div>

      {editingName && (
        <form
          className="flex items-center gap-1.5 border-b border-line px-3 py-2"
          onSubmit={(event) => {
            event.preventDefault();
            const clean = nickname.trim().slice(0, 24);
            if (!clean) return;
            saveNickname(clean);
            setNickname(clean);
            setEditingName(false);
          }}
        >
          <input
            autoFocus
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={24}
            placeholder="Isulat ang pangalan mo"
            className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[0.78rem] text-fg placeholder:text-muted/70"
          />
          <button
            type="submit"
            className="rounded-lg bg-rust px-3 py-1.5 text-[0.72rem] font-semibold text-white"
          >
            I-save
          </button>
        </form>
      )}

      <div ref={listRef} className="no-scrollbar flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {loading ? (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex gap-2">
                <div className="h-7 w-7 shrink-0 rounded-full bg-line" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-2 w-20 rounded-full bg-line" />
                  <div className="h-2 w-full rounded-full bg-line" />
                </div>
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-[0.78rem] text-muted">
            Wala pang komento. Ikaw ang mauna!
          </p>
        ) : (
          rows.map((row) => (
            <div key={row.id} className="flex gap-2">
              <span
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.7rem] font-bold text-white"
                style={{ backgroundColor: avatarColor(row.nickname) }}
                aria-hidden="true"
              >
                {initialOf(row.nickname)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[0.74rem] font-semibold text-fg">
                    {row.nickname}
                  </span>
                  <span className="shrink-0 text-[0.62rem] text-muted">
                    {row.failed ? "" : relativeTime(row.created_at)}
                  </span>
                  {canDelete(row) && !row.failed && (
                    <button
                      type="button"
                      onClick={() => remove(row.id)}
                      className="ml-auto shrink-0 text-[0.62rem] text-muted hover:text-rust"
                    >
                      Burahin
                    </button>
                  )}
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[0.8rem] leading-snug text-fg/85">
                  {row.text}
                </p>
                {row.failed && (
                  <p className="mt-0.5 text-[0.62rem] text-rust">
                    Hindi pa naipapadala - susubukan ulit
                  </p>
                )}
              </div>
            </div>
          ))
        )}
        {offlineError && rows.length === 0 && (
          <p className="text-center text-[0.7rem] text-muted">
            Hindi makuha ang mga komento ngayon.
          </p>
        )}
      </div>

      <form
        className="border-t border-line px-2.5 py-2"
        onSubmit={(event) => {
          event.preventDefault();
          post();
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
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value.slice(0, MAX_COMMENT_LENGTH))}
            placeholder="Sumulat ng komento..."
            rows={1}
            className="max-h-24 min-h-[2.2rem] flex-1 resize-none rounded-xl border border-line bg-bg px-2.5 py-2 text-[0.8rem] leading-snug text-fg placeholder:text-muted/70"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                post();
              }
            }}
          />
          <button
            type="submit"
            disabled={!text.trim() || cooldown > 0}
            className="rounded-xl bg-rust px-3 py-2 text-[0.74rem] font-semibold text-white transition-opacity disabled:opacity-40"
          >
            {cooldown > 0 ? `${cooldown}s` : "Ipadala"}
          </button>
        </div>
        {text.length > MAX_COMMENT_LENGTH - 60 && (
          <p className="mt-1 text-right text-[0.6rem] text-muted">
            {text.length}/{MAX_COMMENT_LENGTH}
          </p>
        )}
      </form>
    </div>
  );
}
