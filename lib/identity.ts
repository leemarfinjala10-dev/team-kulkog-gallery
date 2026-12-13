"use client";

const CID_KEY = "tk-client-id";
const NICK_KEY = "tk-nickname";

const AVATAR_COLORS = [
  "#E8590C",
  "#FFC107",
  "#2E9E5B",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#F97316",
];

/** Stable per-browser id. Used to let a visitor delete their own comments. */
export function getClientId(): string {
  try {
    let id = localStorage.getItem(CID_KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `c_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      localStorage.setItem(CID_KEY, id);
    }
    return id;
  } catch {
    return `tmp_${Math.random().toString(36).slice(2)}`;
  }
}

export function getNickname(): string {
  try {
    return localStorage.getItem(NICK_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setNickname(name: string) {
  try {
    localStorage.setItem(NICK_KEY, name);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new CustomEvent("tk:nickname", { detail: name }));
}

export function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % 9973;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function initialOf(name: string): string {
  return (name.trim()[0] ?? "?").toUpperCase();
}
