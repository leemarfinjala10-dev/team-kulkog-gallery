/**
 * Per-instance sliding window. Cheap, and good enough to stop a single
 * browser from hammering the API. Postgres limits are the second wall.
 */
const buckets = new Map<string, number[]>();

export function allow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);

  if (buckets.size > 5000) {
    for (const [bucketKey, times] of buckets) {
      if (times.every((time) => now - time > windowMs)) buckets.delete(bucketKey);
    }
  }
  return true;
}

export function clientKey(request: Request, suffix: string): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "local";
  return `${ip}:${suffix}`;
}

export function tooMany(retryAfterSeconds: number) {
  return new Response(
    JSON.stringify({
      error: `Sandali lang, mag-antay ng ${retryAfterSeconds} segundo bago mag-post ulit.`,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(retryAfterSeconds),
      },
    },
  );
}
