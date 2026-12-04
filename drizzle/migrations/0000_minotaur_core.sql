
create type public.app_role as enum ('admin','user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, email text, mobile text, college text, goal text,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create policy "profiles select" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "profiles insert" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, mobile, full_name)
  values (new.id, new.email, new.phone, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null, provider text not null, category text not null,
  cert_status text, url text not null unique,
  skills text[] not null default '{}', level text not null default 'Beginner',
  created_at timestamptz not null default now()
);
create index courses_category_idx on public.courses (category);
grant select on public.courses to anon, authenticated;
grant insert, update, delete on public.courses to authenticated;
grant all on public.courses to service_role;
alter table public.courses enable row level security;
create policy "courses read" on public.courses for select to anon, authenticated using (true);
create policy "courses admin insert" on public.courses for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "courses admin update" on public.courses for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "courses admin delete" on public.courses for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  file_path text, file_name text, raw_text text,
  parsed jsonb, version integer not null default 1,
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.resumes to authenticated;
grant all on public.resumes to service_role;
alter table public.resumes enable row level security;
create policy "resumes select" on public.resumes for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "resumes insert" on public.resumes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "resumes update" on public.resumes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  course_id uuid not null references public.courses(id) on delete cascade,
  reason text, score real not null default 0,
  status text not null default 'recommended',
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index recommendations_course_idx on public.recommendations (course_id);
grant select, insert, update, delete on public.recommendations to authenticated;
grant all on public.recommendations to service_role;
alter table public.recommendations enable row level security;
create policy "rec select" on public.recommendations for select to authenticated using (user_id = (select auth.uid()));
create policy "rec insert" on public.recommendations for insert to authenticated with check (user_id = (select auth.uid()));
create policy "rec update" on public.recommendations for update to authenticated using (user_id = (select auth.uid()));
create policy "rec delete" on public.recommendations for delete to authenticated using (user_id = (select auth.uid()));

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  course_id uuid references public.courses(id) on delete set null,
  title text not null, issuer text, file_path text not null,
  created_at timestamptz not null default now()
);
create index certificates_user_idx on public.certificates (user_id, created_at desc);
create index certificates_course_idx on public.certificates (course_id);
grant select, insert, delete on public.certificates to authenticated;
grant all on public.certificates to service_role;
alter table public.certificates enable row level security;
create policy "cert select" on public.certificates for select to authenticated using (user_id = (select auth.uid()));
create policy "cert insert" on public.certificates for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cert delete" on public.certificates for delete to authenticated using (user_id = (select auth.uid()));

create table public.hr_contacts (
  id uuid primary key default gen_random_uuid(),
  name text, email text not null unique, company text, industry text, location text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.hr_contacts to authenticated;
grant all on public.hr_contacts to service_role;
alter table public.hr_contacts enable row level security;
create policy "hr admin select" on public.hr_contacts for select to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "hr admin insert" on public.hr_contacts for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "hr admin update" on public.hr_contacts for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "hr admin delete" on public.hr_contacts for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));

create table public.outreach_sends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  contact_id uuid not null references public.hr_contacts(id) on delete cascade,
  resume_version integer not null,
  status text not null default 'queued',
  sent_at timestamptz not null default now(),
  unique (user_id, contact_id, resume_version)
);
create index outreach_user_idx on public.outreach_sends (user_id, sent_at desc);
create index outreach_contact_idx on public.outreach_sends (contact_id);
grant select on public.outreach_sends to authenticated;
grant all on public.outreach_sends to service_role;
alter table public.outreach_sends enable row level security;
create policy "outreach select" on public.outreach_sends for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));

create table public.subscriptions (
  user_id uuid primary key,
  status text not null default 'pending',
  amount integer not null default 1499,
  paid_at timestamptz, expires_at timestamptz
);
grant select on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;
create policy "sub select" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
