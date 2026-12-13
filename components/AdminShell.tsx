"use client";

import dynamic from "next/dynamic";

/* Admin code is a separate chunk: visitors never download it. */
const AdminApp = dynamic(() => import("@/components/AdminApp"), {
  ssr: false,
  loading: () => (
    <div className="space-y-3" aria-hidden="true">
      <div className="skeleton h-10 w-48 rounded-xl bg-surface" />
      <div className="skeleton h-40 rounded-2xl bg-surface" />
    </div>
  ),
});

export default function AdminShell() {
  return <AdminApp />;
}
