-- Keep eligibility/deduplication separate from the ratings. No join key or
-- precise submission time on responses. No writes to existing application data.
create table private.satisfaction_participation (
  application_id uuid primary key references public.applications(id) on delete cascade
);
create table private.satisfaction_responses (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null,
  scores integer[] not null check (
    array_ndims(scores) = 1 and array_lower(scores,1) = 1 and cardinality(scores) = 4
    and array_position(scores, null) is null and scores <@ array[1,2,3,4,5]
  ),
  comment_text text check (char_length(comment_text) <= 500)
);
create index satisfaction_responses_round_idx on private.satisfaction_responses(round_id);
alter table private.satisfaction_participation enable row level security;
alter table private.satisfaction_responses enable row level security;
revoke all on private.satisfaction_participation, private.satisfaction_responses from public, anon, authenticated;

-- A status check uses null scores. Both paths require a submitted application
-- owned by the caller. A concurrent repeat must not create another response.
create function private.application_satisfaction(p_application uuid, p_scores integer[], p_comment text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  rid uuid;
begin
  if actor is null then raise insufficient_privilege; end if;
  select j.round_id into rid
  from public.applications a join public.job_positions j on j.id = a.job_id
  join public.user_roles u on u.user_id = a.user_id and u.role = 'applicant'
  where a.id = p_application and a.user_id = actor and a.submitted_at is not null
    and a.archived_at is null and a.status not in ('draft','withdrawn')
  for share of a;
  if rid is null then raise insufficient_privilege; end if;
  if p_scores is null then
    return exists(select from private.satisfaction_participation where application_id = p_application);
  end if;
  insert into private.satisfaction_participation values (p_application)
    on conflict (application_id) do nothing;
  if not found then return false; end if;
  insert into private.satisfaction_responses(round_id,scores,comment_text)
    values(rid,p_scores,nullif(btrim(p_comment),''));
  return true;
end;
$$;

create function public.application_satisfaction(
  p_application uuid, p_scores integer[] default null, p_comment text default null
) returns boolean language sql security invoker set search_path = '' as $$
  select private.application_satisfaction(p_application,p_scores,p_comment);
$$;

-- Only provide distributions and a separate page of plain comments. No
-- application numbers, usernames, respondent-level ratings or timestamps.
create function private.satisfaction_report(p_round uuid, p_page integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or private.can('reports') is not true then
    raise insufficient_privilege;
  end if;
  if p_page is null or p_page < 0 then raise invalid_parameter_value; end if;
  return jsonb_build_object(
    'rounds', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id,'name',r.name)
        order by r.opens_at desc, r.id),'[]'::jsonb)
      from public.recruitment_rounds r where exists(
        select from private.satisfaction_responses s where s.round_id = r.id)),
    'counts', (select jsonb_agg(bins order by question) from (
        select question, jsonb_build_array(
          count(*) filter(where score = 1), count(*) filter(where score = 2),
          count(*) filter(where score = 3), count(*) filter(where score = 4),
          count(*) filter(where score = 5)) as bins
        from generate_series(1,4) as q(question)
        left join (select u.pos, u.score from private.satisfaction_responses s
          cross join lateral unnest(s.scores) with ordinality as u(score,pos)
          where p_round is null or s.round_id = p_round) ratings on ratings.pos = question
        group by question
      ) items),
    'commentCount', (select count(comment_text) from private.satisfaction_responses
      where p_round is null or round_id = p_round),
    'comments', (select coalesce(jsonb_agg(c.comment_text order by c.id),'[]'::jsonb) from (
        select id,comment_text from private.satisfaction_responses
        where comment_text is not null and (p_round is null or round_id = p_round)
        order by id limit 10 offset (p_page::bigint * 10)
      ) c)
  );
end;
$$;

create function public.satisfaction_report(p_round uuid default null, p_page integer default 0)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.satisfaction_report(p_round,p_page);
$$;

revoke all on function private.application_satisfaction(uuid,integer[],text),
  public.application_satisfaction(uuid,integer[],text), private.satisfaction_report(uuid,integer),
  public.satisfaction_report(uuid,integer) from public, anon, authenticated;
grant execute on function private.application_satisfaction(uuid,integer[],text),
  public.application_satisfaction(uuid,integer[],text), private.satisfaction_report(uuid,integer),
  public.satisfaction_report(uuid,integer) to authenticated;
