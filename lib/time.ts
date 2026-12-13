const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Filipino relative time, e.g. "2 minuto ang nakalipas". */
export function relativeTime(iso: string, now = Date.now()): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const diff = Math.max(0, now - then);

  if (diff < MINUTE) return "ngayon lang";
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE);
    return `${m} minuto ang nakalipas`;
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return `${h} oras ang nakalipas`;
  }
  if (diff < 7 * DAY) {
    const d = Math.floor(diff / DAY);
    return `${d} araw ang nakalipas`;
  }
  return new Date(then).toLocaleDateString("fil-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fil-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
