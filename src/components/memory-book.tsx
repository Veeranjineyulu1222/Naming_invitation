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
  tone = "light",
}: {
  eyebrow: string;
  title: string;
  blurb?: string;
  tone?: "light" | "dark";
}) {
  const inverse = tone === "dark";

  return (
    <div data-reveal="true" className="mx-auto mb-12 max-w-2xl text-center">
      <p className={`mb-3 text-xs font-medium uppercase tracking-[0.28em] ${inverse ? "text-primary-foreground/70" : "text-primary"}`}>
        {eyebrow}
      </p>
      <h2 className={`font-display text-4xl leading-tight sm:text-5xl ${inverse ? "text-primary-foreground" : "text-foreground"}`}>
        {title}
      </h2>
      {blurb ? (
        <p className={`mt-4 text-base font-light leading-relaxed ${inverse ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
          {blurb}
        </p>
      ) : null}
      <div className={`mx-auto mt-6 flex items-center justify-center gap-2 ${inverse ? "text-primary-foreground/70" : "text-primary/70"}`}>
        <span className={`h-px w-12 ${inverse ? "bg-primary-foreground/35" : "bg-primary/40"}`} />
        <Heart className="h-3.5 w-3.5 fill-current" />
        <span className={`h-px w-12 ${inverse ? "bg-primary-foreground/35" : "bg-primary/40"}`} />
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
      data-reveal="true"
      className={`memory-photo-card group relative block h-full w-full overflow-hidden rounded-md bg-muted p-0 text-left shadow-sm transition-shadow duration-500 hover:bg-muted hover:shadow-lg ${aspect}`}
    >
      {item.mediaUrl ? (
        <img
          src={item.mediaUrl}
          alt={item.caption ?? "A family memory"}
          loading="lazy"
          className="memory-photo-image absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center font-display text-lg italic text-muted-foreground">
          Memory
        </span>
      )}
      <span className="memory-photo-overlay absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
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

  useEffect(() => {
    document.documentElement.classList.add("motion-ready");
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const revealAll = () => targets.forEach((target) => target.classList.add("is-visible"));

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      revealAll();
      return () => document.documentElement.classList.remove("motion-ready");
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target instanceof HTMLElement) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    targets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove("motion-ready");
    };
  }, []);

  return (
    <main className="min-h-screen">
      <section className="memory-hero relative flex min-h-[min(44rem,76svh)] items-end overflow-hidden px-6 pb-14 pt-28 text-left sm:pb-20">
        <header className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5 sm:py-7">
          <Link to="/" aria-label="Our Little One home" className="flex min-w-0 items-center gap-2.5 text-primary-foreground">
            <Heart className="h-4 w-4 shrink-0 fill-current" />
            <span className="truncate font-display text-lg italic">Our little one</span>
          </Link>
          <nav aria-label="Memory book sections" className="hidden items-center gap-7 text-sm text-primary-foreground/80 md:flex">
            <a className="transition-colors hover:text-primary-foreground" href="#film">The film</a>
            <a className="transition-colors hover:text-primary-foreground" href="#baby">Baby</a>
            <a className="transition-colors hover:text-primary-foreground" href="#parents">Mom &amp; Dad</a>
          </nav>
          <Button asChild size="sm" variant="ghost" className="shrink-0 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <Link to="/manage">Archive</Link>
          </Button>
        </header>
        <div aria-hidden="true" className="memory-hero-frame" />
        <div className="relative z-[2] mx-auto w-full max-w-7xl">
          <div className="max-w-2xl">
          <p className="animate-fade-up text-xs font-medium uppercase tracking-[0.3em] text-primary-foreground/80">
            A little story, just begun
          </p>
          <h1 className="animate-cinema-title mt-5 font-display text-6xl font-medium leading-[1.05] text-primary-foreground sm:text-7xl md:text-8xl">
            Our little one
          </h1>
          <p className="animate-cinema-copy mt-7 max-w-xl text-lg font-light leading-relaxed text-primary-foreground/80">
            A keepsake of first smiles, tiny fingers, and the moments we never want to forget —
            collected here for the people we love.
          </p>
          <div className="animate-cinema-copy mt-9 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="transition-transform hover:-translate-y-0.5">
              <a href="#film">
                <Play className="fill-current" /> Begin the story
              </a>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground">
              <a href="#baby">See the photos</a>
            </Button>
          </div>
          </div>
        </div>
        <p aria-hidden="true" className="absolute bottom-6 right-8 z-[2] hidden text-[0.65rem] uppercase tracking-[0.3em] text-primary-foreground/60 sm:block">
          A family story · 01
        </p>
      </section>

      <section id="film" className="memory-film-section scroll-mt-8 py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-6">
          <SectionHeading
            eyebrow="The Film"
            title="Where it all began"
            blurb="Press play and step inside the very first days of our story."
            tone="dark"
          />
          <div className="film-reel-frame" data-reveal="true">
          <div className="film-reel-screen overflow-hidden rounded-sm">
            {video?.mediaUrl ? (
              <video src={video.mediaUrl} controls playsInline preload="metadata" className="aspect-video w-full" />
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-background/5 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/20 text-primary-foreground">
                  <Play className="h-6 w-6" />
                </span>
                <p className="font-display text-2xl italic text-primary-foreground/75">The intro film will appear here</p>
              </div>
            )}
          </div>
          </div>
          {video?.caption ? (
            <p className="mt-5 text-center font-display text-xl italic text-primary-foreground/70">{video.caption}</p>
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
            <div className="memory-photo-grid grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {baby.map((item, index) => (
                <div key={item.id} data-reveal="true" className={index % 5 === 0 ? "col-span-2 md:row-span-2" : ""}>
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

      <footer className="memory-book-footer border-t border-border py-14">
        <div data-reveal="true" className="mx-auto max-w-2xl px-6 text-center">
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