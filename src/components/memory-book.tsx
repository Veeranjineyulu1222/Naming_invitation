import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Heart, Play, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { mediaQueryOptions, type MediaWithUrl } from "@/lib/media";

function SectionHeading({
  eyebrow,
  title,
  blurb,
}: {
  eyebrow: string;
  title: string;
  blurb?: string;
}) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="mb-3 text-xs font-medium uppercase tracking-[0.28em] text-primary">{eyebrow}</p>
      <h2 className="font-display text-4xl leading-tight text-foreground sm:text-5xl">{title}</h2>
      {blurb ? (
        <p className="mt-4 text-base font-light leading-relaxed text-muted-foreground">{blurb}</p>
      ) : null}
      <div className="mx-auto mt-6 flex items-center justify-center gap-2 text-primary/70">
        <span className="h-px w-12 bg-primary/40" />
        <Heart className="h-3.5 w-3.5 fill-current" />
        <span className="h-px w-12 bg-primary/40" />
      </div>
    </div>
  );
}

function EmptyGallery({ message }: { message: string }) {
  return (
    <div className="border-y border-dashed border-border py-12 text-center">
      <p className="font-display text-2xl italic text-muted-foreground">{message}</p>
      <Button asChild variant="link" className="mt-2">
        <Link to="/manage">Open the memory manager</Link>
      </Button>
    </div>
  );
}

function PhotoCard({
  item,
  aspect,
  onOpen,
}: {
  item: MediaWithUrl;
  aspect: string;
  onOpen: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onOpen}
      aria-label={item.caption ? `Open ${item.caption}` : "Open memory"}
      className={`group relative block h-full w-full overflow-hidden rounded-md bg-muted p-0 text-left shadow-sm transition-shadow duration-500 hover:bg-muted hover:shadow-lg ${aspect}`}
    >
      {item.mediaUrl ? (
        <img
          src={item.mediaUrl}
          alt={item.caption ?? "A family memory"}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center font-display text-lg italic text-muted-foreground">
          Memory
        </span>
      )}
      <span className="absolute inset-0 bg-foreground/45 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      {item.caption ? (
        <span className="absolute inset-x-0 bottom-0 translate-y-2 p-4 font-display text-lg italic text-primary-foreground opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          {item.caption}
        </span>
      ) : null}
    </Button>
  );
}

function Lightbox({
  items,
  index,
  onClose,
}: {
  items: MediaWithUrl[];
  index: number;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(index);
  const item = items[current];

  useEffect(() => {
    setCurrent(index);
  }, [index]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") setCurrent((value) => (value + 1) % items.length);
      if (event.key === "ArrowLeft") setCurrent((value) => (value - 1 + items.length) % items.length);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [items.length, onClose]);

  if (!item) return null;

  const move = (offset: number) => {
    setCurrent((value) => (value + offset + items.length) % items.length);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Memory viewer"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/90 p-4 backdrop-blur-sm animate-soft-in"
      onClick={onClose}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title="Close"
        aria-label="Close"
        className="absolute right-4 top-4 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
        onClick={onClose}
      >
        <X />
      </Button>
      {items.length > 1 ? (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="Previous photo"
            aria-label="Previous photo"
            className="absolute left-3 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground sm:left-6"
            onClick={(event) => {
              event.stopPropagation();
              move(-1);
            }}
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="Next photo"
            aria-label="Next photo"
            className="absolute right-3 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground sm:right-6"
            onClick={(event) => {
              event.stopPropagation();
              move(1);
            }}
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        </>
      ) : null}
      <figure
        className="flex max-h-[88vh] max-w-[90vw] flex-col items-center gap-4"
        onClick={(event) => event.stopPropagation()}
      >
        {item.mediaUrl ? (
          <img
            src={item.mediaUrl}
            alt={item.caption ?? "A family memory"}
            className="max-h-[78vh] max-w-full rounded-md object-contain shadow-2xl"
          />
        ) : (
          <div className="flex aspect-square w-[min(70vw,32rem)] items-center justify-center rounded-md bg-background font-display text-2xl italic text-muted-foreground">
            Memory
          </div>
        )}
        {item.caption ? (
          <figcaption className="font-display text-xl italic text-primary-foreground/90">{item.caption}</figcaption>
        ) : null}
      </figure>
    </div>
  );
}

export function MemoryBook() {
  const { data: media } = useSuspenseQuery(mediaQueryOptions);
  const baby = media.filter((item) => item.bucket === "baby_photos");
  const parents = media.filter((item) => item.bucket === "parents_photo");
  const video = media.find((item) => item.bucket === "intro_video");
  const [lightbox, setLightbox] = useState<{ items: MediaWithUrl[]; index: number } | null>(null);

  return (
    <main className="min-h-screen">
      <section className="flex min-h-[min(44rem,72svh)] items-center justify-center bg-accent/20 px-6 py-20 text-center">
        <div className="mx-auto max-w-3xl">
          <p className="animate-fade-up text-xs font-medium uppercase tracking-[0.3em] text-primary">
            A little story, just begun
          </p>
          <h1 className="animate-fade-up mt-5 font-display text-6xl font-medium leading-[1.05] text-foreground sm:text-7xl md:text-8xl">
            Our little one
          </h1>
          <p className="animate-fade-up mx-auto mt-7 max-w-xl text-lg font-light leading-relaxed text-muted-foreground">
            A keepsake of first smiles, tiny fingers, and the moments we never want to forget —
            collected here for the people we love.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <a href="#film">
                <Play className="fill-current" /> Watch our film
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#baby">See the photos</a>
            </Button>
          </div>
        </div>
      </section>

      <section id="film" className="scroll-mt-8 py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-6">
          <SectionHeading
            eyebrow="The Film"
            title="Where it all began"
            blurb="Press play and step inside the very first days of our story."
          />
          <div className="overflow-hidden rounded-md bg-foreground shadow-xl ring-1 ring-foreground/10">
            {video?.mediaUrl ? (
              <video src={video.mediaUrl} controls playsInline preload="metadata" className="aspect-video w-full" />
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-secondary/70 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Play className="h-6 w-6" />
                </span>
                <p className="font-display text-2xl italic text-foreground/75">The intro film will appear here</p>
              </div>
            )}
          </div>
          {video?.caption ? (
            <p className="mt-5 text-center font-display text-xl italic text-muted-foreground">{video.caption}</p>
          ) : null}
        </div>
      </section>

      <section id="baby" className="scroll-mt-8 bg-secondary/35 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHeading
            eyebrow="Little Moments"
            title="Our baby, so far"
            blurb="Every photo a first — the yawns, the stretches, the brand-new eyes taking in the world."
          />
          {baby.length === 0 ? (
            <EmptyGallery message="The baby gallery is waiting for its first photo." />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {baby.map((item, index) => (
                <div key={item.id} className={index % 5 === 0 ? "col-span-2 md:row-span-2" : ""}>
                  <PhotoCard
                    item={item}
                    aspect={index % 5 === 0 ? "aspect-[2/3]" : "aspect-square"}
                    onOpen={() => setLightbox({ items: baby, index })}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="parents" className="scroll-mt-8 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHeading
            eyebrow="Before Baby"
            title="Mom & Dad"
            blurb="The two people who started it all — and the story they built before the tiny footsteps arrived."
          />
          {parents.length === 0 ? (
            <EmptyGallery message="The parents’ gallery is ready and waiting." />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
              {parents.map((item, index) => (
                <PhotoCard
                  key={item.id}
                  item={item}
                  aspect="aspect-[4/3]"
                  onOpen={() => setLightbox({ items: parents, index })}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="border-t border-border bg-card/60 py-14">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <Heart className="mx-auto h-5 w-5 fill-primary/60 text-primary/60" />
          <p className="mt-4 font-display text-3xl italic text-foreground">Thank you for being part of our story.</p>
          <p className="mt-3 text-sm font-light tracking-wide text-muted-foreground">Made with love, for family and friends.</p>
          <Button asChild variant="link" className="mt-4">
            <Link to="/manage">Memory manager</Link>
          </Button>
        </div>
      </footer>

      {lightbox ? (
        <Lightbox items={lightbox.items} index={lightbox.index} onClose={() => setLightbox(null)} />
      ) : null}
    </main>
  );
}