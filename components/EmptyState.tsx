export default function EmptyState() {
  return (
    <div className="flex min-h-[62vh] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="relative">
        <div className="absolute inset-0 -z-10 rounded-full bg-rust/15 blur-xl" aria-hidden="true" />
        <div className="flex h-20 w-20 items-center justify-center rounded-full border border-line bg-surface">
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="text-rust"
          >
            <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.9a2 2 0 0 0 1.7-.9l.6-.9A1.6 1.6 0 0 1 11 3.5h2a1.6 1.6 0 0 1 1.3.7l.6.9a2 2 0 0 0 1.7.9h1.9A2.5 2.5 0 0 1 21 8.5v9A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-9Z" />
            <circle cx="12" cy="12.8" r="3.6" />
          </svg>
        </div>
      </div>
      <p className="mt-6 max-w-sm font-head text-lg font-semibold uppercase leading-snug tracking-wide text-fg/85">
        Wala pang mga larawan.
      </p>
      <p className="mt-1.5 max-w-xs text-[0.82rem] leading-relaxed text-muted">
        Abangan ang mga alaala ng TEAM KULKOG!
      </p>
    </div>
  );
}
