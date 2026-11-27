import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  MapPin,
  Play,
  Send,
  Sparkles,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@tanstack/react-router";
import { NameReveal } from "@/components/name-reveal";
import { ThankYou } from "@/components/thank-you";
import {
  EMPTY_GUEST_SUBMISSIONS,
  GUEST_SUBMISSION_STORAGE_KEY,
  parseGuestSubmissionState,
  type GuestSubmissionState,
} from "@/lib/guest-session";
import { useMediaWithUrls, type MediaWithUrl } from "@/lib/media";
import { guestSubmissionsQueryOptions, saveNameGuess, saveWish } from "@/lib/submissions";

const eventLocationUrl = "https://www.google.com/maps?q=15.627467404016794,77.27267246676098";
const directionsUrl =
  "https://www.google.com/maps/dir/?api=1&destination=15.627467404016794%2C77.27267246676098";
const eventMapEmbedUrl =
  "https://www.google.com/maps?q=15.627467404016794,77.27267246676098&output=embed";

type SubmissionStatus = { type: "success" | "error"; message: string } | null;

function submissionErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}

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
      <p
        className={`mb-3 text-xs font-medium uppercase tracking-[0.28em] ${inverse ? "text-primary-foreground/70" : "text-primary"}`}
      >
        {eyebrow}
      </p>
      <h2
        className={`font-display text-4xl leading-tight sm:text-5xl ${inverse ? "text-primary-foreground" : "text-foreground"}`}
      >
        {title}
      </h2>
      {blurb ? (
        <p
          className={`mt-4 text-base font-light leading-relaxed ${inverse ? "text-primary-foreground/70" : "text-muted-foreground"}`}
        >
          {blurb}
        </p>
      ) : null}
      <div
        className={`mx-auto mt-6 flex items-center justify-center gap-2 ${inverse ? "text-primary-foreground/70" : "text-primary/70"}`}
      >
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
      if (event.key === "ArrowLeft")
        setCurrent((value) => (value - 1 + items.length) % items.length);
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
          <figcaption className="font-display text-xl italic text-primary-foreground/90">
            {item.caption}
          </figcaption>
        ) : null}
      </figure>
    </div>
  );
}

export function MemoryBook() {
  const media = useMediaWithUrls();
  const queryClient = useQueryClient();
  const baby = media.filter((item) => item.bucket === "baby_photos");
  const parents = media.filter((item) => item.bucket === "parents_photo");
  const video = media.find((item) => item.bucket === "intro_video");
  const [lightbox, setLightbox] = useState<{ items: MediaWithUrl[]; index: number } | null>(null);
  const [guessStatus, setGuessStatus] = useState<SubmissionStatus>(null);
  const [wishStatus, setWishStatus] = useState<SubmissionStatus>(null);
  const [guessSubmitting, setGuessSubmitting] = useState(false);
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [guestSubmissions, setGuestSubmissions] =
    useState<GuestSubmissionState>(EMPTY_GUEST_SUBMISSIONS);
  const guestSubmissionsRef = useRef(EMPTY_GUEST_SUBMISSIONS);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const hasCompletedBoth = guestSubmissions.guess !== null && guestSubmissions.wish !== null;

  useEffect(() => {
    try {
      const restored = parseGuestSubmissionState(
        window.sessionStorage.getItem(GUEST_SUBMISSION_STORAGE_KEY),
      );
      guestSubmissionsRef.current = restored;
      setGuestSubmissions(restored);
    } catch (error) {
      setSessionNotice(
        submissionErrorMessage(error, "Could not restore this tab’s saved submissions."),
      );
    } finally {
      setSessionReady(true);
    }
  }, []);

  function rememberSubmission(update: Partial<GuestSubmissionState>) {
    const updated = { ...guestSubmissionsRef.current, ...update };
    guestSubmissionsRef.current = updated;
    setGuestSubmissions(updated);

    try {
      window.sessionStorage.setItem(GUEST_SUBMISSION_STORAGE_KEY, JSON.stringify(updated));
      setSessionNotice(null);
    } catch (error) {
      setSessionNotice(
        `Your submission was saved, but this tab could not remember it: ${submissionErrorMessage(error, "storage is unavailable.")}`,
      );
    }
  }

  async function submitGuess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const guestName = String(formData.get("guestName") ?? "").trim();
    const babyNameGuess = String(formData.get("babyNameGuess") ?? "").trim();

    setGuessStatus(null);
    if (!guestName || !babyNameGuess) {
      setGuessStatus({ type: "error", message: "Enter your name and a baby name guess." });
      return;
    }

    setGuessSubmitting(true);
    try {
      await saveNameGuess(guestName, babyNameGuess);
      form.reset();
      rememberSubmission({ guess: { guestName, babyNameGuess } });
      setGuessStatus({ type: "success", message: "Your name guess has been saved. Good luck!" });
      await queryClient.invalidateQueries({ queryKey: guestSubmissionsQueryOptions.queryKey });
    } catch (error) {
      setGuessStatus({
        type: "error",
        message: submissionErrorMessage(error, "Could not save your guess. Please try again."),
      });
    } finally {
      setGuessSubmitting(false);
    }
  }

  async function submitWish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const relativeName = String(formData.get("relativeName") ?? "").trim();
    const relationship = String(formData.get("relationship") ?? "").trim() || null;
    const wishMessage = String(formData.get("wishMessage") ?? "").trim();

    setWishStatus(null);
    if (!relativeName || !wishMessage) {
      setWishStatus({ type: "error", message: "Enter your name and a blessing before sending." });
      return;
    }

    setWishSubmitting(true);
    try {
      await saveWish(relativeName, relationship, wishMessage);
      form.reset();
      rememberSubmission({ wish: { relativeName, relationship, wishMessage } });
      setWishStatus({ type: "success", message: "Your blessing has been saved. Thank you!" });
      await queryClient.invalidateQueries({ queryKey: guestSubmissionsQueryOptions.queryKey });
    } catch (error) {
      setWishStatus({
        type: "error",
        message: submissionErrorMessage(error, "Could not save your blessing. Please try again."),
      });
    } finally {
      setWishSubmitting(false);
    }
  }

  useEffect(() => {
    if (!sessionReady || hasCompletedBoth) return;

    document.documentElement.classList.add("motion-ready");
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const revealAll = () => targets.forEach((target) => target.classList.add("is-visible"));

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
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
  }, [hasCompletedBoth, sessionReady]);

  if (!sessionReady) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <p role="status" className="font-display text-xl italic text-muted-foreground">
          Opening your invitation…
        </p>
      </main>
    );
  }

  if (guestSubmissions.guess && guestSubmissions.wish) {
    return (
      <ThankYou
        guess={guestSubmissions.guess}
        wish={guestSubmissions.wish}
        sessionNotice={sessionNotice}
      />
    );
  }

  return (
    <main className="min-h-screen">
      {sessionNotice ? (
        <p role="alert" className="mx-auto max-w-3xl px-6 pt-5 text-sm text-destructive">
          {sessionNotice}
        </p>
      ) : null}
      <section
        id="welcome"
        className="memory-hero relative flex min-h-[min(52rem,100svh)] items-center overflow-hidden px-6 pb-20 pt-28 text-left sm:pb-24"
      >
        <header className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5 sm:py-7">
          <Link
            to="/"
            aria-label="Our Little One home"
            className="flex min-w-0 items-center gap-2.5 text-primary-foreground"
          >
            <Heart className="h-4 w-4 shrink-0 fill-current" />
            <span className="truncate font-display text-lg italic">Our little one</span>
          </Link>
          <nav
            aria-label="Invitation sections"
            className="hidden items-center gap-7 text-sm text-primary-foreground/80 md:flex"
          >
            <a className="transition-colors hover:text-primary-foreground" href="#film">
              The film
            </a>
            <a className="transition-colors hover:text-primary-foreground" href="#baby">
              Our journey
            </a>
            <a className="transition-colors hover:text-primary-foreground" href="#parents">
              Mom &amp; Dad
            </a>
          </nav>
          <a
            href="#wishes"
            className="shrink-0 text-sm text-primary-foreground/80 transition-colors hover:text-primary-foreground"
          >
            Send a wish
          </a>
        </header>
        <div aria-hidden="true" className="memory-hero-frame" />
        <div aria-hidden="true" className="welcome-decorations">
          <Heart className="welcome-float welcome-heart-one" />
          <Sparkles className="welcome-float welcome-sparkle-one" />
          <Heart className="welcome-float welcome-heart-two" />
          <Sparkles className="welcome-float welcome-sparkle-two" />
        </div>
        <div className="relative z-[2] mx-auto w-full max-w-7xl">
          <div className="welcome-card animate-fade-up mx-auto max-w-3xl px-6 py-9 text-center sm:px-12 sm:py-14">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-primary">
              A little story, just begun
            </p>
            <h1 className="mt-4 font-display text-5xl font-medium leading-[1.05] text-foreground sm:text-7xl">
              Our little one
            </h1>
            <p className="mt-6 font-display text-3xl leading-tight text-primary sm:text-4xl">
              You’re invited to our <span className="italic">Naming Ceremony</span>
            </p>
            <p className="mx-auto mt-5 max-w-2xl text-base font-light leading-relaxed text-muted-foreground sm:text-lg">
              We are delighted to invite you to celebrate our little one’s Naming Ceremony! And
              here’s something special: before we reveal our baby’s beautiful name, you can take a
              guess. Come along and let’s see who gets it right!
            </p>
            <p className="mt-5 font-display text-xl italic text-foreground sm:text-2xl">
              A keepsake of first smiles, tiny fingers, and the moments we never want to forget —
              collected here for the people we love.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="transition-transform hover:-translate-y-0.5">
                <a href="#guess">
                  Guess My Baby’s Name <Heart className="fill-current" />
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary/30 bg-background/75"
              >
                <a href="#film">
                  <Play className="fill-current" /> Begin the story
                </a>
              </Button>
            </div>
          </div>
        </div>
        <a
          href="#film"
          className="welcome-scroll-indicator absolute bottom-5 left-1/2 z-[2] flex -translate-x-1/2 flex-col items-center gap-1 text-[0.65rem] uppercase tracking-[0.24em] text-primary-foreground/80"
        >
          Explore our invitation <ArrowDown className="h-4 w-4" />
        </a>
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
                <video
                  src={video.mediaUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video w-full"
                />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-background/5 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/20 text-primary-foreground">
                    <Play className="h-6 w-6" />
                  </span>
                  <p className="font-display text-2xl italic text-primary-foreground/75">
                    The intro film will appear here
                  </p>
                </div>
              )}
            </div>
          </div>
          {video?.caption ? (
            <p className="mt-5 text-center font-display text-xl italic text-primary-foreground/70">
              {video.caption}
            </p>
          ) : null}
        </div>
      </section>

      <section id="baby" className="scroll-mt-8 bg-secondary/35 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHeading
            eyebrow="Little Moments"
            title="Baby’s little journey"
            blurb="Every photo a first — the yawns, the stretches, the brand-new eyes taking in the world."
          />
          {baby.length === 0 ? (
            <EmptyGallery message="The baby gallery is waiting for its first photo." />
          ) : (
            <div className="memory-photo-grid grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {baby.map((item, index) => (
                <div
                  key={item.id}
                  data-reveal="true"
                  className={index % 5 === 0 ? "col-span-2 md:row-span-2" : ""}
                >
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

      <section id="inviting" className="inviting-section scroll-mt-8 py-20 sm:py-24">
        <div data-reveal="true" className="mx-auto max-w-3xl px-6 text-center">
          <SectionHeading
            eyebrow="With all our love"
            title="Who is inviting you?"
            blurb="With full hearts and so much joy, Mom & Dad invite our dear family and friends to celebrate this beautiful new chapter with us."
          />
          <Heart className="mx-auto h-8 w-8 fill-primary/20 text-primary" />
          <p className="mt-4 font-display text-2xl italic text-foreground">
            With love, Mom &amp; Dad
          </p>
        </div>
      </section>

      <section id="guess" className="guess-section scroll-mt-8 py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-6">
          <SectionHeading
            eyebrow="A little name game"
            title="Guess my baby’s name"
            blurb="Before my special name is revealed, can you guess what my parents have chosen for me?"
          />
          {guestSubmissions.guess ? (
            <div className="invitation-form-card mx-auto max-w-xl p-8 text-center animate-soft-in">
              <Sparkles className="mx-auto h-6 w-6 text-primary" />
              <p className="mt-3 font-display text-2xl italic text-foreground">
                Thank you, {guestSubmissions.guess.guestName}!
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Your guess has been saved:</p>
              <p className="font-display text-xl italic text-primary">
                {guestSubmissions.guess.babyNameGuess}
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                Send your blessing below to see your full thank-you.
              </p>
            </div>
          ) : (
            <form
              className="invitation-form-card mx-auto max-w-xl space-y-5 p-6 sm:p-9"
              aria-describedby="guess-status"
              onSubmit={(event) => void submitGuess(event)}
            >
              <label className="block space-y-2 text-sm font-medium text-foreground">
                Your name
                <Input type="text" name="guestName" autoComplete="name" maxLength={80} required />
              </label>
              <label className="block space-y-2 text-sm font-medium text-foreground">
                Your baby name guess
                <Input type="text" name="babyNameGuess" maxLength={80} required />
              </label>
              <Button type="submit" className="w-full" disabled={guessSubmitting}>
                {guessSubmitting ? <Loader2 className="animate-spin" /> : <Send />}
                Send my guess
              </Button>
              <p
                id="guess-status"
                role={guessStatus?.type === "error" ? "alert" : "status"}
                className={`text-center text-sm ${guessStatus?.type === "error" ? "text-destructive" : "text-muted-foreground"}`}
              >
                {guessStatus?.message ?? "Your guess will be saved for the family."}
              </p>
            </form>
          )}
        </div>
      </section>

      <section id="reveal" className="reveal-section scroll-mt-8 py-20 sm:py-24">
        <div data-reveal="true" className="mx-auto max-w-3xl px-6 text-center">
          <SectionHeading
            eyebrow="The big moment"
            title="A name full of love"
            blurb="Our little one’s beautiful name will be shared with everyone at the special reveal."
            tone="dark"
          />
          <NameReveal />
        </div>
      </section>

      <section id="ceremony" className="scroll-mt-8 bg-secondary/35 py-16 sm:py-20">
        <div data-reveal="true" className="mx-auto max-w-3xl px-6 text-center">
          <SectionHeading
            eyebrow="A day to remember"
            title="Naming ceremony"
            blurb="We can’t wait to celebrate this precious milestone with you. Ceremony details will be shared soon."
          />
        </div>
      </section>

      <section id="location" className="location-section scroll-mt-8 py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-6">
          <SectionHeading
            eyebrow="Find us"
            title="The celebration location"
            blurb="We look forward to welcoming you. Open the map or get directions to the celebration."
          />
          <div className="location-card overflow-hidden">
            <div className="location-map-frame">
              <iframe
                title="Map preview of the naming ceremony location"
                src={eventMapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 p-5 sm:p-7">
              <Button asChild variant="outline">
                <a href={eventLocationUrl} target="_blank" rel="noreferrer">
                  <MapPin /> View Event Location
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={eventLocationUrl} target="_blank" rel="noreferrer">
                  Open in Google Maps
                </a>
              </Button>
              <Button asChild>
                <a href={directionsUrl} target="_blank" rel="noreferrer">
                  Get Directions
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="wishes" className="wishes-section scroll-mt-8 py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-6">
          <SectionHeading
            eyebrow="A little love to keep"
            title="Love & Blessings From Our Loved Ones ❤️"
            blurb="Every blessing is a little gift for my future. Leave me your love, wishes, and blessings as I begin my beautiful journey!"
          />
          {guestSubmissions.wish ? (
            <div className="invitation-form-card mx-auto max-w-2xl p-8 text-center animate-soft-in">
              <Sparkles className="mx-auto h-6 w-6 text-primary" />
              <p className="mt-3 font-display text-2xl italic text-foreground">
                Thank you, {guestSubmissions.wish.relativeName}!
              </p>
              {guestSubmissions.wish.relationship ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {guestSubmissions.wish.relationship}
                </p>
              ) : null}
              <p className="mt-3 whitespace-pre-wrap text-muted-foreground">
                {guestSubmissions.wish.wishMessage}
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                Send your name guess above to see your full thank-you.
              </p>
            </div>
          ) : (
            <>
              <form
                className="invitation-form-card mx-auto max-w-2xl space-y-5 p-6 sm:p-9"
                aria-describedby="wishes-status"
                onSubmit={(event) => void submitWish(event)}
              >
                <label className="block space-y-2 text-sm font-medium text-foreground">
                  Relative’s name <span aria-hidden="true">*</span>
                  <Input
                    type="text"
                    name="relativeName"
                    autoComplete="name"
                    maxLength={80}
                    required
                  />
                </label>
                <label className="block space-y-2 text-sm font-medium text-foreground">
                  Relationship with the baby
                  <select
                    name="relationship"
                    defaultValue=""
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="">Choose a relationship (optional)</option>
                    <option>Grandparents</option>
                    <option>Uncle</option>
                    <option>Aunt</option>
                    <option>Brother</option>
                    <option>Sister</option>
                    <option>Cousin</option>
                    <option>Family Friend</option>
                    <option>Other</option>
                  </select>
                </label>
                <label className="block space-y-2 text-sm font-medium text-foreground">
                  Your wishes or blessings <span aria-hidden="true">*</span>
                  <Textarea name="wishMessage" maxLength={1000} rows={4} required />
                </label>
                <Button type="submit" className="w-full" disabled={wishSubmitting}>
                  {wishSubmitting ? <Loader2 className="animate-spin" /> : null}
                  Send Your Blessings ❤️
                </Button>
                <p
                  id="wishes-status"
                  role={wishStatus?.type === "error" ? "alert" : "status"}
                  className={`text-center text-sm ${wishStatus?.type === "error" ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {wishStatus?.message ?? "Your blessing will be saved for the family."}
                </p>
              </form>
              <div className="wishes-empty-state mt-10 py-8 text-center" data-reveal="true">
                <Heart className="mx-auto h-5 w-5 fill-primary/30 text-primary" />
                <p className="mt-3 font-display text-2xl italic text-muted-foreground">
                  Your family’s blessings will be gathered here.
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      <footer className="memory-book-footer border-t border-border py-14">
        <div data-reveal="true" className="mx-auto max-w-2xl px-6 text-center">
          <Heart className="mx-auto h-5 w-5 fill-primary/60 text-primary/60" />
          <p className="mt-4 font-display text-3xl italic text-foreground">
            Thank you for being part of our story.
          </p>
          <p className="mt-3 text-sm font-light tracking-wide text-muted-foreground">
            Made with love, for family and friends.
          </p>
        </div>
      </footer>

      {lightbox ? (
        <Lightbox items={lightbox.items} index={lightbox.index} onClose={() => setLightbox(null)} />
      ) : null}
    </main>
  );
}
