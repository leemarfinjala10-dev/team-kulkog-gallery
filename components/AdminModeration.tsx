"use client";

import { useCallback, useEffect, useState } from "react";
import { shortDate } from "@/lib/time";

type ModerationComment = {
  id: string;
  photo_id: string;
  nickname: string;
  text: string;
  created_at: string;
};

type ModerationMessage = {
  id: string;
  nickname: string;
  text: string;
  created_at: string;
};

/** Moderation tab: delete any comment or chat message. */
export default function AdminModeration() {
  const [comments, setComments] = useState<ModerationComment[]>([]);
  const [messages, setMessages] = useState<ModerationMessage[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/moderation", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        comments: ModerationComment[];
        messages: ModerationMessage[];
      };
      setComments(data.comments);
      setMessages(data.messages);
    } catch {
      /* offline */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function removeComment(id: string) {
    setComments((current) => current.filter((comment) => comment.id !== id));
    await fetch(`/api/comments/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: "" }),
    }).catch(() => undefined);
  }

  async function removeMessage(id: string) {
    setMessages((current) => current.filter((message) => message.id !== id));
    await fetch(`/api/chat/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: "" }),
    }).catch(() => undefined);
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section>
        <h2 className="mb-2 font-head text-sm font-bold uppercase tracking-wide">Mga Komento</h2>
        <div className="space-y-2">
          {comments.length === 0 && <p className="text-[0.74rem] text-muted">Wala pang komento.</p>}
          {comments.map((comment) => (
            <div key={comment.id} className="rounded-xl border border-line bg-surface p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[0.7rem] font-semibold">{comment.nickname}</p>
                <button
                  type="button"
                  onClick={() => removeComment(comment.id)}
                  className="shrink-0 text-[0.62rem] font-semibold text-rust"
                >
                  Burahin
                </button>
              </div>
              <p className="mt-0.5 break-words text-[0.74rem] text-fg/80">{comment.text}</p>
              <p className="mt-1 text-[0.6rem] text-muted">{shortDate(comment.created_at)}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-head text-sm font-bold uppercase tracking-wide">Chat</h2>
        <div className="space-y-2">
          {messages.length === 0 && <p className="text-[0.74rem] text-muted">Wala pang mensahe.</p>}
          {messages.map((message) => (
            <div key={message.id} className="rounded-xl border border-line bg-surface p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[0.7rem] font-semibold">{message.nickname}</p>
                <button
                  type="button"
                  onClick={() => removeMessage(message.id)}
                  className="shrink-0 text-[0.62rem] font-semibold text-rust"
                >
                  Burahin
                </button>
              </div>
              <p className="mt-0.5 break-words text-[0.74rem] text-fg/80">{message.text}</p>
              <p className="mt-1 text-[0.6rem] text-muted">{shortDate(message.created_at)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
