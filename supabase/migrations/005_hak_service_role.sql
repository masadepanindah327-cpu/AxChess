-- Proyek ini tidak memberi hak otomatis ke service_role, jadi Edge Function "game" ditolak (42501).
grant select, insert, update on public.games to service_role;
grant select, update on public.profiles to service_role;
