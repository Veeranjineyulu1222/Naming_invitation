CREATE TABLE IF NOT EXISTS public.name_guesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_name text NOT NULL,
  baby_name_guess text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relative_name text NOT NULL,
  relationship text,
  wish_message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.name_guesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.name_guesses TO anon, authenticated;
GRANT SELECT, INSERT ON public.wishes TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_name_guesses" ON public.name_guesses;
CREATE POLICY "public_read_name_guesses" ON public.name_guesses
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_name_guesses" ON public.name_guesses;
CREATE POLICY "public_insert_name_guesses" ON public.name_guesses
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_wishes" ON public.wishes;
CREATE POLICY "public_read_wishes" ON public.wishes
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_wishes" ON public.wishes;
CREATE POLICY "public_insert_wishes" ON public.wishes
FOR INSERT TO anon, authenticated WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
