-- Alat tambahan room admin. Semua fungsi memeriksa hak admin di server.
create function public.admin_grafik() returns json language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return (select json_agg(json_build_object(
      'hari', d::date,
      'game', (select count(*) from public.games g where (g.created_at at time zone 'Asia/Jakarta')::date = d::date),
      'akun', (select count(*) from auth.users u where (u.created_at at time zone 'Asia/Jakarta')::date = d::date)) order by d)
    from generate_series((now() at time zone 'Asia/Jakarta')::date - 13, (now() at time zone 'Asia/Jakarta')::date, interval '1 day') d);
end $$;

create function public.admin_pemain(urut text, q text default '') returns table (username text, elo int, title text, blocked boolean, tamu boolean, dibuat timestamptz, main bigint, laporan bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return query
  select p.username, p.elo, p.title, p.blocked, coalesce(u.is_anonymous, false), p.created_at,
    (select count(*) from public.games g where g.status = 'finished' and g.ply >= 2 and p.id in (g.white_id, g.black_id)),
    (select count(*) from public.reports r where r.reported_id = p.id)
  from public.profiles p join auth.users u on u.id = p.id
  where coalesce(q, '') = '' or position(lower(q) in lower(p.username)) > 0
  order by case when urut = 'elo' then p.elo end desc nulls last,
    case when urut = 'blokir' then p.blocked end desc nulls last,
    p.created_at desc
  limit 30;
end $$;

create function public.admin_laporan() returns table (id bigint, terlapor text, pelapor text, alasan text, dibuat timestamptz, blocked boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return query
  select r.id, t.username, a.username, r.reason, r.created_at, t.blocked
  from public.reports r
  join public.profiles t on t.id = r.reported_id
  join public.profiles a on a.id = r.reporter_id
  order by r.created_at desc
  limit 50;
end $$;

create function public.admin_laporan_tutup(nomor bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  delete from public.reports where id = nomor;
end $$;

create function public.admin_game_jalan() returns table (id uuid, putih text, hitam text, ply int, pgn text, terakhir timestamptz, turnamen boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return query
  select g.id, w.username, b.username, g.ply, g.pgn, g.last_move_at, g.tournament_id is not null
  from public.games g
  left join public.profiles w on w.id = g.white_id
  left join public.profiles b on b.id = g.black_id
  where g.status = 'playing'
  order by g.last_move_at desc nulls last
  limit 30;
end $$;

-- Game macet dihentikan sebagai remis. Elo tidak berubah.
create function public.admin_game_hentikan(gid uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  update public.games set status = 'finished', result = '1/2-1/2' where id = gid and status = 'playing';
end $$;

-- Ruang yang menunggu lebih dari satu jam tanpa lawan dibuang.
create function public.admin_bersihkan() returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform private.wajib_admin();
  delete from public.games where status = 'waiting' and ply = 0 and coalesce(last_move_at, created_at) < now() - interval '1 hour';
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.admin_grafik(), public.admin_pemain(text, text), public.admin_laporan(), public.admin_laporan_tutup(bigint), public.admin_game_jalan(), public.admin_game_hentikan(uuid), public.admin_bersihkan() from public, anon;
grant execute on function public.admin_grafik(), public.admin_pemain(text, text), public.admin_laporan(), public.admin_laporan_tutup(bigint), public.admin_game_jalan(), public.admin_game_hentikan(uuid), public.admin_bersihkan() to authenticated;
