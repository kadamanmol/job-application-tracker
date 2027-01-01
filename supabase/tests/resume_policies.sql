-- Disposable staging only. Evaluate installed RLS predicates on synthetic paths
-- under the student role. No Storage objects are created or modified.
begin;
do $check$
declare
 s uuid:=gen_random_uuid();
 filename text:=gen_random_uuid()::text;
 own_path text:=s::text||'/'||filename||'.pdf';
 other_path text:=gen_random_uuid()::text||'/'||filename||'.pdf';
 mismatches int;
 read_rule text;
 write_rule text;
 remove_rule text;
begin
 insert into auth.users(id,aud,role,email,created_at,updated_at) values (s,'authenticated','authenticated',s::text||'@example.invalid',now(),now());
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',s::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',s,'role','authenticated')::text,true);
 insert into public.tracker_workspaces(data) values ('{"jobs":[],"resumes":[],"queue":[],"seen":[]}');
 -- The catalog expressions come from the three trusted tracker migrations.
 select qual into strict read_rule from pg_policies where schemaname='storage'
  and tablename='objects' and policyname='read own tracker PDFs' and cmd='SELECT';
 select with_check into strict write_rule from pg_policies where schemaname='storage'
  and tablename='objects' and policyname='write own tracker PDFs' and cmd='INSERT';
 select qual into strict remove_rule from pg_policies where schemaname='storage'
  and tablename='objects' and policyname='remove own tracker PDFs' and cmd='DELETE';
 -- No deletion request, then a referenced version, then a retired version.
 for i in 0..2 loop
 if i=1 then
  update public.tracker_workspaces set data=data||jsonb_build_object('pendingRemoval',array[filename],'resumes',jsonb_build_array(jsonb_build_object('path',own_path))),revision=1 where owner=s;
 elsif i=2 then
  update public.tracker_workspaces set data=data||'{"resumes":[]}'::jsonb,revision=2 where owner=s;
 end if;
 execute format($probe$
  with objects(bucket_id,name,readable,writable,removable) as (
   values ('tracker-resumes',$1,true,true,$4), ('tracker-resumes',$2,false,false,false),
          ('tracker-resumes',$3||'/invalid.pdf',true,false,false),
          ('tracker-resumes',$1||'.txt',true,false,false),
          ('tracker-resumes',$3||'/extra/'||split_part($1,'/',2),true,false,false),
          ('elsewhere',$1,false,false,false))
  select count(*) from objects where (%s) is distinct from readable
   or (%s) is distinct from writable or (%s) is distinct from removable
 $probe$,read_rule,write_rule,remove_rule)
 into mismatches using own_path,other_path,s::text,i=2;
 if mismatches<>0 then raise exception 'Policy mismatch in state %',i; end if;
 end loop;
 reset role;
end
$check$;
select 'storage_predicates_passed' as result;
rollback;
