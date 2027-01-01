-- Apply after 001 in a dedicated project.
begin;
drop policy if exists "write own tracker PDFs" on storage.objects;
create policy "write own tracker PDFs" on storage.objects for insert to authenticated
with check (
  bucket_id = 'tracker-resumes'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and name ~ '^[0-9a-f-]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]pdf$'
);
drop policy if exists "remove own tracker PDFs" on storage.objects;
create policy "remove own tracker PDFs" on storage.objects for delete to authenticated
using (
 bucket_id = 'tracker-resumes'
 and (storage.foldername(name))[1] = (select auth.uid())::text
 and exists (
  select 1 from public.tracker_workspaces w
  where w.owner = (select auth.uid())
    and (w.data->'pendingRemoval') ? split_part(storage.filename(storage.objects.name),'.',1)
    and not exists (
      select 1 from jsonb_array_elements(w.data->'resumes') r
      where r->>'path' = storage.objects.name
    )
 )
);
commit;
