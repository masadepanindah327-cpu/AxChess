-- Bendera negara di profil (kode dua huruf).
create or replace function public.simpan_gaya(data jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare
  ava text := coalesce(data->>'avatar', '');
  bio text := btrim(left(regexp_replace(coalesce(data->>'bio', ''), '[[:cntrl:]]', ' ', 'g'), 80));
  kunci text;
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'Masuk dengan Google dulu';
  end if;
  if exists (select 1 from public.profiles where id = auth.uid() and blocked) then
    raise exception 'Akun diblokir';
  end if;
  if ava !~ '^$|^(topi|natal|pesta|sultan|bunga|bara|karang|berlian|drip)-[wb][KQRBNP]$' then
    raise exception 'Avatar tidak dikenal';
  end if;
  foreach kunci in array array['bingkai', 'nama', 'efek'] loop
    if coalesce(data->>kunci, '') not in ('', 'salju', 'pesta', 'galaksi', 'sultan', 'berlian', 'drip') then
      raise exception 'Hiasan tidak dikenal';
    end if;
  end loop;
  if coalesce(data->>'bendera', '') !~ '^([a-z]{2})?$' then
    raise exception 'Bendera tidak dikenal';
  end if;
  if bio ~* '(https?:|www\.)' then
    raise exception 'Bio tidak boleh berisi tautan';
  end if;
  update public.profiles set gaya = jsonb_build_object('avatar', ava, 'bingkai', coalesce(data->>'bingkai', ''),
    'nama', coalesce(data->>'nama', ''), 'efek', coalesce(data->>'efek', ''), 'bio', bio,
    'bendera', coalesce(data->>'bendera', ''))
  where id = auth.uid();
end $$;
