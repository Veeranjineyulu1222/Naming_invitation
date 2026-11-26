CREATE TABLE public.media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket text NOT NULL,
  path text NOT NULL,
  caption text,
  taken_at date,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO anon, authenticated;
GRANT ALL ON public.media TO service_role;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "media_select" ON public.media FOR SELECT
TO anon, authenticated USING (true);
CREATE POLICY "media_insert" ON public.media FOR INSERT
TO anon, authenticated WITH CHECK (true);
CREATE POLICY "media_update" ON public.media FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "media_delete" ON public.media FOR DELETE
TO anon, authenticated USING (true);
CREATE POLICY "public_read_media_buckets" ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id IN ('baby-photos', 'parents-photo', 'intro-video'));
CREATE POLICY "public_insert_media_buckets" ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id IN ('baby-photos', 'parents-photo', 'intro-video'));
CREATE POLICY "public_update_media_buckets" ON storage.objects FOR UPDATE
TO anon, authenticated
USING (bucket_id IN ('baby-photos', 'parents-photo', 'intro-video'))
WITH CHECK (bucket_id IN ('baby-photos', 'parents-photo', 'intro-video'));
CREATE POLICY "public_delete_media_buckets" ON storage.objects FOR DELETE
TO anon, authenticated
USING (bucket_id IN ('baby-photos', 'parents-photo', 'intro-video'));