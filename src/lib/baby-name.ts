import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const NAME_REVEAL_AT = new Date("2026-12-03T11:59:00+05:30");

export const babyNameQueryOptions = queryOptions({
  queryKey: ["baby-name"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("baby_name_reveal")
      .select("baby_name")
      .maybeSingle();

    if (error) throw error;
    return data?.baby_name.trim() || null;
  },
  staleTime: 30_000,
  refetchInterval: 30_000,
});
