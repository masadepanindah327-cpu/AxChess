-- Elo ditambah dalam satu perintah supaya tidak hilang saat dua game selesai bersamaan.
create function public.tambah_elo(putih uuid, hitam uuid, delta int) returns void language sql security definer set search_path = '' as $$
  update public.profiles set elo = least(4000, greatest(100, elo + case when id = putih then delta else -delta end))
  where id in (putih, hitam)
$$;
revoke execute on function public.tambah_elo(uuid, uuid, int) from public, anon, authenticated;
grant execute on function public.tambah_elo(uuid, uuid, int) to service_role;
