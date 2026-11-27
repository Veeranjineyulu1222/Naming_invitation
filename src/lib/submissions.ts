import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type NameGuess = Tables<"name_guesses">;
export type Wish = Tables<"wishes">;

export async function saveNameGuess(guestName: string, babyNameGuess: string): Promise<void> {
  const { error } = await supabase.from("name_guesses").insert({
    guest_name: guestName,
    baby_name_guess: babyNameGuess,
  });
  if (error) throw error;
}

export async function saveWish(
  relativeName: string,
  relationship: string | null,
  wishMessage: string,
): Promise<void> {
  const { error } = await supabase.from("wishes").insert({
    relative_name: relativeName,
    relationship,
    wish_message: wishMessage,
  });
  if (error) throw error;
}

export const guestSubmissionsQueryOptions = queryOptions({
  queryKey: ["guest-submissions"],
  queryFn: async () => {
    const [guessesResult, wishesResult] = await Promise.all([
      supabase.from("name_guesses").select("*").order("created_at", { ascending: false }),
      supabase.from("wishes").select("*").order("created_at", { ascending: false }),
    ]);

    if (guessesResult.error) throw guessesResult.error;
    if (wishesResult.error) throw wishesResult.error;

    return {
      guesses: guessesResult.data ?? [],
      wishes: wishesResult.data ?? [],
    };
  },
  refetchInterval: 10_000,
});
