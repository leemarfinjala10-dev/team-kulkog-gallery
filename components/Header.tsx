import Link from "next/link";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line glass">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-5">
        <Link href="/" aria-label="TEAM KULKOG - pumunta sa Mga Larawan" className="min-w-0">
          {/* Small phones: icon + "TEAM KULKOG" only */}
          <span className="block sm:hidden">
            <Logo compact size="sm" />
          </span>
          <span className="hidden sm:block">
            <Logo size="md" />
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            href="/qr"
            className="hidden items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-head text-[0.7rem] font-semibold uppercase tracking-widest text-fg/70 transition-colors hover:border-rust hover:text-rust sm:flex"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1" />
            </svg>
            QR
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
