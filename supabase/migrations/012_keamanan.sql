-- Pengerasan: kolom profil, nama samaran, batas laporan dan tebak kode, catatan aksi admin.

-- Kolom seperti blocked, vip, dan waktu daftar tidak perlu bisa dibaca massal lewat API.
revoke select on public.profiles from anon, authenticated;
grant select (id, username, elo, title, display_name, gaya) on public.profiles to anon, authenticated;

-- "Adm1n", "A_x_a_c" disamakan dengan bentuk biasanya sebelum dicek.
create function private.ratakan(t text) returns text language sql immutable set search_path = '' as $$
  select translate(lower(t), '0134578@_ .-', 'oieastba')
$$;

create or replace function private.jaga_username() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.username is distinct from old.username then
    if private.ratakan(new.username) ~ '(admin|axac|axchess|moderator)'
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

create or replace function private.jaga_nama_tampilan() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  tersembunyi constant text := '[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]';
begin
  -- Huruf tak terlihat dan pembalik arah teks dibuang dari bio.
  if new.gaya is distinct from old.gaya and new.gaya ? 'bio' then
    new.gaya := jsonb_set(new.gaya, '{bio}', to_jsonb(regexp_replace(new.gaya->>'bio', tersembunyi, '', 'g')));
  end if;
  if new.display_name is distinct from old.display_name and new.display_name is not null
     and not exists (select 1 from private.admins where user_id = new.id)
     and (new.display_name ~ tersembunyi
       or (new.display_name ~ '[A-Za-z]' and new.display_name ~ '[\u0370-\u04FF]') -- huruf Yunani/Kiril menyamar jadi Latin
       or private.ratakan(new.display_name) ~ '(admin|axac|axchess|moderator)'
       or lower(new.display_name) ~ '\m(gm|im|fm|axgm|axim|axfm)\M') then
    raise exception 'Nama itu tidak boleh dipakai';
  end if;
  return new;
end $$;

create function private.batasi_laporan() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reports where reporter_id = new.reporter_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Batas laporan hari ini sudah habis';
  end if;
  return new;
end $$;
create trigger batasi_laporan before insert on public.reports for each row execute function private.batasi_laporan();

-- Pembatas laju untuk Edge Function.
create table private.laju (user_id uuid not null, jenis text not null, waktu timestamptz not null default now());
create index on private.laju (user_id, jenis, waktu);
alter table private.laju enable row level security;
create function public.boleh(uid uuid, apa text, maks int, detik int) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from private.laju where waktu < now() - interval '1 day';
  if (select count(*) from private.laju where user_id = uid and jenis = apa and waktu > now() - make_interval(secs => detik)) >= maks then
    return false;
  end if;
  insert into private.laju (user_id, jenis) values (uid, apa);
  return true;
end $$;
revoke execute on function public.boleh(uuid, text, int, int) from public, anon, authenticated;
grant execute on function public.boleh(uuid, text, int, int) to service_role;

-- Semua perubahan oleh admin tercatat, supaya ketahuan kalau akun admin dipakai orang lain.
create table private.catatan_admin (id bigint generated always as identity primary key, waktu timestamptz not null default now(), admin_id uuid not null, apa text not null);
alter table private.catatan_admin enable row level security;

create function private.catat_admin() returns trigger language plpgsql security definer set search_path = '' as $$
declare lama jsonb := to_jsonb(old); baru jsonb := to_jsonb(new); isi text;
begin
  if not exists (select 1 from private.admins where user_id = auth.uid()) then return coalesce(new, old); end if;
  if tg_table_name = 'profiles' then
    select string_agg(k || ': ' || coalesce(lama->>k, '-') || ' jadi ' || coalesce(baru->>k, '-'), ', ') into isi
      from unnest(array['username', 'elo', 'title', 'blocked', 'vip', 'gaya']) k where lama->k is distinct from baru->k;
    if isi is not null then isi := 'Pemain ' || (lama->>'username') || '. ' || isi; end if;
  elsif tg_table_name = 'games' then
    if lama->>'status' is distinct from baru->>'status' and lama->>'status' = 'playing' then isi := 'Game dihentikan ' || (lama->>'id'); end if;
  elsif tg_table_name = 'tournaments' then
    isi := 'Turnamen ' || case tg_op when 'INSERT' then 'dibuat ' when 'DELETE' then 'dihapus ' else 'diubah ' end || coalesce(baru->>'name', lama->>'name');
  else
    isi := 'Pengumuman atau tema musim diubah';
  end if;
  if isi is not null then insert into private.catatan_admin (admin_id, apa) values (auth.uid(), left(isi, 300)); end if;
  return coalesce(new, old);
end $$;
create trigger catat_admin after update on public.profiles for each row execute function private.catat_admin();
create trigger catat_admin after update on public.games for each row execute function private.catat_admin();
create trigger catat_admin after insert or update or delete on public.tournaments for each row execute function private.catat_admin();
create trigger catat_admin after update on public.announcements for each row execute function private.catat_admin();

create function public.admin_catatan() returns table (waktu timestamptz, apa text) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return query select c.waktu, c.apa from private.catatan_admin c order by c.id desc limit 50;
end $$;
revoke execute on function public.admin_catatan() from public, anon;
grant execute on function public.admin_catatan() to authenticated;
revoke execute on function private.ratakan(text), private.batasi_laporan(), private.catat_admin() from public, anon, authenticated;
