-- Prinsip: klien hanya boleh membaca. Elo, gelar, dan permainan ditulis server saja.
create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  elo int not null default 800 check (elo between 0 and 4000),
  title text,
  username_changed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index profiles_username_unik on public.profiles (lower(username));

create table public.games (
  id uuid primary key default gen_random_uuid(),
  white_id uuid references public.profiles on delete set null,
  black_id uuid references public.profiles on delete set null,
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  pgn text not null default '',
  ply int not null default 0,
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  result text check (result in ('1-0','0-1','1/2-1/2')),
  white_ms int, black_ms int,
  last_move_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.games (white_id);
create index on public.games (black_id);

create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null default auth.uid() references public.profiles on delete cascade,
  reported_id uuid not null references public.profiles on delete cascade,
  reason text not null check (char_length(reason) between 3 and 300),
  created_at timestamptz not null default now(),
  unique (reporter_id, reported_id),
  check (reporter_id <> reported_id)
);
create index on public.reports (reported_id);

-- Daftar admin di skema private: tidak bisa diakses lewat API sama sekali.
create table private.admins (user_id uuid primary key references auth.users on delete cascade);

alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.reports enable row level security;
alter table private.admins enable row level security;

revoke all on public.profiles, public.games, public.reports from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (username) on public.profiles to authenticated;
grant select on public.games to authenticated;
grant insert (reported_id, reason) on public.reports to authenticated;

create policy "profil bisa dibaca" on public.profiles for select to anon, authenticated using (true);
create policy "ubah nama sendiri" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "pemain baca game sendiri" on public.games for select to authenticated
  using ((select auth.uid()) in (white_id, black_id));
-- Tamu (anonim) tidak boleh melapor, supaya tidak di-spam.
create policy "lapor sebagai diri sendiri" on public.reports for insert to authenticated
  with check ((select auth.uid()) = reporter_id and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');

-- Nama: tidak boleh menyamar, dan hanya bisa diganti sekali sehari.
create function private.jaga_username() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.username is distinct from old.username then
    if lower(new.username) ~ '(admin|axac|axchess|moderator)'
       and not exists (select 1 from private.admins where user_id = new.id) then
      raise exception 'Nama itu tidak boleh dipakai';
    end if;
    if old.username_changed_at > now() - interval '1 day' then
      raise exception 'Nama hanya bisa diganti sekali sehari';
    end if;
    new.username_changed_at := now();
  end if;
  return new;
end $$;
create trigger jaga_username before update on public.profiles for each row execute function private.jaga_username();

create function private.buat_profil() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username) values (new.id, 'tamu_' || substr(replace(new.id::text, '-', ''), 1, 12));
  return new;
end $$;
create trigger buat_profil after insert on auth.users for each row execute function private.buat_profil();
