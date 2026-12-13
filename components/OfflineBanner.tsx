"use client";

import { useEffect, useState } from "react";

export default function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fade sticky top-14 z-30 flex items-center justify-center gap-2 bg-rust px-3 py-1.5 text-[0.72rem] font-medium text-white sm:top-16"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-safety" aria-hidden="true" />
      Offline ka ngayon
    </div>
  );
}
