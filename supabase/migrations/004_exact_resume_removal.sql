-- Match exactly the same owner/version.pdf path accepted by the insert policy.
alter policy "remove own tracker PDFs" on storage.objects
using (
 bucket_id = 'tracker-resumes'
 and (storage.foldername(name))[1] = (select auth.uid())::text
 and name ~ '^[0-9a-f-]+/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]pdf$'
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
