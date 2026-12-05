-- Batarya hesaplayıcı ayarları (birim fiyatlar, katsayılar, reçete kalemleri).
-- Tek satır (id = 'default'); admin sunucu action'ı service role ile okur/yazar.
-- RLS açık ve policy yok: anon/authenticated erişemez.

create table if not exists public.battery_pack_settings (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.battery_pack_settings enable row level security;
