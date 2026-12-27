-- Turnamen dibuat admin, hadiah ditulis admin. Gratis ikut. Klasemen dihitung dari tabel games.
create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 60),
  prize text not null check (char_length(prize) between 1 and 200),
  minutes int not null check (minutes in (3, 5, 10)),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  created_at timestamptz not null default now()
);
create table public.tournament_players (
  tournament_id uuid not null references public.tournaments on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (tournament_id, user_id)
);
create index on public.tournament_players (user_id);
create table public.announcements (
  id int primary key default 1 check (id = 1),
  message text not null default '' check (char_length(message) <= 300),
  updated_at timestamptz not null default now()
);
insert into public.announcements (id) values (1);

alter table public.games
  add column tournament_id uuid references public.tournaments on delete set null,
  add column white_device text check (char_length(white_device) <= 12),
  add column black_device text check (char_length(black_device) <= 12);
create index on public.games (tournament_id);

alter table public.tournaments enable row level security;
alter table public.tournament_players enable row level security;
alter table public.announcements enable row level security;
revoke all on public.tournaments, public.tournament_players, public.announcements from anon, authenticated;
grant select on public.tournaments, public.announcements to anon, authenticated;
grant select on public.tournament_players to authenticated;
grant select on public.tournaments, public.tournament_players to service_role;
create policy "turnamen bisa dibaca" on public.tournaments for select to anon, authenticated using (true);
create policy "pengumuman bisa dibaca" on public.announcements for select to anon, authenticated using (true);
create policy "lihat keikutsertaan sendiri" on public.tournament_players for select to authenticated using ((select auth.uid()) = user_id);

create function public.turnamen_ikut(tid uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or exists (select 1 from auth.users where id = auth.uid() and is_anonymous) then
    raise exception 'Turnamen hanya untuk akun Google';
  end if;
  if exists (select 1 from public.profiles where id = auth.uid() and blocked) then
    raise exception 'Akun kamu diblokir';
  end if;
  if not exists (select 1 from public.tournaments where id = tid and ends_at > now()) then
    raise exception 'Turnamen sudah selesai';
  end if;
  insert into public.tournament_players (tournament_id, user_id) values (tid, auth.uid()) on conflict do nothing;
end $$;

-- Menang 1, remis 0,5. Hanya game selesai yang kedua pemainnya sempat melangkah.
create function public.turnamen_klasemen(tid uuid) returns table (username text, title text, elo int, poin numeric, menang bigint, main bigint)
language sql stable security definer set search_path = '' as $$
  select p.username, p.title, p.elo,
    coalesce(sum(case when g.result = '1/2-1/2' then 0.5 when (g.result = '1-0') = (g.white_id = p.id) then 1 else 0 end) filter (where g.id is not null), 0),
    count(g.id) filter (where g.result <> '1/2-1/2' and (g.result = '1-0') = (g.white_id = p.id)),
    count(g.id)
  from public.tournament_players t
  join public.profiles p on p.id = t.user_id and not p.blocked
  left join public.games g on g.tournament_id = t.tournament_id and g.status = 'finished' and g.result is not null and g.ply >= 2 and p.id in (g.white_id, g.black_id)
  where t.tournament_id = tid
  group by p.id
  order by 4 desc, 5 desc, 6, min(t.joined_at)
  limit 100
$$;

create function public.admin_turnamen_buat(nama text, hadiah text, menit int, mulai timestamptz, selesai timestamptz) returns uuid
language plpgsql security definer set search_path = '' as $$
declare baru uuid;
begin
  perform private.wajib_admin();
  insert into public.tournaments (name, prize, minutes, starts_at, ends_at) values (nama, hadiah, menit, mulai, selesai) returning id into baru;
  return baru;
end $$;

create function public.admin_turnamen_akhiri(tid uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  update public.tournaments set ends_at = greatest(now(), starts_at + interval '1 second') where id = tid;
end $$;

create function public.admin_turnamen_hapus(tid uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  delete from public.tournaments where id = tid;
end $$;

create function public.admin_umumkan(pesan text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  update public.announcements set message = coalesce(pesan, ''), updated_at = now() where id = 1;
end $$;

revoke execute on function public.turnamen_ikut(uuid), public.turnamen_klasemen(uuid), public.admin_turnamen_buat(text, text, int, timestamptz, timestamptz), public.admin_turnamen_akhiri(uuid), public.admin_turnamen_hapus(uuid), public.admin_umumkan(text) from public, anon;
grant execute on function public.turnamen_ikut(uuid), public.turnamen_klasemen(uuid), public.admin_turnamen_buat(text, text, int, timestamptz, timestamptz), public.admin_turnamen_akhiri(uuid), public.admin_turnamen_hapus(uuid), public.admin_umumkan(text) to authenticated;
grant execute on function public.turnamen_klasemen(uuid) to anon;
