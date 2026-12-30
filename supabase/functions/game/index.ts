// Satu-satunya jalan menulis tabel games dan elo. Klien hanya boleh membaca.
// verify_jwt dimatikan karena token diperiksa sendiri di bawah (auth.getUser).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { Chess } from 'npm:chess.js@1.4.0';
import { act, createGame, Ditolak, joinGame, eloDelta, cleanDevice, pickRoom, codeRange } from './logic.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const cors = {
  'Access-Control-Allow-Origin': '*', // aman: tidak pakai cookie, identitas dari token
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400', // hemat satu permintaan per langkah
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

// Elo hanya dihitung kalau kedua pemain sempat melangkah dan keduanya akun terdaftar
// (akun tamu gampang dibuat berkali-kali).
async function rate(data: any) {
  if (data.status !== 'finished' || data.ply < 2) return;
  // Hanya akun Google: pendaftaran lewat cara lain gampang dibuat massal.
  const registered = async (id: string) => {
    const u = (await db.auth.admin.getUserById(id)).data.user;
    return u?.is_anonymous === false && !!u.app_metadata?.providers?.includes('google');
  };
  if (!await registered(data.white_id) || !await registered(data.black_id)) return;
  // Anti farming: dua akun yang sama hanya dihitung Elo 5 game per 24 jam.
  const pasangan = `and(white_id.eq.${data.white_id},black_id.eq.${data.black_id}),and(white_id.eq.${data.black_id},black_id.eq.${data.white_id})`;
  const { count, error: hitungError } = await db.from('games').select('id', { count: 'exact', head: true })
    .or(pasangan).eq('status', 'finished').gte('ply', 2).gte('created_at', new Date(Date.now() - 86400000).toISOString());
  if (hitungError) return console.error(hitungError);
  if ((count ?? 0) > 5) return;
  const { data: players } = await db.from('profiles').select('id, elo').in('id', [data.white_id, data.black_id]);
  const elo = (id: string) => players?.find(p => p.id === id)?.elo;
  const w = elo(data.white_id), b = elo(data.black_id);
  if (w == null || b == null) return;
  // Ditambahkan di database, supaya dua game yang selesai bersamaan tidak saling menimpa.
  const { error } = await db.rpc('tambah_elo', { putih: data.white_id, hitam: data.black_id, delta: eloDelta(w, b, data.result) });
  if (error) console.error(error);
}

// Cari lawan turnamen. Dipanggil ulang tiap beberapa detik selama menunggu.
async function pair(uid: string, input: any, now: Date) {
  const tid = String(input.id);
  const { data: t } = await db.from('tournaments').select('*').eq('id', tid).maybeSingle();
  if (!t || now < new Date(t.starts_at) || now >= new Date(t.ends_at)) throw new Ditolak('Turnamen tidak sedang berjalan');
  const { data: member } = await db.from('tournament_players').select('user_id').eq('tournament_id', tid).eq('user_id', uid).maybeSingle();
  if (!member) throw new Ditolak('Ikut turnamennya dulu');
  const { data: games, error } = await db.from('games').select('*').eq('tournament_id', tid).or(`white_id.eq.${uid},black_id.eq.${uid}`);
  if (error) throw error;
  const playing = games!.find(g => g.status === 'playing');
  if (playing) {
    // Game yang ditinggal sampai waktunya habis diselesaikan di sini, supaya pemain tidak tersangkut.
    let patch: any = null;
    try { patch = act(Chess, playing, uid, { action: 'claim' }, now); } catch { /* waktu belum habis */ }
    if (!patch) return playing;
    const { data } = await db.from('games').update(patch).eq('id', playing.id).eq('status', 'playing').eq('ply', playing.ply).select().maybeSingle();
    if (data) await rate(data);
  }
  const played: Record<string, number> = {};
  for (const g of games!) if (g.result) { const other = g.white_id === uid ? g.black_id : g.white_id; played[other] = (played[other] || 0) + 1; }
  const mine = games!.find(g => g.status === 'waiting') || null;
  const { data: rooms } = await db.from('games').select('*').eq('tournament_id', tid).eq('status', 'waiting');
  const room = pickRoom(rooms || [], uid, played, mine, now.getTime());
  if (room) {
    if (mine) {
      // Tutup ruang sendiri dulu. Kalau keburu diisi orang, pakai ruang itu.
      const { data: closed } = await db.from('games').update({ status: 'finished' }).eq('id', mine.id).eq('status', 'waiting').select().maybeSingle();
      if (!closed) return (await db.from('games').select('*').eq('id', mine.id).single()).data;
    }
    const { data: joined } = await db.from('games').update({ black_id: uid, status: 'playing', last_move_at: now.toISOString(), black_device: cleanDevice(input.device) })
      .eq('id', room.id).eq('status', 'waiting').select().maybeSingle();
    if (joined) return joined;
    if (mine) return null; // direbut orang lain, coba lagi di panggilan berikutnya
  }
  if (mine) {
    const { data } = await db.from('games').update({ last_move_at: now.toISOString() }).eq('id', mine.id).eq('status', 'waiting').select().maybeSingle();
    return data;
  }
  const { data, error: createError } = await db.from('games')
    .insert({ ...createGame(uid, { minutes: t.minutes, device: input.device }), tournament_id: tid, last_move_at: now.toISOString() }).select().single();
  if (createError) throw createError;
  return data;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Metode tidak didukung' }, 405);
  const token = req.headers.get('authorization')?.replace(/^Bearer /i, '') ?? '';
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return reply({ error: 'Belum masuk' }, 401);
  try {
    if (Number(req.headers.get('content-length')) > 2000) return reply({ error: 'Permintaan terlalu besar' }, 413);
    const input = await req.json().catch(() => null) ?? {}, now = new Date();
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
    if (input.action === 'turnamen') return reply({ game: await pair(user.id, input, now), now });
    let id = String(input.id);
    if (input.action === 'join' && input.code) {
      // Kode ruang cuma 6 karakter, jadi tebak-tebakan dibatasi.
      const { data: lolos, error: lajuError } = await db.rpc('boleh', { uid: user.id, apa: 'kode', maks: 10, detik: 60 });
      if (lajuError) throw lajuError;
      if (!lolos) throw new Ditolak('Terlalu banyak percobaan kode, tunggu sebentar');
      const [from, to] = codeRange(input.code), since = new Date(now.getTime() - 3600000).toISOString();
      const { data: found, error } = await db.from('games').select('id').gte('id', from).lte('id', to)
        .eq('status', 'waiting').is('tournament_id', null).gte('created_at', since).limit(1);
      if (error) throw error;
      if (!found.length) throw new Ditolak('Kode tidak ditemukan atau ruang sudah penuh');
      id = found[0].id;
    }
    const { data: game, error: findError } = await db.from('games').select('*').eq('id', id).maybeSingle();
    // 22P02: id bukan uuid, sama saja dengan ruang tidak ada.
    if (findError && findError.code !== '22P02') throw findError;
    if (!game) throw new Ditolak('Ruang tidak ditemukan');
    // Tanding ulang: pastikan ruangnya memang dibuat lawan tadi.
    if (input.action === 'join' && input.host && game.white_id !== input.host) throw new Ditolak('Undangan itu bukan dari lawanmu');
    const patch = input.action === 'join' ? joinGame(game, user.id, now, input.device) : act(Chess, game, user.id, input, now);
    if (!patch) return reply({ game, now });
    // Kunci optimistis: hanya berlaku kalau baris belum diubah permintaan lain.
    const { data, error } = await db.from('games').update(patch).eq('id', game.id).eq('ply', game.ply).eq('status', game.status).select().maybeSingle();
    if (error) throw error;
    if (!data) throw new Ditolak('Posisi sudah berubah, coba lagi');
    await rate(data);
    return reply({ game: data, now });
  } catch (e) {
    if (e instanceof Ditolak) return reply({ error: e.message }, 409);
    console.error(e);
    return reply({ error: 'Server bermasalah' }, 500);
  }
});
