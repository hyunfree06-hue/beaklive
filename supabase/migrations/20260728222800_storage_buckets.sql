-- Storage buckets for avatars and product thumbnails

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'avatars',
    'avatars',
    true,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'product-thumbnails',
    'product-thumbnails',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do nothing;

create policy "avatars_public_read"
  on storage.objects for select
  to authenticated, anon
  using (bucket_id = 'avatars');

create policy "avatars_own_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_own_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_own_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "product_thumbs_public_read"
  on storage.objects for select
  to authenticated, anon
  using (bucket_id = 'product-thumbnails');

create policy "product_thumbs_host_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "product_thumbs_host_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'product-thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "product_thumbs_host_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
