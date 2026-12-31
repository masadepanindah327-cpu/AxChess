-- Tanggal 1 Ramadhan (bisa digeser admin setelah sidang isbat) dan alat admin tambahan.
alter table public.announcements add column ramadhan date not null default '2027-02-08';

create function public.admin_ramadhan(tgl date) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  if tgl not between date '2027-01-01' and date '2040-12-31' then raise exception 'Tanggal di luar jangkauan'; end if;
  update public.announcements set ramadhan = tgl, updated_at = now() where id = 1;
end $$;

-- Elo kembali ke nilai awal dan gelar dicabut, misalnya setelah ketahuan curang.
create function public.admin_reset_pemain(nama text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  update public.profiles p set elo = default, title = null
    where lower(p.username) = lower(nama) and not exists (select 1 from private.admins a where a.user_id = p.id);
  if not found then raise exception 'Pemain tidak ditemukan atau admin'; end if;
end $$;

create function public.admin_riwayat(nama text) returns table (lawan text, warna text, hasil text, ply int, waktu timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare target uuid;
begin
  perform private.wajib_admin();
  select id into target from public.profiles where lower(username) = lower(nama);
  return query
  select l.username, case when g.white_id = target then 'putih' else 'hitam' end, g.result, g.ply, g.created_at
  from public.games g
  left join public.profiles l on l.id = case when g.white_id = target then g.black_id else g.white_id end
  where target in (g.white_id, g.black_id) and g.status = 'finished' and g.result is not null
  order by g.created_at desc
  limit 20;
end $$;

-- Pasangan yang terlalu sering saling lawan dalam 7 hari: tanda mungkin farming.
create function public.admin_curiga() returns table (a text, b text, game bigint, menang_a bigint, menang_b bigint, rata_ply numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return query
  with g as (
    select least(white_id, black_id) as x, greatest(white_id, black_id) as y, games.ply,
      case result when '1-0' then white_id when '0-1' then black_id end as juara
    from public.games
    where status = 'finished' and result is not null and black_id is not null and created_at > now() - interval '7 days'
  )
  select p.username, q.username, count(*), count(*) filter (where g.juara = g.x), count(*) filter (where g.juara = g.y), round(avg(g.ply), 1)
  from g join public.profiles p on p.id = g.x join public.profiles q on q.id = g.y
  group by g.x, g.y, p.username, q.username
  having count(*) >= 5
  order by count(*) desc
  limit 20;
end $$;

-- Daftar pemain untuk diunduh. Tanpa email atau data login.
create function public.admin_ekspor() returns table (username text, elo int, title text, blocked boolean, dibuat timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return query select p.username, p.elo, p.title, p.blocked, p.created_at from public.profiles p order by p.elo desc, p.created_at limit 5000;
end $$;

-- Semua game yang diam lebih dari satu jam ditutup sebagai remis.
create function public.admin_tutup_macet() returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform private.wajib_admin();
  update public.games set status = 'finished', result = '1/2-1/2'
    where status = 'playing' and coalesce(last_move_at, created_at) < now() - interval '1 hour';
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.admin_ramadhan(date), public.admin_reset_pemain(text), public.admin_riwayat(text), public.admin_curiga(), public.admin_ekspor(), public.admin_tutup_macet() from public, anon;
grant execute on function public.admin_ramadhan(date), public.admin_reset_pemain(text), public.admin_riwayat(text), public.admin_curiga(), public.admin_ekspor(), public.admin_tutup_macet() to authenticated;
