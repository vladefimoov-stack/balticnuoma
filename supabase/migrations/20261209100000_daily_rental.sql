-- ─────────────────────────────────────────────────────────────────────────────
-- econuom · 11 · Daily rental of economical Prius hybrids (owner, 2026-12-09)
--
-- The site is no longer for taxi / Bolt drivers: private clients rent a Prius by the day
-- (minimum 1 day, any number of days; weekly and long-term tariffs still apply as
-- discounts). This migration:
--   1. removes hourly rentals (tariff, allowed rental types, enum value `hourly`);
--   2. drops the ride-hailing question (`bookings.platform_driver` + its enum);
--   3. sets the default deposit to 200 € and adds the handover time (10:00);
--   4. keeps only two categories — Prius 2nd / 3rd generation — and moves the cars by year;
--   5. renames contacts.address → contacts.office_address and clears "Birutės g. 21".
-- Prices are NOT changed. Safe to run more than once (owners apply it by hand in the SQL
-- Editor). Deploy the new site code first: it reads both the old and the new data.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. No hourly rentals ────────────────────────────────────────────────────
-- Old hourly bookings stay (period, price, history) and are relabelled as daily.
do $$
begin
  if exists (
    select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
    where t.typnamespace = 'public'::regnamespace and t.typname = 'rental_type' and e.enumlabel = 'hourly'
  ) then
    update public.bookings set rental_type = 'daily' where rental_type = 'hourly';
    alter type public.rental_type rename to rental_type_with_hourly;
    create type public.rental_type as enum ('daily', 'weekly', 'long_term');
    alter table public.bookings
      alter column rental_type type public.rental_type using rental_type::text::public.rental_type;
    drop type public.rental_type_with_hourly;
  end if;
end;
$$;

-- `allowed_rental_types` arrays without "hourly" (an emptied list = no restriction).
create function private.without_hourly(rules jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(rules -> 'allowed_rental_types') is distinct from 'array' then rules
    when (select count(*) from jsonb_array_elements_text(rules -> 'allowed_rental_types') v where v <> 'hourly') = 0
      then rules - 'allowed_rental_types'
    else jsonb_set(rules, '{allowed_rental_types}', (
      select jsonb_agg(v) from jsonb_array_elements_text(rules -> 'allowed_rental_types') v where v <> 'hourly'
    ))
  end
$$;

update public.settings set value = value - 'hourly' where key = 'pricing' and value ? 'hourly';
update public.settings set value = private.without_hourly(value)
where key = 'rental_rules' and value ? 'allowed_rental_types';
update public.categories set default_pricing = default_pricing - 'hourly' where default_pricing ? 'hourly';
update public.categories set default_rental_rules = private.without_hourly(default_rental_rules)
where default_rental_rules ? 'allowed_rental_types';
update public.cars set price_overrides = price_overrides - 'hourly' where price_overrides ? 'hourly';
update public.cars set rental_rules = private.without_hourly(rental_rules)
where rental_rules ? 'allowed_rental_types';

drop function private.without_hourly(jsonb);

-- ── 2. No ride-hailing question ─────────────────────────────────────────────
alter table public.bookings drop column if exists platform_driver;
drop type if exists public.platform_driver;

-- ── 3. Deposit 200 € and the handover time ──────────────────────────────────
update public.settings set value = jsonb_set(value, '{deposit}', '200')
where key = 'pricing' and (value -> 'deposit') is distinct from '200'::jsonb;
-- Per-car deposits equal to the old default (500 €) → inherit the new one.
update public.cars set deposit = null where deposit = 500;

-- Pickup and return time of every rental (Europe/Vilnius), edited in admin → Nustatymai.
update public.settings set value = value || '{"handover_time": "10:00"}'
where key = 'rental_rules' and not value ? 'handover_time';

-- ── 4. Categories: Prius 2nd / 3rd generation only ──────────────────────────
-- The new categories start with the old economy category's terms (without a deposit
-- override, so they inherit 200 €); {} = the global tariffs.
insert into public.categories (slug, name_lt, name_en, description_lt, description_en, icon, default_pricing, default_rental_rules, sort)
select
  v.slug, v.name_lt, v.name_en, v.description_lt, v.description_en, 'leaf',
  coalesce((select c.default_pricing - 'deposit' from public.categories c
            where c.slug in ('ekonomine', 'ekonomine-taksi') order by c.sort limit 1), '{}'::jsonb),
  coalesce((select c.default_rental_rules from public.categories c
            where c.slug in ('ekonomine', 'ekonomine-taksi') order by c.sort limit 1), '{}'::jsonb),
  v.sort
from (values
  ('prius-2-karta', 'Prius 2 karta', 'Prius 2nd generation',
   'Antrosios kartos Toyota Prius hibridai: patikimi, taupūs ir paprasti vairuoti.',
   'Second-generation Toyota Prius hybrids: reliable, economical and easy to drive.', 10),
  ('prius-3-karta', 'Prius 3 karta', 'Prius 3rd generation',
   'Trečiosios kartos Toyota Prius hibridai: dar mažesnės sąnaudos ir daugiau komforto.',
   'Third-generation Toyota Prius hybrids: even lower consumption and more comfort.', 20)
) as v(slug, name_lt, name_en, description_lt, description_en, sort)
on conflict (slug) do nothing;

-- The luxury demo car from the first seed (never a real car).
delete from public.cars c
where c.slug = 'porsche-panamera-demo'
  and not exists (select 1 from public.bookings b where b.car_id = c.id);

-- Cars that the year doesn't place for sure (2009 = both generations, other years / models)
-- are listed in the result below — move them in admin if needed.
drop table if exists pg_temp.econuom_ambiguous_cars;
create temporary table econuom_ambiguous_cars as
select c.slug, c.title_lt, c.year
from public.cars c
join public.categories cat on cat.id = c.category_id
where cat.slug not in ('prius-2-karta', 'prius-3-karta')
  and (c.year is null or c.year not between 2003 and 2015 or c.year = 2009
       or c.title_lt !~* 'prius');

-- 2003–2008 → 2nd generation; 2009 and newer (or no year) → 3rd generation.
update public.cars c
set category_id = (select id from public.categories
                   where slug = case when c.year < 2009 then 'prius-2-karta' else 'prius-3-karta' end)
where c.category_id not in (select id from public.categories where slug in ('prius-2-karta', 'prius-3-karta'));

delete from public.categories c
where c.slug not in ('prius-2-karta', 'prius-3-karta')
  and not exists (select 1 from public.cars x where x.category_id = c.id);

-- ── 5. Office address from the settings ─────────────────────────────────────
update public.settings
set value = (value - 'address') || jsonb_build_object('office_address', coalesce(value ->> 'office_address', value ->> 'address', ''))
where key = 'contacts' and value ? 'address';

update public.settings set value = jsonb_set(value, '{office_address}', '""')
where key = 'contacts' and value ->> 'office_address' ~* 'birut(e|ė)s\s*g\.?\s*21([^0-9]|$)';
update public.settings set value = jsonb_set(value, '{registered_address}', '""')
where key = 'company' and value ->> 'registered_address' ~* 'birut(e|ė)s\s*g\.?\s*21([^0-9]|$)';

-- ── Result shown in the Supabase SQL Editor ─────────────────────────────────
select
  (select string_agg(name_lt || ' (' || (select count(*) from public.cars x where x.category_id = c.id) || ')', ', ' order by sort)
     from public.categories c)                                                          as categories,
  (select coalesce(string_agg(slug || ' · ' || title_lt || ' · ' || coalesce(year::text, '—'), '; '), '—')
     from econuom_ambiguous_cars)                                                       as check_these_cars,
  (select value -> 'deposit' from public.settings where key = 'pricing')               as deposit,
  (select value -> 'handover_time' from public.settings where key = 'rental_rules')    as handover_time,
  (select value -> 'office_address' from public.settings where key = 'contacts')       as office_address;
