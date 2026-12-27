-- Private alpha: one versioned workspace per signed-in student.
-- Run once in a dedicated Supabase project. Never put a service key in the app.
create table public.tracker_workspaces (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision integer not null default 0 check (revision >= 0),
  data jsonb not null check (
    jsonb_typeof(data)='object'
    and data ?& array['jobs','resumes','queue','seen']
    and jsonb_typeof(data->'jobs')='array'
    and jsonb_typeof(data->'resumes')='array'
    and jsonb_typeof(data->'queue')='array'
    and jsonb_typeof(data->'seen')='array'
    and octet_length(data::text) <= 4000000
  )
);
alter table public.tracker_workspaces enable row level security;
revoke all on public.tracker_workspaces from public, anon, authenticated;
grant select, insert on public.tracker_workspaces to authenticated;
grant update (data, revision) on public.tracker_workspaces to authenticated;
create policy "read my tracker" on public.tracker_workspaces for select to authenticated using (owner=(select auth.uid()));
create policy "create my tracker" on public.tracker_workspaces for insert to authenticated with check (owner=(select auth.uid()) and revision=0);
create policy "update my tracker" on public.tracker_workspaces for update to authenticated using (owner=(select auth.uid())) with check (owner=(select auth.uid()));

create function public.tracker_revision_guard() returns trigger language plpgsql
set search_path='' as $$
begin
  if new.revision <> old.revision+1 then raise exception 'Stale workspace'; end if;
  return new;
end;
$$;
create trigger tracker_revision before update on public.tracker_workspaces
for each row execute function public.tracker_revision_guard();

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('tracker-resumes','tracker-resumes',false,5242880,array['application/pdf']);
create policy "read own tracker PDFs" on storage.objects for select to authenticated
using (bucket_id='tracker-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "write own tracker PDFs" on storage.objects for insert to authenticated
with check (bucket_id='tracker-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text and lower(storage.extension(name))='pdf');
create policy "remove own tracker PDFs" on storage.objects for delete to authenticated
using (bucket_id='tracker-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
