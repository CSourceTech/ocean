
create policy "own files select" on storage.objects for select to authenticated using (bucket_id in ('resumes','certificates') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files insert" on storage.objects for insert to authenticated with check (bucket_id in ('resumes','certificates') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files update" on storage.objects for update to authenticated using (bucket_id in ('resumes','certificates') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own files delete" on storage.objects for delete to authenticated using (bucket_id in ('resumes','certificates') and (storage.foldername(name))[1] = (select auth.uid())::text);
