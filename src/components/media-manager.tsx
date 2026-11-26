import { useRef, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Film, ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { mediaQueryOptions, storageBucketForRecord, type MediaWithUrl } from "@/lib/media";

type Slot = {
  bucket: "baby_photos" | "parents_photo" | "intro_video";
  label: string;
  hint: string;
  accept: string;
  multiple: boolean;
  icon: typeof ImagePlus;
};

const SLOTS: Slot[] = [
  { bucket: "baby_photos", label: "Baby Photos", hint: "Add as many as you like", accept: "image/*", multiple: true, icon: ImagePlus },
  { bucket: "parents_photo", label: "Parents’ Photos", hint: "Photos of mom & dad", accept: "image/*", multiple: true, icon: ImagePlus },
  { bucket: "intro_video", label: "Intro Video", hint: "One video — a new upload replaces the old one", accept: "video/*", multiple: false, icon: Film },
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
          const { error: deleteError } = await supabase.from("media").delete().eq("bucket", slot.bucket);
          if (deleteError) {
            await supabase.storage.from(storageBucket).remove([path]);
            throw deleteError;
          }
          const previousPaths = items.map((item) => item.path);
          if (previousPaths.length) await supabase.storage.from(storageBucket).remove(previousPaths);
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
    <section className="border-b border-border py-9 first:pt-0">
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

      {progress ? <p role="status" className="mt-4 text-sm text-primary">{progress}</p> : null}
      {success ? (
        <p role="status" className="mt-4 flex items-center gap-1.5 text-sm text-primary">
          <Check className="h-4 w-4" /> {success}
        </p>
      ) : null}
      {error ? <p role="alert" className="mt-4 text-sm text-destructive">{error}</p> : null}

      {items.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <figure key={item.id} className="min-w-0 border-b border-border pb-4">
              <div className="relative aspect-square overflow-hidden rounded-md bg-secondary/45">
                {item.bucket === "intro_video" && item.mediaUrl ? (
                  <video src={item.mediaUrl} controls playsInline className="h-full w-full object-cover" />
                ) : item.mediaUrl ? (
                  <img src={item.mediaUrl} alt={item.caption ?? ""} className="h-full w-full object-cover" />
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
  const { data: media } = useSuspenseQuery(mediaQueryOptions);
  const [busy, setBusy] = useState(false);

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-10 sm:py-14">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-8">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.28em] text-primary">Manage</p>
          <h1 className="mt-2 font-display text-4xl text-foreground">Your memory book</h1>
        </div>
        <Button asChild variant="outline">
          <Link to="/">
            <ArrowLeft /> Back to site
          </Link>
        </Button>
      </header>

      {SLOTS.map((slot) => (
        <UploadSlot
          key={slot.bucket}
          slot={slot}
          items={media.filter((item) => item.bucket === slot.bucket)}
          busy={busy}
          onBusyChange={setBusy}
        />
      ))}
    </main>
  );
}