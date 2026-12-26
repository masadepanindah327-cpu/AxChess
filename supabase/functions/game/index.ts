// Satu-satunya jalan menulis tabel games dan elo. Klien hanya boleh membaca.
// verify_jwt dimatikan karena token diperiksa sendiri di bawah (auth.getUser).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { Chess } from 'npm:chess.js@1.4.0';
import { act, createGame, Ditolak, joinGame, eloDelta } from './logic.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const cors = {
  'Access-Control-Allow-Origin': '*', // aman: tidak pakai cookie, identitas dari token
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400', // hemat satu permintaan per langkah
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Metode tidak didukung' }, 405);
  const token = req.headers.get('authorization')?.replace(/^Bearer /i, '') ?? '';
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return reply({ error: 'Belum masuk' }, 401);
  try {
    const input = await req.json().catch(() => ({})), now = new Date();
    const { data: self, error: selfError } = await db.from('profiles').select('blocked').eq('id', user.id).maybeSingle();
    if (selfError) throw selfError;
    if (self?.blocked) throw new Ditolak('Akun kamu diblokir dari mabar');
    if (input.action === 'create') {
      const since = new Date(now.getTime() - 60000).toISOString();
      const { count } = await db.from('games').select('id', { count: 'exact', head: true }).eq('white_id', user.id).gte('created_at', since);
      if ((count ?? 0) >= 5) throw new Ditolak('Terlalu banyak ruang, tunggu sebentar');
      const { data, error } = await db.from('games').insert(createGame(user.id, input)).select().single();
      if (error) throw error;
      return reply({ game: data, now });
    }
    const { data: game, error: findError } = await db.from('games').select('*').eq('id', String(input.id)).maybeSingle();
    // 22P02: id bukan uuid, sama saja dengan ruang tidak ada.
    if (findError && findError.code !== '22P02') throw findError;
    if (!game) throw new Ditolak('Ruang tidak ditemukan');
    const patch = input.action === 'join' ? joinGame(game, user.id, now) : act(Chess, game, user.id, input, now);
    if (!patch) return reply({ game, now });
    // Kunci optimistis: hanya berlaku kalau baris belum diubah permintaan lain.
    const { data, error } = await db.from('games').update(patch).eq('id', game.id).eq('ply', game.ply).eq('status', game.status).select().maybeSingle();
    if (error) throw error;
    if (!data) throw new Ditolak('Posisi sudah berubah, coba lagi');
    // Elo hanya dihitung kalau kedua pemain sempat melangkah dan keduanya akun terdaftar
    // (akun tamu gampang dibuat berkali-kali).
    const registered = async (id: string) => (await db.auth.admin.getUserById(id)).data.user?.is_anonymous === false;
    if (data.status === 'finished' && data.ply >= 2 && await registered(data.white_id) && await registered(data.black_id)) {
      const { data: players } = await db.from('profiles').select('id, elo').in('id', [data.white_id, data.black_id]);
      const elo = (id: string) => players?.find(p => p.id === id)?.elo;
      const w = elo(data.white_id), b = elo(data.black_id);
      if (w != null && b != null) {
        // Ditambahkan di database, supaya dua game yang selesai bersamaan tidak saling menimpa.
        const { error: eloError } = await db.rpc('tambah_elo', { putih: data.white_id, hitam: data.black_id, delta: eloDelta(w, b, data.result) });
        if (eloError) console.error(eloError);
      }
    }
    return reply({ game: data, now });
  } catch (e) {
    if (e instanceof Ditolak) return reply({ error: e.message }, 409);
    console.error(e);
    return reply({ error: 'Server bermasalah' }, 500);
  }
});
