import EmptyState from "@/components/EmptyState";
import GalleryGrid from "@/components/GalleryGrid";
import ChatLauncher from "@/components/ChatLauncher";
import { fetchPhotos } from "@/lib/photos";
import { PAGE_SIZE } from "@/lib/site";

/* Static generation + ISR: the grid is in the HTML, so it shows before JS.
   Admin writes call revalidatePath("/") for an instant refresh. */
export const revalidate = 30;

export default async function GalleryPage() {
  const { photos, nextCursor } = await fetchPhotos(PAGE_SIZE);
  const total = photos.length;

  return (
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-10 pt-4 sm:px-5 sm:pt-6">
        <div className="mb-3 flex items-end justify-between gap-3 px-0.5">
          <div>
            <h1 className="font-head text-[1.35rem] font-bold uppercase leading-none tracking-wide text-fg sm:text-2xl">
              Mga Larawan
            </h1>
            <p className="mt-1 text-[0.72rem] text-muted">
              {total === 0
                ? "Maghintay lang, dadating din ang mga alaala."
                : `${total}${nextCursor ? "+" : ""} larawan · i-tap para palakihin`}
            </p>
          </div>
          <span className="mb-0.5 inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-head text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-recycle" aria-hidden="true" />
            Live
          </span>
        </div>

        {photos.length === 0 ? (
          <EmptyState />
        ) : (
          <GalleryGrid initialPhotos={photos} initialCursor={nextCursor} />
        )}
      </main>
      <ChatLauncher />
    </>
  );
}
