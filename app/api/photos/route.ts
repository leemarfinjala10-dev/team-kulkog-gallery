import { NextResponse } from "next/server";
import { fetchPhotos } from "@/lib/photos";
import { PAGE_SIZE } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const limit = Math.min(
    Number(searchParams.get("limit") ?? PAGE_SIZE) || PAGE_SIZE,
    PAGE_SIZE,
  );

  const page = await fetchPhotos(limit, cursor || null);

  return NextResponse.json(page, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
