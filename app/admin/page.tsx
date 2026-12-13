import type { Metadata } from "next";
import AdminShell from "@/components/AdminShell";

export const metadata: Metadata = {
  title: "Admin - TEAM KULKOG",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-3 pb-12 pt-5 sm:px-5">
      <AdminShell />
    </main>
  );
}
