-- Alat admin tambahan: cari pemain, ganti nama, blokir dari mabar, ringkasan.
alter table public.profiles add column blocked boolean not null default false;

create function private.wajib_admin() returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.admins where user_id = auth.uid()) then
    raise exception 'Khusus admin';
  end if;
end $$;

create function public.admin_cari(q text) returns table (username text, elo int, title text, blocked boolean, tamu boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return query select p.username, p.elo, p.title, p.blocked, coalesce(u.is_anonymous, false)
    from public.profiles p join auth.users u on u.id = p.id
    where position(lower(coalesce(q, '')) in lower(p.username)) > 0
    order by p.created_at desc limit 20;
end $$;

create function public.admin_ganti_nama(nama text, baru text) returns void language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  perform private.wajib_admin();
  select id into target from public.profiles where lower(username) = lower(nama);
  if target is null then raise exception 'Pemain tidak ditemukan'; end if;
  update public.profiles set username_changed_at = null where id = target;
  update public.profiles set username = baru where id = target;
end $$;

create function public.admin_blokir(nama text, blokir boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  update public.profiles p set blocked = blokir
    where lower(p.username) = lower(nama) and not exists (select 1 from private.admins a where a.user_id = p.id);
  if not found then raise exception 'Pemain tidak ditemukan atau admin'; end if;
end $$;

create function public.admin_ringkasan() returns json language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.wajib_admin();
  return json_build_object(
    'pemain', (select count(*) from public.profiles),
    'tamu', (select count(*) from auth.users where is_anonymous),
    'diblokir', (select count(*) from public.profiles where blocked),
    'game', (select count(*) from public.games),
    'hari_ini', (select count(*) from public.games where created_at > now() - interval '1 day'),
    'sedang_main', (select count(*) from public.games where status = 'playing'));
end $$;

revoke execute on function public.admin_cari(text), public.admin_ganti_nama(text, text), public.admin_blokir(text, boolean), public.admin_ringkasan() from public, anon;
grant execute on function public.admin_cari(text), public.admin_ganti_nama(text, text), public.admin_blokir(text, boolean), public.admin_ringkasan() to authenticated;
revoke execute on function private.wajib_admin() from public, anon, authenticated;
