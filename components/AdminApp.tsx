"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Photo } from "@/lib/photos";
import { processImage, webpSupported } from "@/lib/image";
import AdminPhotos from "@/components/AdminPhotos";
import AdminModeration from "@/components/AdminModeration";

type QueueItem = {
  id: string;
  file: File;
  caption: string;
  status: "waiting" | "working" | "uploading" | "done" | "error";
  progress: number;
  error?: string;
};

type Session = {
  admin: boolean;
  passwordSet: boolean;
  databaseReady: boolean;
};

const TABS = [
  { key: "upload", label: "I-upload" },
  { key: "photos", label: "Mga Larawan" },
  { key: "moderate", label: "Moderate" },
] as const;

type Tab = (typeof TABS)[number]["key"];

function uploadWithProgress(
  form: FormData,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/photos");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      let message = "Hindi na-upload.";
      try {
        message = JSON.parse(xhr.responseText).error ?? message;
      } catch {
        /* keep default */
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Walang signal. Subukan ulit."));
    xhr.send(form);
  });
}

export default function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [tab, setTab] = useState<Tab>("upload");

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState("");

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [captions, setCaptions] = useState<Record<string, string>>({});

  const queueRef = useRef<QueueItem[]>([]);
  const running = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const updateQueue = useCallback((updater: (current: QueueItem[]) => QueueItem[]) => {
    queueRef.current = updater(queueRef.current);
    setQueue(queueRef.current);
  }, []);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/session", { cache: "no-store" });
      setSession((await res.json()) as Session);
    } catch {
      setSession({ admin: false, passwordSet: true, databaseReady: false });
    }
  }, []);

  const loadPhotos = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/photos", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { photos: Photo[] };
      setPhotos(data.photos);
      setCaptions(
        Object.fromEntries(data.photos.map((photo) => [photo.id, photo.caption ?? ""])),
      );
    } catch {
      /* offline */
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (!session?.admin) return;
    loadPhotos();
  }, [session?.admin, loadPhotos]);

  const uploadOne = useCallback(
    async (id: string) => {
      const item = queueRef.current.find((entry) => entry.id === id);
      if (!item) return;

      try {
        updateQueue((current) =>
          current.map((entry) =>
            entry.id === id
              ? { ...entry, status: "working", progress: 3, error: undefined }
              : entry,
          ),
        );

        const processed = await processImage(item.file);
        const form = new FormData();
        form.append("tiny", processed.tiny, "tiny.webp");
        form.append("thumb", processed.thumb, "thumb.webp");
        form.append("full", processed.full, "full.webp");
        form.append("caption", item.caption);
        form.append("width", String(processed.width));
        form.append("height", String(processed.height));
        form.append("blur", processed.blur);
        form.append("dominant_color", processed.dominant);

        updateQueue((current) =>
          current.map((entry) =>
            entry.id === id ? { ...entry, status: "uploading", progress: 5 } : entry,
          ),
        );

        await uploadWithProgress(form, (percent) => {
          updateQueue((current) =>
            current.map((entry) =>
              entry.id === id ? { ...entry, progress: percent } : entry,
            ),
          );
        });

        updateQueue((current) =>
          current.map((entry) =>
            entry.id === id ? { ...entry, status: "done", progress: 100 } : entry,
          ),
        );
        await loadPhotos();
      } catch (error) {
        updateQueue((current) =>
          current.map((entry) =>
            entry.id === id
              ? {
                  ...entry,
                  status: "error",
                  error: error instanceof Error ? error.message : "May error.",
                }
              : entry,
          ),
        );
      }
    },
    [loadPhotos, updateQueue],
  );

  const runQueue = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      for (;;) {
        const next = queueRef.current.find((item) => item.status === "waiting");
        if (!next) break;
        await uploadOne(next.id);
      }
    } finally {
      running.current = false;
    }
  }, [uploadOne]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    if (!webpSupported()) {
      setNotice("Hindi supported ng browser na ito ang WebP. Mag-update ng browser.");
      return;
    }
    setNotice("");
    const items: QueueItem[] = [];
    for (const file of Array.from(list)) {
      if (!file.type.startsWith("image/")) continue;
      items.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        caption: "",
        status: "waiting",
        progress: 0,
      });
    }
    if (items.length === 0) return;
    updateQueue((current) => [...current, ...items]);
    setTimeout(runQueue, 0);
  }

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setLoginError(data.error ?? "Mali ang password.");
        return;
      }
      setPassword("");
      await loadSession();
    } catch {
      setLoginError("Walang signal. Subukan ulit.");
    }
  }

  async function saveCaption(id: string) {
    const caption = captions[id] ?? "";
    try {
      const res = await fetch("/api/admin/photos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, caption }),
      });
      if (!res.ok) throw new Error("save");
      setPhotos((current) =>
        current.map((photo) => (photo.id === id ? { ...photo, caption } : photo)),
      );
      setNotice("Na-save ang caption.");
    } catch {
      setNotice("Hindi na-save ang caption.");
    }
  }

  async function move(id: string, direction: "up" | "down") {
    setPhotos((current) => {
      const index = current.findIndex((photo) => photo.id === id);
      const target = direction === "up" ? index - 1 : index + 1;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    try {
      await fetch("/api/admin/photos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, direction }),
      });
    } catch {
      setNotice("Hindi naayos ang pagkakasunod. Subukan ulit.");
    }
  }

  async function removePhoto(id: string) {
    if (!window.confirm("Burahin ang larawang ito? Hindi na ito maibabalik.")) return;
    setPhotos((current) => current.filter((photo) => photo.id !== id));
    try {
      await fetch(`/api/admin/photos?id=${id}`, { method: "DELETE" });
    } catch {
      setNotice("Hindi nabura ang larawan. Subukan ulit.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    setSession({ admin: false, passwordSet: true, databaseReady: true });
  }

  if (!session) {
    return (
      <div className="space-y-3" aria-hidden="true">
        <div className="skeleton h-8 w-40 rounded-lg bg-surface" />
        <div className="skeleton h-32 rounded-2xl bg-surface" />
      </div>
    );
  }

  if (!session.admin) {
    return (
      <div className="mx-auto mt-8 w-full max-w-sm rounded-2xl border border-line bg-surface p-5">
        <h1 className="font-head text-xl font-bold uppercase tracking-wide">Admin</h1>
        <p className="mt-1 text-[0.78rem] text-muted">Para sa owner lang ito.</p>
        {!session.passwordSet && (
          <p className="mt-3 rounded-lg bg-rust/10 px-3 py-2 text-[0.72rem] text-rust">
            Wala pang ADMIN_PASSWORD sa environment variables.
          </p>
        )}
        <form onSubmit={login} className="mt-4 space-y-2.5">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            className="w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-fg"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-rust px-3 py-2.5 text-sm font-semibold text-white"
          >
            Pumasok
          </button>
        </form>
        {loginError && <p className="mt-2 text-[0.72rem] text-rust">{loginError}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-head text-xl font-bold uppercase tracking-wide">Admin</h1>
          <p className="text-[0.72rem] text-muted">{photos.length} larawan</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-full border border-line px-3 py-1.5 text-[0.72rem] text-muted hover:text-rust"
        >
          Log out
        </button>
      </div>

      {!session.databaseReady && (
        <p className="rounded-xl bg-rust/10 px-3 py-2 text-[0.74rem] text-rust">
          Kulang ang Supabase keys. Ilagay ang NEXT_PUBLIC_SUPABASE_URL,
          NEXT_PUBLIC_SUPABASE_ANON_KEY at SUPABASE_SERVICE_ROLE_KEY.
        </p>
      )}
      {notice && (
        <p className="rounded-xl bg-recycle/10 px-3 py-2 text-[0.74rem] text-recycle">{notice}</p>
      )}

      <div className="flex gap-1 rounded-full border border-line p-1">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`flex-1 rounded-full px-3 py-1.5 text-[0.74rem] font-semibold transition-colors ${
              tab === item.key ? "bg-rust text-white" : "text-muted hover:text-fg"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "upload" && (
        <div className="space-y-3">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              addFiles(event.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors ${
              dragging ? "border-rust bg-rust/5" : "border-line bg-surface"
            }`}
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-rust"
              aria-hidden="true"
            >
              <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
              <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
            </svg>
            <p className="mt-2 font-head text-sm font-semibold uppercase tracking-wide">
              I-drop ang mga larawan dito
            </p>
            <p className="mt-1 text-[0.72rem] text-muted">
              Marami nang sabay. Awtomatikong niliit bawat file bago i-upload.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => addFiles(event.target.files)}
            />
          </div>

          {queue.length > 0 && (
            <div className="space-y-2">
              {queue.map((item) => (
                <div key={item.id} className="rounded-xl border border-line bg-surface p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 flex-1 truncate text-[0.74rem] text-fg/85">
                      {item.file.name}
                    </p>
                    <span className="shrink-0 text-[0.66rem] text-muted">
                      {item.status === "done"
                        ? "Tapos"
                        : item.status === "error"
                          ? "Error"
                          : item.status === "working"
                            ? "Nag-aayos..."
                            : `${item.progress}%`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        item.status === "error" ? "bg-rust" : "bg-recycle"
                      }`}
                      style={{ width: `${Math.max(2, item.progress)}%` }}
                    />
                  </div>
                  {item.status === "error" && (
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="text-[0.66rem] text-rust">{item.error}</p>
                      <button
                        type="button"
                        onClick={() => {
                          updateQueue((current) =>
                            current.map((entry) =>
                              entry.id === item.id
                                ? { ...entry, status: "waiting", progress: 0, error: undefined }
                                : entry,
                            ),
                          );
                          setTimeout(runQueue, 0);
                        }}
                        className="shrink-0 text-[0.66rem] font-semibold text-recycle"
                      >
                        Subukan ulit
                      </button>
                    </div>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  updateQueue((current) => current.filter((item) => item.status !== "done"));
                }}
                className="text-[0.7rem] text-muted hover:text-rust"
              >
                Linisin ang tapos na
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "photos" && (
        <AdminPhotos
          photos={photos}
          captions={captions}
          setCaptions={setCaptions}
          onSaveCaption={saveCaption}
          onMove={move}
          onRemove={removePhoto}
        />
      )}

      {tab === "moderate" && <AdminModeration />}
    </div>
  );
}
