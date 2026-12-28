// Kabar langsung lewat Supabase Realtime (broadcast). Kalau gagal, cek berkala di online.js tetap jalan.
import { URL_, KEY } from './auth.js';

export function listen(name, onPing) {
  const antre = [];
  let ws, beat, retry, ref = 0, joined = false, closed = false, last = 0, fails = 0;
  const topic = `realtime:${name}`;
  const send = (event, payload, to = topic) => {
    if (ws?.readyState === 1) ws.send(JSON.stringify({ topic: to, event, payload, ref: String(++ref) }));
  };
  const ping = (data = {}) => {
    if (joined) send('broadcast', { type: 'broadcast', event: 'ping', payload: data });
    else if (antre.length < 5) antre.push(data);
  };
  function connect() {
    ws = new WebSocket(`${URL_.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`);
    ws.onopen = () => {
      send('phx_join', { config: { broadcast: { self: false }, presence: { key: '' }, private: false } });
      beat = setInterval(() => send('heartbeat', {}, 'phoenix'), 25000);
    };
    ws.onmessage = e => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic !== topic) return;
      if (m.event === 'phx_reply' && m.payload?.status === 'ok' && !joined) {
        joined = true; fails = 0;
        antre.splice(0).forEach(ping);
      }
      // Dibatasi supaya kiriman beruntun dari orang iseng tidak membanjiri server.
      if (m.event !== 'broadcast') return;
      const data = m.payload?.payload || {};
      // Kabar "cek server" dibatasi; pesan lain disaring lagi oleh penerima.
      if (data.emote === undefined && data.rematch === undefined) { if (Date.now() - last < 250) return; last = Date.now(); }
      onPing(data);
    };
    ws.onclose = () => {
      clearInterval(beat);
      joined = false;
      if (!closed && ++fails < 6) retry = setTimeout(connect, 1000 * 2 ** fails);
    };
  }
  try { connect(); } catch { /* peramban tanpa WebSocket */ }
  return { ping, close() { closed = true; clearTimeout(retry); clearInterval(beat); ws?.close(); } };
}
