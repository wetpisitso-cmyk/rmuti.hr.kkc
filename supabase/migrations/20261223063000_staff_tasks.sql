create table public.staff_tasks (
 id uuid primary key default gen_random_uuid(),
 title text not null check (length(btrim(title)) between 1 and 200),
 assignee uuid not null references public.profiles(id) on delete cascade,
 assigned_by uuid default auth.uid() references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 due_date date not null,
 done boolean not null default false
);
create index staff_tasks_queue on public.staff_tasks(assignee,done,due_date);
create index staff_tasks_sender on public.staff_tasks(assigned_by);
alter table public.staff_tasks enable row level security;
revoke all on public.staff_tasks from public, anon, authenticated;
grant select, insert(title,assignee,due_date), update(done) on public.staff_tasks to authenticated;
create policy task_read on public.staff_tasks for select to authenticated using (
 exists (select 1 from public.user_roles me where me.user_id=(select auth.uid()) and me.role='admin') or ((select private.is_staff()) and assignee=(select auth.uid()))
);
create policy task_create on public.staff_tasks for insert to authenticated with check (
 exists (select 1 from public.user_roles me where me.user_id=(select auth.uid()) and me.role='admin') and assigned_by=(select auth.uid())
 and exists (select 1 from public.user_roles r where r.user_id=assignee and r.role in ('hr','admin'))
);
create policy task_complete on public.staff_tasks for update to authenticated using (
 exists (select 1 from public.user_roles me where me.user_id=(select auth.uid()) and me.role='admin') or ((select private.is_staff()) and assignee=(select auth.uid()))
) with check (
 exists (select 1 from public.user_roles me where me.user_id=(select auth.uid()) and me.role='admin') or ((select private.is_staff()) and assignee=(select auth.uid()))
);
