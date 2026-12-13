import { TAGLINE } from "@/lib/site";
import BadgeIcon from "@/components/BadgeIcon";

/**
 * Text-based logo lockup. No images, no client JS.
 * `compact` is used in the sticky header on very small screens.
 */
export default function Logo({
  compact = false,
  size = "md",
}: {
  compact?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const scale =
    size === "lg"
      ? {
          word: "text-[clamp(1.9rem,7vw,3.4rem)]",
          tag: "text-[clamp(0.6rem,2.4vw,0.8rem)]",
          icon: 46,
        }
      : size === "sm"
        ? { word: "text-lg", tag: "text-[0.5rem]", icon: 22 }
        : {
            word: "text-xl sm:text-[1.4rem]",
            tag: "text-[0.55rem] sm:text-[0.6rem]",
            icon: 26,
          };

  return (
    <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
      <BadgeIcon size={scale.icon} className="shrink-0 drop-shadow-sm" />
      <div className="min-w-0">
        <div
          className={`${scale.word} font-logo leading-none tracking-tight ${compact ? "" : "whitespace-nowrap"}`}
          style={{
            backgroundImage: "linear-gradient(100deg,#E8590C 0%,#F97316 45%,#FFC107 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            paddingBottom: "0.06em",
          }}
        >
          TEAM KULKOG
        </div>
        {!compact && (
          <div className={`mt-1 flex items-center gap-1.5 ${scale.tag}`}>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            <span className="font-head font-semibold uppercase tracking-[0.22em] text-fg/65 whitespace-nowrap">
              {TAGLINE}
            </span>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
