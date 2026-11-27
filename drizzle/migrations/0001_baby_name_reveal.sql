CREATE TABLE IF NOT EXISTS public.baby_name_reveal (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  baby_name text NOT NULL DEFAULT '',
  reveal_at timestamptz NOT NULL DEFAULT '2026-12-03 11:59:00+05:30'
);

INSERT INTO public.baby_name_reveal (id, baby_name, reveal_at)
VALUES (true, '', '2026-12-03 11:59:00+05:30')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.baby_name_reveal ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.baby_name_reveal TO anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.baby_name_reveal FROM anon, authenticated;

DROP POLICY IF EXISTS "public_read_baby_name_after_reveal" ON public.baby_name_reveal;
CREATE POLICY "public_read_baby_name_after_reveal" ON public.baby_name_reveal
FOR SELECT TO anon, authenticated
USING (now() >= reveal_at AND baby_name <> '');

CREATE OR REPLACE FUNCTION public.save_baby_name(p_baby_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_baby_name IS NULL
    OR pg_catalog.length(pg_catalog.btrim(p_baby_name)) NOT BETWEEN 1 AND 80 THEN
    RAISE EXCEPTION 'Baby name must contain between 1 and 80 characters.'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.baby_name_reveal (id, baby_name)
  VALUES (true, pg_catalog.btrim(p_baby_name))
  ON CONFLICT (id) DO UPDATE SET baby_name = EXCLUDED.baby_name;
END;
$$;

REVOKE ALL ON FUNCTION public.save_baby_name(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_baby_name(text) TO anon, authenticated;
