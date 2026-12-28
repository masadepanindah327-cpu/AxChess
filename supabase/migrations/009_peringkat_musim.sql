-- Riwayat Elo untuk grafik. Diisi trigger, klien hanya membaca punyanya sendiri.
create table public.elo_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  elo int not null,
  at timestamptz not null default now()
);
create index on public.elo_history (user_id, id);
alter table public.elo_history enable row level security;
revoke all on public.elo_history from anon, authenticated;
grant select on public.elo_history to authenticated;
create policy "lihat riwayat elo sendiri" on public.elo_history for select to authenticated using ((select auth.uid()) = user_id);

create function private.catat_elo() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.elo is distinct from old.elo then
    insert into public.elo_history (user_id, elo) values (new.id, new.elo);
  end if;
  return new;
end $$;
create trigger catat_elo after update on public.profiles for each row execute function private.catat_elo();
insert into public.elo_history (user_id, elo) select id, elo from public.profiles;

-- Jam awal disimpan supaya tanding ulang memakai jam yang sama.
alter table public.games add column minutes int;
create function private.catat_menit() returns trigger language plpgsql set search_path = '' as $$
begin
  new.minutes := new.white_ms / 60000;
  return new;
end $$;
create trigger catat_menit before insert on public.games for each row execute function private.catat_menit();

-- Papan peringkat: hanya akun Google yang sudah pernah menyelesaikan game.
create function public.peringkat() returns table (username text, display_name text, title text, elo int, main bigint)
language sql stable security definer set search_path = '' as $$
  select p.username, p.display_name, p.title, p.elo, count(g.id)
  from public.profiles p
  join auth.users u on u.id = p.id and not coalesce(u.is_anonymous, false)
  join public.games g on g.status = 'finished' and g.result is not null and g.ply >= 2 and p.id in (g.white_id, g.black_id)
  where not p.blocked
  group by p.id
  order by p.elo desc, count(g.id) desc, p.username
  limit 50
$$;

-- Menonton hanya game turnamen. Game biasa tetap tertutup.
create function public.turnamen_tonton(tid uuid) returns table (id uuid, putih text, hitam text, pgn text, status text, result text)
language sql stable security definer set search_path = '' as $$
  select g.id, w.username, b.username, g.pgn, g.status, g.result
  from public.games g
  join public.profiles w on w.id = g.white_id
  join public.profiles b on b.id = g.black_id
  where g.tournament_id = tid and g.status in ('playing', 'finished') and g.ply > 0
  order by g.status = 'playing' desc, g.last_move_at desc
  limit 12
$$;

-- Admin bisa memaksa tema musiman untuk semua orang.
alter table public.announcements add column musim text not null default 'auto' check (musim in ('auto', 'natal', 'baru', 'mati'));
create function public.admin_musim(nama text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  update public.announcements set musim = nama, updated_at = now() where id = 1;
end $$;

create function public.admin_statistik() returns json language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return json_build_object(
    'akun_google', (select count(*) from auth.users where not coalesce(is_anonymous, false)),
    'akun_tamu', (select count(*) from auth.users where is_anonymous),
    'game_total', (select count(*) from public.games),
    'game_24jam', (select count(*) from public.games where created_at > now() - interval '24 hours'),
    'sedang_main', (select count(*) from public.games where status = 'playing' and last_move_at > now() - interval '15 minutes'),
    'ruang_tunggu', (select count(*) from public.games where status = 'waiting' and created_at > now() - interval '1 hour'),
    'diblokir', (select count(*) from public.profiles where blocked),
    'laporan', (select count(*) from public.reports));
end $$;

revoke execute on function public.peringkat(), public.turnamen_tonton(uuid), public.admin_musim(text), public.admin_statistik() from public, anon;
grant execute on function public.peringkat(), public.turnamen_tonton(uuid) to anon, authenticated;
grant execute on function public.admin_musim(text), public.admin_statistik() to authenticated;
