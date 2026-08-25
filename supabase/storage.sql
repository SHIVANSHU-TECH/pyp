-- Storage bucket + policies for promotion images.
-- Run after schema.sql in the Supabase SQL editor.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'promotion-images',
  'promotion-images',
  true,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS "promotion_images_public_read" ON storage.objects;
CREATE POLICY "promotion_images_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'promotion-images');

DROP POLICY IF EXISTS "promotion_images_user_insert" ON storage.objects;
CREATE POLICY "promotion_images_user_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'promotion-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "promotion_images_user_update" ON storage.objects;
CREATE POLICY "promotion_images_user_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'promotion-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "promotion_images_user_delete" ON storage.objects;
CREATE POLICY "promotion_images_user_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'promotion-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
