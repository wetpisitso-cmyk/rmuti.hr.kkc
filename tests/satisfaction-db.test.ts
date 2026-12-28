import { test, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Disposable local cluster only. Do not connect to a developer's configured DB.
const root = "/usr/lib/postgresql";
const pg = existsSync(root) ? readdirSync(root).map(v=>join(root,v,"bin"))
  .find(bin=>existsSync(join(bin,"initdb"))) : undefined;
test.skipIf(!pg || process.getuid?.() === 0)("survey access, constraints, retries, round totals in local Postgres", () => {
  const dir=mkdtempSync(join(tmpdir(),"survey-"));
  const data=join(dir,"pgdata");
  const run=(cmd:string,args:string[],input?:string)=>execFileSync(join(pg!,cmd),args,
    {encoding:"utf8",input,timeout:20000});
  let started=false;
  try {
    run("initdb",["-D",data,"-U","postgres","--no-locale","-E","UTF8","-A","trust"]);
    run("pg_ctl",["-D",data,"-l",join(dir,"pg.log"),"-o","-h '' -k "+dir+" -p 5439","-w","start"]);
    started=true;
    const sql=readFileSync("supabase/migrations/20261228073000_recruitment_satisfaction.sql","utf8");
    const result=run("psql",["-X","-h",dir,"-p","5439","-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1","-At"],`
      create role anon;
      create role authenticated;
      create schema private;
      create schema auth;
      grant usage on schema private to authenticated;
      create function auth.uid() returns uuid language sql as $$
        select current_setting('test.uid')::uuid;
      $$;
      create table public.user_roles(user_id uuid, role text);
      create function private.can(text) returns boolean language sql as $$
        select exists(select from public.user_roles where user_id=auth.uid() and role='admin' and $1='reports');
      $$;
      create table public.applications(id uuid primary key, user_id uuid, job_id uuid,
        submitted_at timestamptz, archived_at timestamptz, status text);
      create table public.job_positions(id uuid, round_id uuid);
      create table public.recruitment_rounds(id uuid,name text, opens_at timestamptz);
      insert into public.user_roles values(md5('owner')::uuid,'applicant'),(md5('hr')::uuid,'admin');
      insert into public.recruitment_rounds values(md5('round')::uuid,'Test',now());
      insert into public.job_positions values(md5('job')::uuid,md5('round')::uuid);
      insert into public.applications select md5(t)::uuid, md5('owner')::uuid, md5('job')::uuid,
        case when t='draft' then null else now() end, null, t
        from unnest(array['submitted','draft','withdrawn']) t;
      ${sql}
      set role authenticated;
      do $test$
      declare app uuid:=md5('submitted')::uuid; r jsonb;
      begin
        if has_function_privilege('anon','public.application_satisfaction(uuid,integer[],text)','execute')
          or has_function_privilege('anon','public.satisfaction_report(uuid,integer)','execute')
          or has_table_privilege('authenticated','private.satisfaction_responses','select') then
          raise exception 'unexpected direct access'; end if;
        perform set_config('test.uid',md5('hr')::uuid::text,true);
        if public.satisfaction_report()->'counts'->0 <> '[0,0,0,0,0]'::jsonb then raise exception 'empty'; end if;
        begin perform public.application_satisfaction(app,array[5,5,5,5]); raise exception 'wrong owner';
          exception when insufficient_privilege then null; end;
        perform set_config('test.uid',md5('owner')::uuid::text,true);
        begin perform public.satisfaction_report(); raise exception 'report access';
          exception when insufficient_privilege then null; end;
        begin perform public.application_satisfaction(md5('draft')::uuid,array[5,5,5,5]); raise exception 'draft';
          exception when insufficient_privilege then null; end;
        begin perform public.application_satisfaction(md5('withdrawn')::uuid,array[5,5,5,5]); raise exception 'withdrawn';
          exception when insufficient_privilege then null; end;
        begin perform public.application_satisfaction(app,array[1,2,3,6]); raise exception 'range';
          exception when check_violation then null; end;
        begin perform public.application_satisfaction(app,array[1,2,3]); raise exception 'missing';
          exception when check_violation then null; end;
        begin perform public.application_satisfaction(app,array[1,2,3,4],repeat('z',501)); raise exception 'length';
          exception when check_violation then null; end;
        if public.application_satisfaction(app) then raise exception 'invalid consumed attempt'; end if;
        if not public.application_satisfaction(app,array[1,2,3,5],'  good ') then raise exception 'not accepted'; end if;
        if not public.application_satisfaction(app) then raise exception 'status'; end if;
        if public.application_satisfaction(app,array[4,4,4,4]) then raise exception 'duplicate'; end if;
        perform set_config('test.uid',md5('hr')::uuid::text,true);
        r:=public.satisfaction_report(md5('round')::uuid);
        if r->'counts'->3 <> '[0,0,0,0,1]'::jsonb or r->'comments'->>0 <> 'good'
          or r::text like '%'||app::text||'%' then raise exception 'bad result %',r; end if;
        if public.satisfaction_report(md5('other')::uuid)->'counts'->3 <> '[0,0,0,0,0]'::jsonb then
          raise exception 'round filter'; end if;
      end;
      $test$;
      select 'survey verified';
    `);
    expect(result).toContain("survey verified");
  } finally {
    if(started) run("pg_ctl",["-D",data,"-m","fast","-w","stop"]);
    rmSync(dir,{force:true,recursive:true});
  }
},45000);
