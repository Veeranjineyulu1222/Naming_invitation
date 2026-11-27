import { createFileRoute } from "@tanstack/react-router";
import { MemoryBook } from "@/components/memory-book";
import { babyNameQueryOptions } from "@/lib/baby-name";
import { mediaQueryOptions } from "@/lib/media";

export const Route = createFileRoute("/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(mediaQueryOptions),
      context.queryClient.ensureQueryData(babyNameQueryOptions),
    ]),
  head: () => ({
    meta: [
      { title: "Our Little One | A Baby Memory Book" },
      {
        name: "description",
        content: "A keepsake of our baby’s first moments, our family, and the story in between.",
      },
      { property: "og:title", content: "Our Little One | A Baby Memory Book" },
      {
        property: "og:description",
        content: "A keepsake of our baby’s first moments, our family, and the story in between.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MemoryBook,
});
