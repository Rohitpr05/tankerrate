-- Localities the app offers. Names and coordinates live in src/lib/localities.ts;
-- this table only stops entries for places that do not exist.
create table public.localities (
  id text primary key
);
alter table public.localities enable row level security;
-- No grants: the Data API does not serve this table.

insert into public.localities (id) values
  ('banashankari'),
  ('bannerghatta-road'),
  ('basavanagudi'),
  ('begur'),
  ('bellandur'),
  ('btm-layout'),
  ('cv-raman-nagar'),
  ('dasarahalli'),
  ('electronic-city'),
  ('hebbal'),
  ('hennur'),
  ('horamavu'),
  ('hoskote'),
  ('hsr-layout'),
  ('indiranagar'),
  ('jp-nagar'),
  ('jayanagar'),
  ('kr-puram'),
  ('kadugodi'),
  ('kengeri'),
  ('koramangala'),
  ('mahadevapura'),
  ('malleshwaram'),
  ('marathahalli'),
  ('nagarbhavi'),
  ('peenya'),
  ('rr-nagar'),
  ('rajajinagar'),
  ('ramamurthy-nagar'),
  ('rt-nagar'),
  ('sarjapur-road'),
  ('thanisandra'),
  ('ulsoor'),
  ('uttarahalli'),
  ('varthur'),
  ('vidyaranyapura'),
  ('vijayanagar'),
  ('whitefield'),
  ('yelahanka'),
  ('yeshwanthpur');

create table public.deliveries (
  id            bigint generated always as identity primary key,
  owner_id      text default auth.uid() references auth."user"(id) on delete cascade,
  locality_id   text not null references public.localities (id),
  tanker_litres integer not null check (tanker_litres in (4000, 6000, 8000, 12000)),
  price_inr     integer not null check (price_inr between 100 and 50000),
  delivered_on  date not null default (now() at time zone 'Asia/Kolkata')::date,
  supplier_name text check (supplier_name = btrim(supplier_name) and char_length(supplier_name) between 1 and 80),
  is_sample     boolean not null default false,
  created_at    timestamptz not null default now(),
  -- The comparable number: rupees per 1,000 litres.
  price_per_kl  numeric(10, 2) not null generated always as (price_inr * 1000.0 / tanker_litres) stored,
  -- A real entry always has an owner; sample rows never do.
  constraint deliveries_owner_or_sample check (is_sample = (owner_id is null)),
  -- Catches typos such as a missing zero, which would distort an area's min and max.
  constraint deliveries_plausible_rate check (price_inr * 1000.0 / tanker_litres between 20 and 2000)
);
create index deliveries_owner_created_idx on public.deliveries (owner_id, created_at);
create index deliveries_locality_date_idx on public.deliveries (locality_id, delivered_on);

alter table public.deliveries enable row level security;

-- Prices are public by design. Who submitted them is not: owner_id is left out of the select grant.
create policy "deliveries_public_read" on public.deliveries for select
  to anon, authenticated using (true);
create policy "deliveries_insert_own" on public.deliveries for insert
  to authenticated with check ((select auth.uid()) = owner_id and not is_sample);
create policy "deliveries_update_own" on public.deliveries for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id and not is_sample);
create policy "deliveries_delete_own" on public.deliveries for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- Column grants: clients can never set owner_id, is_sample or created_at.
grant select (id, locality_id, tanker_litres, price_inr, delivered_on, supplier_name, is_sample, created_at, price_per_kl)
  on public.deliveries to anon, authenticated;
grant insert (locality_id, tanker_litres, price_inr, delivered_on, supplier_name) on public.deliveries to authenticated;
grant update (locality_id, tanker_litres, price_inr, delivered_on, supplier_name) on public.deliveries to authenticated;
grant delete on public.deliveries to authenticated;

-- Rules a policy cannot express: the daily limit and the date range.
create schema private;
create function private.check_delivery() returns trigger
  language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if new.delivered_on > today or new.delivered_on < today - 365 then
    raise exception 'DATE_OUT_OF_RANGE' using errcode = 'P0001';
  end if;

  if tg_op = 'INSERT' and new.owner_id is not null then
    -- One insert at a time per user, so parallel requests cannot slip past the count.
    perform pg_advisory_xact_lock(hashtextextended(new.owner_id, 0));
    if (select count(*) from public.deliveries d
        where d.owner_id = new.owner_id
          and d.created_at >= (today::timestamp at time zone 'Asia/Kolkata')) >= 5 then
      raise exception 'DAILY_LIMIT_REACHED' using errcode = 'P0001';
    end if;
  end if;
  return new;
end
$$;
revoke execute on function private.check_delivery() from public;

create trigger deliveries_check before insert or update on public.deliveries
  for each row execute function private.check_delivery();

-- Per-locality figures for the last 30 days (today included), India time.
create function public.locality_stats(include_samples boolean default true)
  returns table (locality_id text, median_per_kl numeric, min_per_kl numeric, max_per_kl numeric,
                 entry_count bigint, sample_count bigint)
  language sql stable security invoker set search_path = ''
as $$
  select d.locality_id,
         round((percentile_cont(0.5) within group (order by d.price_per_kl))::numeric, 2),
         min(d.price_per_kl), max(d.price_per_kl),
         count(*), count(*) filter (where d.is_sample)
  from public.deliveries d
  where d.delivered_on > (now() at time zone 'Asia/Kolkata')::date - 30
    and (include_samples or not d.is_sample)
  group by d.locality_id
$$;
revoke execute on function public.locality_stats(boolean) from public;
grant execute on function public.locality_stats(boolean) to anon, authenticated;

-- The caller's own entries. Definer, because owner_id is not readable by clients;
-- it only ever returns rows belonging to auth.uid().
create function public.my_deliveries()
  returns table (id bigint, locality_id text, tanker_litres integer, price_inr integer, delivered_on date,
                 supplier_name text, price_per_kl numeric, created_at timestamptz)
  language sql stable security definer set search_path = ''
as $$
  select d.id, d.locality_id, d.tanker_litres, d.price_inr, d.delivered_on, d.supplier_name, d.price_per_kl, d.created_at
  from public.deliveries d
  where d.owner_id = (select auth.uid())
  order by d.created_at desc
  limit 200
$$;
revoke execute on function public.my_deliveries() from public, anon;
grant execute on function public.my_deliveries() to authenticated;
