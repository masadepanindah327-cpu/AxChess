-- Fungsi admin. Hak admin selalu diperiksa di server dari id akun di private.admins.
create function public.saya_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = auth.uid())
$$;

create function public.admin_atur(nama text, elo_baru int, gelar text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.admins where user_id = auth.uid()) then
    raise exception 'Khusus admin';
  end if;
  if coalesce(gelar, '') not in ('', 'AxFM', 'AxIM', 'AxGM', 'FM', 'IM', 'GM') then
    raise exception 'Gelar tidak dikenal';
  end if;
  update public.profiles set elo = coalesce(elo_baru, elo), title = nullif(gelar, '') where lower(username) = lower(nama);
  if not found then
    raise exception 'Pemain tidak ditemukan';
  end if;
end $$;

revoke execute on function public.saya_admin(), public.admin_atur(text, int, text) from public, anon;
grant execute on function public.saya_admin(), public.admin_atur(text, int, text) to authenticated;
