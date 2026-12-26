-- GES proforma: numara sayacı ve ürün fiyat listesi.
-- Admin sunucu tarafı service role ile okur/yazar; RLS açık, policy yok.
-- Depo herkese açık olduğu için fiyat listesi verisi burada tutulmaz, yalnızca veritabanındadır.

create table if not exists public.ges_proforma_counter (
  year integer primary key,
  last_no integer not null check (last_no > 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.ges_price_list (
  id bigint generated always as identity primary key,
  source text not null,
  category text not null default '',
  code text not null default '',
  name text not null,
  unit text not null default 'ad',
  list_price numeric(12, 2) not null,
  -- İskonto uygulanmış, KDV hariç USD birim fiyat
  price numeric(12, 2) not null,
  position integer not null default 0
);

alter table public.ges_proforma_counter enable row level security;
alter table public.ges_price_list enable row level security;

revoke all on public.ges_proforma_counter, public.ges_price_list from anon, authenticated;
grant select, insert, update, delete
  on public.ges_proforma_counter, public.ges_price_list to service_role;

-- Yılın ilk kaydı 1'dir; sonraki her çağrı bir artırır.
create or replace function public.ges_proforma_next_no(p_year integer)
returns integer
language sql
set search_path = ''
as $$
  insert into public.ges_proforma_counter as c (year, last_no)
  values (p_year, 1)
  on conflict (year) do update
    set last_no = c.last_no + 1, updated_at = now()
  returning last_no;
$$;

revoke execute on function public.ges_proforma_next_no(integer) from public, anon, authenticated;
grant execute on function public.ges_proforma_next_no(integer) to service_role;

insert into public.ges_proforma_counter (year, last_no)
values (2026, 3413)
on conflict (year) do nothing;
