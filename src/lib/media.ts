import { queryOptions } from "@tanstack/react-query";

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

  return Promise.all(
    (data ?? []).map(async (item) => {
      const storageBucket = storageBucketForRecord(item.bucket);
      if (!storageBucket) return { ...item, mediaUrl: null };

      const { data: signedFile, error: signedFileError } = await supabase.storage
        .from(storageBucket)
        .createSignedUrl(item.path, 3600);

      if (signedFileError) return { ...item, mediaUrl: null };
      return { ...item, mediaUrl: signedFile.signedUrl };
    }),
  );
}

export const mediaQueryOptions = queryOptions({
  queryKey: ["media"],
  queryFn: loadMedia,
  staleTime: 30_000,
});