import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Film, ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { babyNameQueryOptions } from "@/lib/baby-name";
import { storageBucketForRecord, useMediaWithUrls, type MediaWithUrl } from "@/lib/media";
import { guestSubmissionsQueryOptions } from "@/lib/submissions";

type Slot = {
  bucket: "baby_photos" | "parents_photo" | "intro_video";
  label: string;
  hint: string;
  accept: string;
  multiple: boolean;
  icon: typeof ImagePlus;
};

const SLOTS: Slot[] = [
  {
    bucket: "baby_photos",
    label: "Baby Photos",
    hint: "Add as many as you like",
    accept: "image/*",
    multiple: true,
    icon: ImagePlus,
  },
  {
    bucket: "parents_photo",
    label: "Parents’ Photos",
    hint: "Photos of mom & dad",
    accept: "image/*",
    multiple: true,
    icon: ImagePlus,
  },
  {
    bucket: "intro_video",
    label: "Intro Video",
    hint: "One video — a new upload replaces the old one",
    accept: "video/*",
    multiple: false,
    icon: Film,
  },
];

function storagePath(file: File): string {
  const extension = file.name.includes(".") ? file.name.split(".").pop() : undefined;
  const safeExtension = extension ? `.${extension.replace(/[^a-zA-Z0-9]/g, "")}` : "";
  return `${Date.now()}-${crypto.randomUUID()}${safeExtension}`;
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function UploadSlot({
  slot,
  items,
  busy,
  onBusyChange,
}: {
  slot: Slot;
  items: MediaWithUrl[];
  busy: boolean;
  onBusyChange: (value: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const storageBucket = storageBucketForRecord(slot.bucket);
    if (!storageBucket) {
      setError("This media type is not available.");
      return;
    }

    const fileList = Array.from(files);
    setError(null);
    setSuccess(null);
    onBusyChange(true);

    try {
      for (const [index, file] of fileList.entries()) {
        const path = storagePath(file);
        setProgress(`Uploading ${index + 1} of ${fileList.length}…`);
        const { error: uploadError } = await supabase.storage
          .from(storageBucket)
          .upload(path, file, { cacheControl: "3600", upsert: false });
        if (uploadError) throw uploadError;

        if (!slot.multiple) {
          const { error: deleteError } = await supabase
            .from("media")
            .delete()
            .eq("bucket", slot.bucket);
          if (deleteError) {
            await supabase.storage.from(storageBucket).remove([path]);
            throw deleteError;
          }
          const previousPaths = items.map((item) => item.path);
          if (previousPaths.length)
            await supabase.storage.from(storageBucket).remove(previousPaths);
        }

        const { error: insertError } = await supabase.from("media").insert({
          bucket: slot.bucket,
          path,
          sort_order: 0,
        });
        if (insertError) {
          await supabase.storage.from(storageBucket).remove([path]);
          throw insertError;
        }
      }

      setProgress(null);
      setSuccess("Saved");
      await queryClient.invalidateQueries({ queryKey: ["media"] });
      window.setTimeout(() => setSuccess(null), 2200);
    } catch (uploadError) {
      setProgress(null);
      setError(messageFrom(uploadError));
    } finally {
      onBusyChange(false);
    }
  }

  async function remove(item: MediaWithUrl) {
    const storageBucket = storageBucketForRecord(item.bucket);
    if (!storageBucket) return;
    setError(null);
    setSuccess(null);
    onBusyChange(true);

    try {
      const { error: removeError } = await supabase.storage.from(storageBucket).remove([item.path]);
      if (removeError) throw removeError;
      const { error: deleteError } = await supabase.from("media").delete().eq("id", item.id);
      if (deleteError) throw deleteError;
      await queryClient.invalidateQueries({ queryKey: ["media"] });
    } catch (removeError) {
      setError(messageFrom(removeError));
    } finally {
      onBusyChange(false);
    }
  }

  async function saveCaption(item: MediaWithUrl, caption: string) {
    const { error: updateError } = await supabase
      .from("media")
      .update({ caption: caption.trim() || null })
      .eq("id", item.id);
    if (updateError) {
      setError(messageFrom(updateError));
      return;
    }

    setSuccess("Caption saved");
    await queryClient.invalidateQueries({ queryKey: ["media"] });
    window.setTimeout(() => setSuccess(null), 2200);
  }

  const Icon = slot.icon;

  return (
    <section
      data-reveal="true"
      className="manager-upload-section border-b border-border py-9 first:pt-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/55 text-primary">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl text-foreground">{slot.label}</h2>
            <p className="text-sm text-muted-foreground">{slot.hint}</p>
          </div>
        </div>
        <Button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? <Loader2 className="animate-spin" /> : <UploadCloud />}
          Upload
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={slot.accept}
          multiple={slot.multiple}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(event) => {
            void upload(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
      </div>

      {progress ? (
        <p role="status" className="mt-4 text-sm text-primary">
          {progress}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="mt-4 flex items-center gap-1.5 text-sm text-primary">
          <Check className="h-4 w-4" /> {success}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {items.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <figure
              key={item.id}
              data-reveal="true"
              className="manager-media-entry min-w-0 border-b border-border pb-4"
            >
              <div className="manager-media-preview relative aspect-square overflow-hidden rounded-md bg-secondary/45">
                {item.bucket === "intro_video" && item.mediaUrl ? (
                  <video
                    src={item.mediaUrl}
                    controls
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : item.mediaUrl ? (
                  <img
                    src={item.mediaUrl}
                    alt={item.caption ?? ""}
                    className="manager-media-image h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-display italic text-muted-foreground">
                    File unavailable
                  </div>
                )}
              </div>
              <figcaption className="space-y-2 pt-3">
                <Input
                  type="text"
                  defaultValue={item.caption ?? ""}
                  aria-label={`Caption for ${slot.label.toLowerCase()}`}
                  placeholder="Add a caption…"
                  onBlur={(event) => {
                    if ((item.caption ?? "") !== event.currentTarget.value) {
                      void saveCaption(item, event.currentTarget.value);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => void remove(item)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 /> Remove
                </Button>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="mt-6 border-y border-dashed border-border py-8 text-center text-sm text-muted-foreground">
          Nothing here yet.
        </p>
      )}
    </section>
  );
}

export function MediaManager() {
  const media = useMediaWithUrls();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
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
  }, []);

  return (
    <main className="min-h-screen">
      <header className="manager-hero">
        <div className="manager-hero-inner mx-auto flex min-h-64 max-w-7xl flex-wrap items-end justify-between gap-6 px-6 py-10 sm:py-14">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.28em] text-primary-foreground/70">
              Memory archive
            </p>
            <h1 className="mt-2 font-display text-4xl text-primary-foreground sm:text-5xl">
              Your memory book
            </h1>
          </div>
          <Button
            asChild
            variant="ghost"
            className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          >
            <Link to="/">
              <ArrowLeft /> Back to the story
            </Link>
          </Button>
        </div>
      </header>

      <div className="mx-auto min-h-[60svh] max-w-6xl px-6 py-10 sm:py-14">
        <BabyNameManager />
        <GuestSubmissionsManager />
        {SLOTS.map((slot) => (
          <UploadSlot
            key={slot.bucket}
            slot={slot}
            items={media.filter((item) => item.bucket === slot.bucket)}
            busy={busy}
            onBusyChange={setBusy}
          />
        ))}
      </div>
    </main>
  );
}

function GuestSubmissionsManager() {
  const { data, error, isPending } = useQuery(guestSubmissionsQueryOptions);

  if (isPending) {
    return (
      <section className="manager-upload-section border-b border-border py-9">
        <h2 className="font-display text-2xl text-foreground">Guest submissions</h2>
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Loading name guesses and blessings…
        </p>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="manager-upload-section border-b border-border py-9">
        <h2 className="font-display text-2xl text-foreground">Guest submissions</h2>
        <p role="alert" className="mt-3 text-sm text-destructive">
          Could not load submissions. Run the 0002_guest_submissions.sql migration in Supabase and
          reload. {error ? messageFrom(error) : ""}
        </p>
      </section>
    );
  }

  return (
    <section className="manager-upload-section border-b border-border py-9">
      <div className="mb-6">
        <h2 className="font-display text-2xl text-foreground">Guest submissions</h2>
        <p className="text-sm text-muted-foreground">
          Name guesses and family blessings saved from the invitation page.
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 font-medium text-foreground">Name guesses ({data.guesses.length})</h3>
          {data.guesses.length ? (
            <ul className="space-y-3">
              {data.guesses.map((guess) => (
                <li key={guess.id} className="rounded-md border border-border bg-background p-4">
                  <p className="font-medium text-foreground">{guess.guest_name}</p>
                  <p className="font-display text-lg italic text-primary">
                    {guess.baby_name_guess}
                  </p>
                  <time className="text-xs text-muted-foreground">
                    {new Date(guess.created_at).toISOString().replace("T", " ").slice(0, 16)} UTC
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
              No name guesses yet.
            </p>
          )}
        </div>
        <div>
          <h3 className="mb-3 font-medium text-foreground">Blessings ({data.wishes.length})</h3>
          {data.wishes.length ? (
            <ul className="space-y-3">
              {data.wishes.map((wish) => (
                <li key={wish.id} className="rounded-md border border-border bg-background p-4">
                  <p className="font-medium text-foreground">
                    {wish.relative_name}
                    {wish.relationship ? (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {wish.relationship}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                    {wish.wish_message}
                  </p>
                  <time className="mt-2 block text-xs text-muted-foreground">
                    {new Date(wish.created_at).toISOString().replace("T", " ").slice(0, 16)} UTC
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
              No blessings yet.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function BabyNameManager() {
  const { data: savedName } = useSuspenseQuery(babyNameQueryOptions);
  const queryClient = useQueryClient();
  const [name, setName] = useState(savedName ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (savedName) setName(savedName);
  }, [savedName]);

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Enter the baby's name before saving.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    const { error: saveError } = await supabase.rpc("save_baby_name", {
      p_baby_name: trimmedName,
    });

    setSaving(false);
    if (saveError) {
      setError(messageFrom(saveError));
      return;
    }

    setSuccess("Name saved. It will remain hidden until the reveal.");
    await queryClient.invalidateQueries({ queryKey: ["baby-name"] });
  }

  return (
    <section className="manager-upload-section border-b border-border py-9 first:pt-0">
      <div className="mb-5">
        <h2 className="font-display text-2xl text-foreground">Baby’s name</h2>
        <p className="text-sm text-muted-foreground">
          The name is revealed on December 3, 2026 at 11:59 AM IST.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          This manager is public, so anyone who can open this page can change the name.
        </p>
      </div>
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(event) => void saveName(event)}>
        <Input
          type="text"
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
          aria-label="Baby's name"
          placeholder="Enter the name"
          maxLength={80}
          required
        />
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="animate-spin" /> : <Check />}
          Save name
        </Button>
      </form>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="mt-3 text-sm text-primary">
          {success}
        </p>
      ) : null}
    </section>
  );
}
