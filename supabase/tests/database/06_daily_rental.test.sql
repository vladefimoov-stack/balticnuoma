-- Daily rental of Prius hybrids (migration 11): no hourly rentals, no ride-hailing question,
-- two Prius categories, deposit 200 € and the handover time.
-- Run: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

select is((select array_agg(e.enumlabel::text order by e.enumsortorder) from pg_enum e
           join pg_type t on t.oid = e.enumtypid where t.typname = 'rental_type' and t.typnamespace = 'public'::regnamespace),
  array['daily', 'weekly', 'long_term'], 'rental types: no hourly');
select hasnt_column('public', 'bookings', 'platform_driver', 'bookings have no ride-hailing question');
select is((select array_agg(slug order by sort) from public.categories), array['prius-2-karta', 'prius-3-karta'],
  'two categories: Prius 2nd and 3rd generation');
select is((select value -> 'deposit' from public.settings where key = 'pricing'), '200'::jsonb, 'default deposit is 200 €');
select ok(not (select value ? 'hourly' from public.settings where key = 'pricing'), 'no hourly tariff');
select is((select value ->> 'handover_time' from public.settings where key = 'rental_rules'), '10:00',
  'pickup / return time 10:00');
select ok((select value ? 'office_address' and not value ? 'address' from public.settings where key = 'contacts'),
  'office address lives in contacts.office_address');

select * from finish();
rollback;
