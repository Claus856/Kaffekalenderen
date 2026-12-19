-- Kaffekalenderen · evalueringer (midtvejs og slut)
--
-- En evaluering er en tekst om gruppens karakterer og kommentarer til og med en bestemt låge. Den indeholder
-- derfor andres karakterer og kommentarer, og følger samme regel som selve karaktererne:
--   man kan først læse den, når man selv har stemt på ALLE låger, den dækker.
--
-- Evalueringer lægges ind udefra med service_role (scripts/publish-report.ts). Ingen kan skrive via API'et,
-- heller ikke admin. Teksten er HTML og vises i appen i en isoleret ramme uden scripts.

create table public.reports (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,40}$'),
  kind text not null check (kind in ('midterm', 'final')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  covers_through_day smallint not null check (covers_through_day between 1 and 25),
  body_html text not null check (char_length(body_html) between 1 and 500000),
  published_at timestamptz not null default now()
);

alter table public.reports enable row level security;

-- Nye tabeller får som standard alle rettigheder for anon/authenticated. Vi fjerner dem og åbner kun for læsning.
revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;

-- Har den indloggede selv givet karakter på ALLE låger fra 1 til og med p_day?
-- security definer, så policyen ikke rekurserer i ratings' egne policies.
create function public.has_rated_through(p_day smallint) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select not exists (
    select 1
    from generate_series(1, p_day::integer) d
    where not exists (
      select 1 from public.ratings r
      where r.user_id = (select auth.uid()) and r.coffee_day = d
    )
  )
$$;

create policy reports_select on public.reports
  for select to authenticated
  using (public.is_member() and public.has_rated_through(covers_through_day));

-- Hvilke evalueringer findes, og hvilke låger mangler JEG at stemme på før jeg må læse dem?
-- Giver aldrig selve teksten, kun titel og mine egne manglende dage, så siden kan forklare hvorfor den er låst.
create function public.reports_overview() returns table (
  slug text,
  kind text,
  title text,
  covers_through_day smallint,
  published_at timestamptz,
  missing_days smallint[]
)
language sql stable security definer
set search_path = ''
as $$
  select
    r.slug, r.kind, r.title, r.covers_through_day, r.published_at,
    array(
      select d::smallint
      from generate_series(1, r.covers_through_day::integer) d
      where not exists (
        select 1 from public.ratings x
        where x.user_id = (select auth.uid()) and x.coffee_day = d
      )
      order by d
    )
  from public.reports r
  where public.is_member()
  order by r.published_at desc
$$;

-- Funktioner er som standard åbne for alle. Her åbnes kun for indloggede og service_role.
revoke all on function public.has_rated_through(smallint) from public, anon;
revoke all on function public.reports_overview() from public, anon;
grant execute on function public.has_rated_through(smallint) to authenticated, service_role;
grant execute on function public.reports_overview() to authenticated, service_role;
