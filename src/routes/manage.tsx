import { createFileRoute } from "@tanstack/react-router";

import { MediaManager } from "@/components/media-manager";
import { babyNameQueryOptions } from "@/lib/baby-name";
import { mediaQueryOptions } from "@/lib/media";

export const Route = createFileRoute("/manage")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(mediaQueryOptions),
      context.queryClient.ensureQueryData(babyNameQueryOptions),
    ]),
  head: () => ({
    meta: [
      { title: "Manage Memories | Our Little One" },
      {
        name: "description",
        content:
          "Manage the name reveal, photos, captions, and intro film in the Our Little One memory book.",
      },
      { property: "og:title", content: "Manage Memories | Our Little One" },
      {
        property: "og:description",
        content:
          "Manage the name reveal, photos, captions, and intro film in the Our Little One memory book.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MediaManager,
});
