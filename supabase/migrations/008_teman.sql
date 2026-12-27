-- Pertemanan. Semua baca dan tulis lewat fungsi di bawah; tabelnya tidak dibuka ke API.
alter table public.profiles add column display_name text
  check (display_name is null or (char_length(display_name) between 1 and 30 and display_name = btrim(display_name) and display_name !~ '[[:cntrl:]]'));
grant update (display_name) on public.profiles to authenticated;

-- Nama tampilan tidak boleh menyamar jadi admin atau memakai gelar.
create function private.jaga_nama_tampilan() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.display_name is distinct from old.display_name and new.display_name is not null
     and (lower(new.display_name) ~ '(admin|axac|axchess|moderator)' or lower(new.display_name) ~ '\m(gm|im|fm|axgm|axim|axfm)\M')
     and not exists (select 1 from private.admins where user_id = new.id) then
    raise exception 'Nama itu tidak boleh dipakai';
  end if;
  return new;
end $$;
create trigger jaga_nama_tampilan before update on public.profiles for each row execute function private.jaga_nama_tampilan();

create table public.friends (
  a uuid not null references public.profiles on delete cascade, -- peminta
  b uuid not null references public.profiles on delete cascade,
  accepted boolean not null default false,
  game_id uuid references public.games on delete set null, -- tantangan terakhir
  game_from uuid,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a <> b)
);
create unique index friends_pasangan on public.friends (least(a, b), greatest(a, b));
create index on public.friends (b);
alter table public.friends enable row level security;
revoke all on public.friends from anon, authenticated;

create table private.hadir (user_id uuid primary key references auth.users on delete cascade, seen_at timestamptz not null);
alter table private.hadir enable row level security;

-- Hanya akun Google yang tidak diblokir.
create function private.akun() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or exists (select 1 from auth.users where id = auth.uid() and is_anonymous) then
    raise exception 'Fitur teman hanya untuk akun Google';
  end if;
  if exists (select 1 from public.profiles where id = auth.uid() and blocked) then raise exception 'Akun kamu diblokir'; end if;
  return auth.uid();
end $$;

create function private.cari_id(nama text) returns uuid language plpgsql stable security definer set search_path = '' as $$
declare hasil uuid;
begin
  select p.id into hasil from public.profiles p join auth.users u on u.id = p.id
    where lower(p.username) = lower(nama) and not p.blocked and not coalesce(u.is_anonymous, false);
  if hasil is null then raise exception 'Pemain tidak ditemukan'; end if;
  return hasil;
end $$;

create function public.cari_pemain(q text) returns table (username text, display_name text, title text, elo int, hubungan text)
language plpgsql stable security definer set search_path = '' as $$
declare saya uuid := private.akun(); kata text := lower(btrim(coalesce(q, '')));
begin
  if char_length(kata) < 2 then return; end if;
  return query
    select p.username, p.display_name, p.title, p.elo,
      case when f.a is null then '' when f.accepted then 'teman' when f.a = saya then 'keluar' else 'masuk' end
    from public.profiles p
    join auth.users u on u.id = p.id and not coalesce(u.is_anonymous, false)
    left join public.friends f on (f.a = saya and f.b = p.id) or (f.b = saya and f.a = p.id)
    where p.id <> saya and not p.blocked
      and (position(kata in lower(p.username)) > 0 or position(kata in lower(coalesce(p.display_name, ''))) > 0)
    order by (lower(p.username) = kata or lower(p.display_name) = kata) desc nulls last, p.username
    limit 20;
end $$;

create function public.teman_minta(nama text) returns text language plpgsql security definer set search_path = '' as $$
declare saya uuid := private.akun(); dia uuid := private.cari_id(nama);
begin
  if saya = dia then raise exception 'Itu akun kamu sendiri'; end if;
  -- Dia sudah lebih dulu minta: langsung berteman.
  update public.friends set accepted = true where a = dia and b = saya;
  if found then return 'teman'; end if;
  if (select count(*) from public.friends where a = saya and not accepted) >= 30 then
    raise exception 'Terlalu banyak permintaan yang belum dijawab';
  end if;
  insert into public.friends (a, b) values (saya, dia) on conflict do nothing;
  return 'keluar';
end $$;

create function public.teman_terima(nama text) returns void language plpgsql security definer set search_path = '' as $$
declare saya uuid := private.akun(); dia uuid := private.cari_id(nama);
begin
  update public.friends set accepted = true where a = dia and b = saya;
  if not found then raise exception 'Permintaannya sudah tidak ada'; end if;
end $$;

-- Dipakai untuk menolak, membatalkan permintaan, dan menghapus teman.
create function public.teman_hapus(nama text) returns void language plpgsql security definer set search_path = '' as $$
declare saya uuid := private.akun(); dia uuid;
begin
  select id into dia from public.profiles where lower(username) = lower(nama);
  delete from public.friends where (a = saya and b = dia) or (a = dia and b = saya);
end $$;

create function public.teman_tantang(nama text, game uuid) returns void language plpgsql security definer set search_path = '' as $$
declare saya uuid := private.akun(); dia uuid := private.cari_id(nama);
begin
  if not exists (select 1 from public.games where id = game and white_id = saya and status = 'waiting') then
    raise exception 'Ruang tidak sah';
  end if;
  update public.friends set game_id = game, game_from = saya where accepted and ((a = saya and b = dia) or (a = dia and b = saya));
  if not found then raise exception 'Kalian belum berteman'; end if;
end $$;

create function public.teman_daftar() returns table (username text, display_name text, title text, elo int, hubungan text, aktif boolean, tantangan uuid)
language plpgsql security definer set search_path = '' as $$
declare saya uuid := private.akun();
begin
  insert into private.hadir (user_id, seen_at) values (saya, now()) on conflict (user_id) do update set seen_at = now();
  return query
    select p.username, p.display_name, p.title, p.elo,
      case when f.accepted then 'teman' when f.a = saya then 'keluar' else 'masuk' end,
      f.accepted and coalesce(h.seen_at > now() - interval '2 minutes', false),
      g.id
    from public.friends f
    join public.profiles p on p.id = case when f.a = saya then f.b else f.a end and not p.blocked
    left join private.hadir h on h.user_id = p.id
    left join public.games g on g.id = f.game_id and f.game_from = p.id and g.status = 'waiting' and g.created_at > now() - interval '1 hour'
    where f.a = saya or f.b = saya
    order by 7 nulls last, 6 desc, p.username
    limit 200;
end $$;

-- Admin mengganti nama sekaligus menghapus nama tampilan yang bermasalah.
create or replace function public.admin_ganti_nama(nama text, baru text) returns void language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  perform private.wajib_admin();
  select id into target from public.profiles where lower(username) = lower(nama);
  if target is null then raise exception 'Pemain tidak ditemukan'; end if;
  update public.profiles set username_changed_at = null where id = target;
  update public.profiles set username = baru, display_name = null where id = target;
end $$;

revoke execute on function private.akun(), private.cari_id(text), private.jaga_nama_tampilan() from public, anon, authenticated;
revoke execute on function public.cari_pemain(text), public.teman_minta(text), public.teman_terima(text), public.teman_hapus(text), public.teman_tantang(text, uuid), public.teman_daftar() from public, anon;
grant execute on function public.cari_pemain(text), public.teman_minta(text), public.teman_terima(text), public.teman_hapus(text), public.teman_tantang(text, uuid), public.teman_daftar() to authenticated;
