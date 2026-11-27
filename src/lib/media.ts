import { useEffect, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Media = Tables<"media">;
export type MediaWithUrl = Media & { mediaUrl: string | null };

const storageBuckets: Record<string, string> = {
  baby_photos: "baby-photos",
  parents_photo: "parents-photo",
  intro_video: "intro-video",
};

export function storageBucketForRecord(bucket: string): string | null {
  return storageBuckets[bucket] ?? null;
}

async function loadMedia(): Promise<MediaWithUrl[]> {
  const { data, error } = await supabase
    .from("media")
    .select("*")
    .order("sort_order")
    .order("created_at");

  if (error) throw error;

  return (data ?? []).map((item) => ({ ...item, mediaUrl: null }));
}

export const mediaQueryOptions = queryOptions({
  queryKey: ["media"],
  queryFn: loadMedia,
  staleTime: 30_000,
});

export function useMediaWithUrls(): MediaWithUrl[] {
  const { data: media } = useSuspenseQuery(mediaQueryOptions);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadUrls() {
      const entries = await Promise.all(
        media.map(async (item): Promise<[string, string | null]> => {
          const storageBucket = storageBucketForRecord(item.bucket);
          if (!storageBucket) return [item.id, null];

          const { data, error } = await supabase.storage
            .from(storageBucket)
            .createSignedUrl(item.path, 3600);

          return [item.id, error ? null : data.signedUrl];
        }),
      );

      if (!cancelled) {
        setMediaUrls(
          Object.fromEntries(
            entries.filter((entry): entry is [string, string] => entry[1] !== null),
          ),
        );
      }
    }

    void loadUrls();
    return () => {
      cancelled = true;
    };
  }, [media]);

  return media.map((item) => ({ ...item, mediaUrl: mediaUrls[item.id] ?? null }));
}
