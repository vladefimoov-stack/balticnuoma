-- ─────────────────────────────────────────────────────────────────────────────
-- econuom (MB Baltra) · seed data
-- Idempotent: safe to run more than once (ON CONFLICT DO NOTHING).
-- Local: applied automatically by `supabase db reset`.
-- Production: run once in the Supabase SQL editor, or `supabase db push --include-seed`.
-- Prices and rules below are defaults/placeholders — the owner edits them in /admin.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Settings ────────────────────────────────────────────────────────────────
insert into public.settings (key, value, is_public, description) values
  ('pricing', '{
     "currency": "EUR",
     "daily":     {"enabled": true, "price": 18},
     "weekly":    {"enabled": true, "price": 115},
     "long_term": {"enabled": true, "price_per_week": 105, "min_weeks": 4},
     "deposit": 200
   }', true, 'Bendri tarifai (EUR). Kategorijos ir automobiliai gali juos perrašyti.'),
  ('rental_rules', '{
     "min_age": 21,
     "min_license_years": 2,
     "min_rental_days": null,
     "mileage_limit_km_per_day": null,
     "handover_time": "10:00"
   }', true, 'Bendri reikalavimai vairuotojui ir nuomos sąlygos (perdavimo laikas — Europe/Vilnius).'),
  ('contacts', '{
     "phone": "+370 624 82 315",
     "whatsapp_url": "https://wa.me/37062482315",
     "telegram_username": "",
     "email": "baltra.econuom@gmail.com",
     "office_address": "Birutės g. 14, Klaipėda",
     "office_open": true
   }', true, 'Kontaktai, rodomi svetainėje.'),
  ('opening_hours', '[
     {"days": [1, 2, 3, 4, 5], "opens": "09:00", "closes": "18:00"}
   ]', true, 'Darbo laikas (1 = pirmadienis … 7 = sekmadienis).'),
  ('notifications', '{
     "booking_email": null
   }', false, 'Kur siunčiamos naujų rezervacijų užklausos.'),
  ('company', '{
     "legal_name": "MB Baltra",
     "company_code": "308190608",
     "vat_code": "",
     "registered_address": "",
     "privacy_email": "baltra.econuom@gmail.com"
   }', true, 'Įmonės rekvizitai: poraštė ir teisiniai puslapiai.'),
  ('three_d', '{
     "provider": "meshy",
     "ai_model": "latest",
     "fallback_provider": "tripo",
     "monthly_limit": 20,
     "timeout_minutes": 30,
     "target_triangles": 150000,
     "max_texture_size": 2048
   }', false, '3D generavimo iš nuotraukų nustatymai ir mėnesio limitas.')
on conflict (key) do nothing;

-- ── Categories ──────────────────────────────────────────────────────────────
-- Two Prius generations; both inherit the global tariffs and deposit ({}).
insert into public.categories (slug, name_lt, name_en, description_lt, description_en, icon, default_pricing, default_rental_rules, sort) values
  ('prius-2-karta', 'Prius 2 karta', 'Prius 2nd generation',
   'Antrosios kartos Toyota Prius hibridai: patikimi, taupūs ir paprasti vairuoti.',
   'Second-generation Toyota Prius hybrids: reliable, economical and easy to drive.',
   'leaf', '{}', '{}', 10),
  ('prius-3-karta', 'Prius 3 karta', 'Prius 3rd generation',
   'Trečiosios kartos Toyota Prius hibridai: dar mažesnės sąnaudos ir daugiau komforto.',
   'Third-generation Toyota Prius hybrids: even lower consumption and more comfort.',
   'leaf', '{}', '{}', 20)
on conflict (slug) do nothing;

-- ── Makes ───────────────────────────────────────────────────────────────────
insert into public.makes (name, slug)
select name, private.slugify(name)
from (values
  ('Toyota'), ('Volkswagen'), ('Škoda'), ('BMW'), ('Mercedes-Benz'), ('Audi'), ('Porsche'),
  ('Tesla'), ('Volvo'), ('Lexus'), ('Kia'), ('Hyundai'), ('Ford'), ('Opel'), ('Peugeot'),
  ('Renault'), ('Citroën'), ('Nissan'), ('Honda'), ('Mazda'), ('Subaru'), ('Mitsubishi'),
  ('Fiat'), ('SEAT'), ('Cupra'), ('Dacia'), ('Land Rover'), ('Jaguar'), ('MINI'),
  ('Bentley'), ('Maserati'), ('Rolls-Royce'), ('Genesis'), ('Polestar'), ('BYD')
) as m(name)
on conflict do nothing;

-- ── Popular models ──────────────────────────────────────────────────────────
insert into public.vehicle_models (make_id, name, slug, body_type)
select mk.id, v.model, private.slugify(v.model), v.body::public.body_type
from (values
  ('Toyota', 'Prius', 'hatchback'), ('Toyota', 'Prius Plus', 'minivan'), ('Toyota', 'Corolla', 'sedan'),
  ('Toyota', 'Camry', 'sedan'), ('Toyota', 'C-HR', 'suv'), ('Toyota', 'RAV4', 'suv'),
  ('Toyota', 'Yaris', 'hatchback'), ('Toyota', 'Auris', 'hatchback'), ('Toyota', 'Land Cruiser', 'suv'),
  ('Volkswagen', 'Golf', 'hatchback'), ('Volkswagen', 'Passat', 'wagon'), ('Volkswagen', 'Touran', 'minivan'),
  ('Volkswagen', 'Tiguan', 'suv'), ('Volkswagen', 'Arteon', 'sedan'), ('Volkswagen', 'ID.4', 'suv'),
  ('Volkswagen', 'Transporter', 'van'),
  ('Škoda', 'Octavia', 'wagon'), ('Škoda', 'Superb', 'sedan'), ('Škoda', 'Fabia', 'hatchback'),
  ('Škoda', 'Kodiaq', 'suv'), ('Škoda', 'Enyaq', 'suv'),
  ('BMW', '3 serija', 'sedan'), ('BMW', '5 serija', 'sedan'), ('BMW', '7 serija', 'sedan'),
  ('BMW', 'X5', 'suv'), ('BMW', 'X7', 'suv'), ('BMW', 'i4', 'sedan'), ('BMW', 'i7', 'sedan'),
  ('Mercedes-Benz', 'C klasė', 'sedan'), ('Mercedes-Benz', 'E klasė', 'sedan'), ('Mercedes-Benz', 'S klasė', 'sedan'),
  ('Mercedes-Benz', 'GLE', 'suv'), ('Mercedes-Benz', 'GLS', 'suv'), ('Mercedes-Benz', 'V klasė', 'minivan'),
  ('Mercedes-Benz', 'EQS', 'sedan'),
  ('Audi', 'A4', 'sedan'), ('Audi', 'A6', 'sedan'), ('Audi', 'A8', 'sedan'), ('Audi', 'Q5', 'suv'),
  ('Audi', 'Q7', 'suv'), ('Audi', 'Q8', 'suv'), ('Audi', 'e-tron GT', 'coupe'),
  ('Porsche', 'Panamera', 'sedan'), ('Porsche', 'Cayenne', 'suv'), ('Porsche', 'Macan', 'suv'),
  ('Porsche', 'Taycan', 'sedan'), ('Porsche', '911', 'coupe'),
  ('Tesla', 'Model 3', 'sedan'), ('Tesla', 'Model Y', 'suv'), ('Tesla', 'Model S', 'sedan'), ('Tesla', 'Model X', 'suv'),
  ('Volvo', 'S60', 'sedan'), ('Volvo', 'S90', 'sedan'), ('Volvo', 'V90', 'wagon'), ('Volvo', 'XC60', 'suv'), ('Volvo', 'XC90', 'suv'),
  ('Lexus', 'ES', 'sedan'), ('Lexus', 'LS', 'sedan'), ('Lexus', 'RX', 'suv'), ('Lexus', 'NX', 'suv'),
  ('Kia', 'Niro', 'suv'), ('Kia', 'Ceed', 'hatchback'), ('Kia', 'Sportage', 'suv'), ('Kia', 'EV6', 'suv'),
  ('Hyundai', 'Ioniq', 'hatchback'), ('Hyundai', 'Ioniq 5', 'suv'), ('Hyundai', 'Tucson', 'suv'), ('Hyundai', 'Kona', 'suv'),
  ('Ford', 'Mondeo', 'sedan'), ('Ford', 'Focus', 'hatchback'), ('Ford', 'Galaxy', 'minivan'),
  ('Opel', 'Insignia', 'sedan'), ('Opel', 'Astra', 'hatchback'),
  ('Renault', 'Mégane', 'hatchback'), ('Peugeot', '508', 'sedan'), ('Citroën', 'C5 X', 'sedan'),
  ('Nissan', 'Leaf', 'hatchback'), ('Honda', 'Civic', 'hatchback'), ('Mazda', '6', 'sedan'),
  ('Land Rover', 'Range Rover', 'suv'), ('Land Rover', 'Defender', 'suv'),
  ('Bentley', 'Continental GT', 'coupe'), ('Maserati', 'Ghibli', 'sedan'), ('Rolls-Royce', 'Ghost', 'sedan'),
  ('Genesis', 'G80', 'sedan'), ('Polestar', '2', 'sedan'), ('BYD', 'Seal', 'sedan')
) as v(make, model, body)
join public.makes mk on mk.name = v.make
on conflict do nothing;

-- ── Fleet: 5 × Toyota Prius 2009 (3rd generation) ──────────────────────────────────
-- 3D: model_source = none — the owner generates models from real photos in /admin.
insert into public.cars (
  slug, category_id, make_id, vehicle_model_id, year, body_type,
  title_lt, title_en, description_lt, description_en,
  specs, features, status, sort, model_source
)
select
  'toyota-prius-' || n,
  (select id from public.categories where slug = 'prius-3-karta'),
  mk.id,
  vm.id,
  2009,
  'hatchback',
  'Toyota Prius #' || n,
  'Toyota Prius #' || n,
  '<p>Patikimas ir taupus Toyota Prius hibridas kasdienėms kelionėms mieste ir už jo ribų. Automatinė pavarų dėžė, erdvus salonas ir mažos degalų sąnaudos — patogu ir ekonomiška.</p><p>Privalomasis draudimas ir techninė priežiūra jau įskaičiuoti į kainą, rida neribojama.</p>',
  '<p>A reliable, fuel-efficient Toyota Prius hybrid for everyday trips in and out of town. Automatic gearbox, a roomy cabin and low fuel consumption — comfortable and economical.</p><p>Mandatory insurance and maintenance are included in the price, with unlimited mileage.</p>',
  '{
     "fuel": "hybrid",
     "transmission": "automatic",
     "drive": "fwd",
     "engine_l": 1.5,
     "power_hp": 110,
     "acceleration_0_100_s": 10.9,
     "seats": 5,
     "doors": 5,
     "consumption_l_100km": 4.3,
     "trunk_l": 408
   }'::jsonb,
  '[{"key": "climate_control"}, {"key": "automatic_transmission"}, {"key": "hybrid"}]'::jsonb,
  'published',
  n * 10,
  'none'
from generate_series(1, 5) as n
join public.makes mk on mk.slug = 'toyota'
join public.vehicle_models vm on vm.make_id = mk.id and vm.slug = 'prius'
on conflict (slug) do nothing;

-- ── Summary — shown as the result in the Supabase SQL Editor ───────────────
-- Expected after a fresh install: settings 6, categories 2, makes 35, vehicle_models 87,
-- cars 5, storage_buckets 3, rls_policies 47, storage_policies 4, realtime_tables 2.
select
  case
    when (select count(*) from public.cars) >= 5
     and (select count(*) from public.categories) >= 2
     and (select count(*) from public.settings) >= 6
     and (select count(*) from storage.buckets where id in ('car-images', 'models', 'model-inputs')) = 3
    then 'OK' else 'CHECK'
  end                                                                                     as status,
  (select count(*) from public.settings)                                                  as settings,
  (select count(*) from public.categories)                                                as categories,
  (select count(*) from public.makes)                                                     as makes,
  (select count(*) from public.vehicle_models)                                            as vehicle_models,
  (select count(*) from public.cars)                                                      as cars,
  (select count(*) from storage.buckets where id in ('car-images', 'models', 'model-inputs')) as storage_buckets,
  (select count(*) from pg_policies where schemaname = 'public')                          as rls_policies,
  (select count(*) from pg_policies where schemaname = 'storage' and policyname like 'media:%') as storage_policies,
  (select count(*) from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public') as realtime_tables;
