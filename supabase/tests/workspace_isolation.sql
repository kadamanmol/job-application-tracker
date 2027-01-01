-- Disposable Supabase staging only, after migrations 001 through 004.
-- Requires a privileged SQL session able to SET ROLE authenticated.
-- A passing run ends with ROLLBACK. Roll back on a failed assertion as well.
begin;
do $test$
declare
  student_a uuid := gen_random_uuid();
  student_b uuid := gen_random_uuid();
  workspace jsonb := '{"jobs":[],"resumes":[],"queue":[],"seen":[]}';
  affected integer;
  principal text;
  tbl text;
begin
  -- Inspect grants without retrieving any customer data or token material.
  foreach tbl in array array['public.tracker_workspaces','public.gmail_connections','public.gmail_oauth_requests']
  loop
    if not exists (select 1 from pg_class where oid = tbl::regclass and relrowsecurity) then
      raise exception 'Missing row-level security on %', tbl;
    end if;
    foreach principal in array array['anon','authenticated'] loop
      if principal='authenticated' and tbl='public.tracker_workspaces' then continue; end if;
      if has_any_column_privilege(principal, tbl, 'SELECT, INSERT, UPDATE, REFERENCES')
        or has_table_privilege(principal, tbl, 'DELETE, TRUNCATE, TRIGGER') then
        raise exception 'Unexpected access for % on %', principal, tbl;
      end if;
    end loop;
  end loop;
  if has_column_privilege('authenticated','public.tracker_workspaces','owner','UPDATE')
    or has_table_privilege('authenticated','public.tracker_workspaces','DELETE, TRUNCATE') then
    raise exception 'Students may not change the owner or delete a workspace directly';
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='storage' and tablename='objects' and cmd='DELETE'
      and policyname='remove own tracker PDFs' and qual like '%pendingRemoval%'
  ) then
    raise exception 'Migration 003 must protect referenced PDF versions';
  end if;
  if not exists (
    select 1 from storage.buckets
    where id = 'tracker-resumes' and public is false
      and file_size_limit = 5242880
      and allowed_mime_types = array['application/pdf']::text[]
  ) then
    raise exception 'Private resume bucket settings differ from migration 001';
  end if;

  insert into auth.users (id, aud, role, email, created_at, updated_at)
  select id, 'authenticated', 'authenticated', id::text || '@example.invalid', now(), now()
  from (values (student_a), (student_b)) as students(id);

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', student_a::text, true);
  perform set_config('request.jwt.claims',
    jsonb_build_object('sub', student_a, 'role', 'authenticated')::text, true);

  if auth.uid() is distinct from student_a then
    raise exception 'Student A identity was not applied';
  end if;
  insert into public.tracker_workspaces (data) values (workspace);
  begin
    insert into public.tracker_workspaces (owner, data) values (student_b, workspace);
    raise exception 'Student A created a workspace for B';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.tracker_workspaces set revision=1, data=workspace - 'resumes' where owner=student_a;
    raise exception 'An incomplete workspace was accepted';
  exception when check_violation then null;
  end;
  update public.tracker_workspaces
    set data = workspace || '{"seen":["event-a"]}'::jsonb, revision = 1
    where owner = student_a and revision = 0;
  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'Student A could not save the first revision';
  end if;

  update public.tracker_workspaces set data = workspace, revision = 1
    where owner = student_a and revision = 0;
  if found then
    raise exception 'A stale client overwrote the current revision';
  end if;
  begin
    update public.tracker_workspaces set revision = 1 where owner = student_a;
    raise exception 'Revision guard accepted an unchanged revision';
  exception when raise_exception then
    if sqlerrm <> 'Stale workspace' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub', student_b::text, true);
  perform set_config('request.jwt.claims',
    jsonb_build_object('sub', student_b, 'role', 'authenticated')::text, true);
  if auth.uid() is distinct from student_b then
    raise exception 'Student B identity was not applied';
  end if;
  insert into public.tracker_workspaces (data) values (workspace);
  if not exists (
    select 1 from public.tracker_workspaces
    where owner = student_b and revision = 0 and data = workspace
  ) then
    raise exception 'Student B could not read their own workspace';
  end if;
  if exists (select 1 from public.tracker_workspaces where owner = student_a) then
    raise exception 'Student B could read A';
  end if;
  update public.tracker_workspaces set data = workspace, revision = 2 where owner = student_a;
  if found then
    raise exception 'Student B could overwrite A';
  end if;

  perform set_config('request.jwt.claim.sub', student_a::text, true);
  perform set_config('request.jwt.claims',
    jsonb_build_object('sub', student_a, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.tracker_workspaces where owner = student_b)
     or not exists (
       select 1 from public.tracker_workspaces
       where owner = student_a and revision = 1 and data->'seen' = '["event-a"]'::jsonb
     ) then
    raise exception 'Student A isolation or saved state failed';
  end if;
  begin
    update public.tracker_workspaces set owner=student_b, revision=2 where owner=student_a;
    raise exception 'Student A changed the workspace owner';
  exception when insufficient_privilege then null;
  end;
  reset role;
  raise notice 'Workspace isolation, revision checks and bucket settings passed';
end
$test$;
rollback;
