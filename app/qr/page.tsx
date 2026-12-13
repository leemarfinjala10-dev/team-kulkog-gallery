import type { Metadata } from "next";
import Logo from "@/components/Logo";
import QrStudio from "@/components/QrStudio";

export const metadata: Metadata = {
  title: "QR Code - TEAM KULKOG",
  description: "Printable QR code para sa gallery ng TEAM KULKOG - OLD LANDFILL FIGHTERS.",
};

export default function QrPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-12 pt-6">
      <div className="flex justify-center">
        <Logo size="lg" compact />
      </div>
      <p className="mt-2 text-center font-head text-[0.66rem] font-semibold uppercase tracking-[0.3em] text-muted">
        OLD LANDFILL FIGHTERS
      </p>
      <QrStudio />
    </main>
  );
}
