insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', false),
  ('supporter-clubs', 'supporter-clubs', true);

create policy "avatar propio" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select fans.current_profile_id())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select fans.current_profile_id())::text);