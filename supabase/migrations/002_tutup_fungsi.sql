-- Fungsi event trigger bawaan tidak perlu bisa dipanggil lewat API.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
