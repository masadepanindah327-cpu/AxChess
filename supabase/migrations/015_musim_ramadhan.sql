-- Tema Ramadhan bisa dipaksa admin, sama seperti Natal dan Tahun Baru.
alter table public.announcements drop constraint announcements_musim_check;
alter table public.announcements add constraint announcements_musim_check check (musim in ('auto', 'natal', 'baru', 'ramadhan', 'mati'));
