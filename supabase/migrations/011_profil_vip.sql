-- Profil publik, hiasan, dan status VIP.
alter table public.profiles
  add column gaya jsonb not null default '{}'::jsonb,
  add column vip boolean not null default false;

-- Hiasan hanya bisa diubah lewat fungsi ini, supaya isinya pasti dari daftar yang dikenal.
-- Koin disimpan di perangkat, jadi server tidak bisa memeriksa pembelian. Ini hanya hiasan.
create function public.simpan_gaya(data jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare
  ava text := coalesce(data->>'avatar', '');
  bio text := btrim(left(regexp_replace(coalesce(data->>'bio', ''), '[[:cntrl:]]', ' ', 'g'), 80));
  kunci text;
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'Masuk dengan Google dulu';
  end if;
  if exists (select 1 from public.profiles where id = auth.uid() and blocked) then
    raise exception 'Akun diblokir';
  end if;
  if ava !~ '^$|^(topi|natal|pesta|sultan|bunga|bara|karang)-[wb][KQRBNP]$' then
    raise exception 'Avatar tidak dikenal';
  end if;
  foreach kunci in array array['bingkai', 'nama', 'efek'] loop
    if coalesce(data->>kunci, '') not in ('', 'salju', 'pesta', 'galaksi', 'sultan') then
      raise exception 'Hiasan tidak dikenal';
    end if;
  end loop;
  if bio ~* '(https?:|www\.)' then
    raise exception 'Bio tidak boleh berisi tautan';
  end if;
  update public.profiles set gaya = jsonb_build_object('avatar', ava, 'bingkai', coalesce(data->>'bingkai', ''),
    'nama', coalesce(data->>'nama', ''), 'efek', coalesce(data->>'efek', ''), 'bio', bio)
  where id = auth.uid();
end $$;

-- cari = username, atau ID berbentuk AX-123ABC (6 huruf awal dari id akun). Akun tamu tidak muncul.
create function public.profil_publik(cari text) returns table (username text, display_name text, title text, elo int, gaya jsonb, vip boolean, kode text, dibuat timestamptz, main bigint, menang bigint)
language sql stable security definer set search_path = '' as $$
  select p.username, p.display_name, p.title, p.elo, p.gaya, p.vip,
    'AX-' || upper(left(replace(p.id::text, '-', ''), 6)), p.created_at,
    (select count(*) from public.games g where g.status = 'finished' and g.result is not null and g.ply >= 2 and p.id in (g.white_id, g.black_id)),
    (select count(*) from public.games g where g.status = 'finished' and g.ply >= 2 and p.id in (g.white_id, g.black_id) and g.result <> '1/2-1/2' and (g.result = '1-0') = (g.white_id = p.id))
  from public.profiles p
  join auth.users u on u.id = p.id and not coalesce(u.is_anonymous, false)
  where case when upper(cari) like 'AX-%' then upper(left(replace(p.id::text, '-', ''), 6)) = upper(substr(cari, 4))
    else lower(p.username) = lower(cari) end
  order by p.created_at
  limit 1
$$;

create function public.admin_vip(nama text, aktif boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  update public.profiles set vip = aktif where lower(username) = lower(nama);
  if not found then raise exception 'Pemain tidak ditemukan'; end if;
end $$;

create function public.admin_hapus_gaya(nama text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  update public.profiles set gaya = '{}'::jsonb where lower(username) = lower(nama);
  if not found then raise exception 'Pemain tidak ditemukan'; end if;
end $$;

-- Daftar pemain admin sekarang juga bisa dicari lewat ID.
create or replace function public.admin_pemain(urut text, q text default '') returns table (username text, elo int, title text, blocked boolean, tamu boolean, dibuat timestamptz, main bigint, laporan bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return query
  select p.username, p.elo, p.title, p.blocked, coalesce(u.is_anonymous, false), p.created_at,
    (select count(*) from public.games g where g.status = 'finished' and g.ply >= 2 and p.id in (g.white_id, g.black_id)),
    (select count(*) from public.reports r where r.reported_id = p.id)
  from public.profiles p join auth.users u on u.id = p.id
  where coalesce(q, '') = '' or position(lower(q) in lower(p.username)) > 0
    or upper(q) = 'AX-' || upper(left(replace(p.id::text, '-', ''), 6))
  order by case when urut = 'elo' then p.elo end desc nulls last,
    case when urut = 'blokir' then p.blocked end desc nulls last,
    p.created_at desc
  limit 30;
end $$;

revoke execute on function public.simpan_gaya(jsonb), public.admin_vip(text, boolean), public.admin_hapus_gaya(text) from public, anon;
grant execute on function public.simpan_gaya(jsonb), public.admin_vip(text, boolean), public.admin_hapus_gaya(text) to authenticated;
revoke execute on function public.profil_publik(text) from public;
grant execute on function public.profil_publik(text) to anon, authenticated;
