"use client";

/**
 * Tiny offline outbox. Failed comments / chat messages are kept in
 * localStorage and re-sent automatically when the browser is back online.
 */
export type OutboxKind = "comment" | "chat";

export type OutboxItem = {
  id: string;
  kind: OutboxKind;
  payload: Record<string, unknown>;
  createdAt: number;
};

const KEY = "tk-outbox";

function readAll(): OutboxItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OutboxItem[]) : [];
  } catch {
    return [];
  }
}

function writeAll(items: OutboxItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(-40)));
  } catch {
    /* storage full or private mode */
  }
}

export function readOutbox(kind: OutboxKind): OutboxItem[] {
  return readAll().filter((item) => item.kind === kind);
}

export function pushOutbox(item: OutboxItem) {
  writeAll([...readAll(), item]);
}

export function removeOutbox(id: string) {
  writeAll(readAll().filter((item) => item.id !== id));
}

export function newOutboxId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `o_${Math.random().toString(36).slice(2)}`;
}
