// Bendera negara untuk profil. Gambar: flag-icons (MIT), baru diunduh saat dipakai.
const KODE = 'ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug um us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw'.split(' ');
export const benderaAman = v => KODE.includes(v) ? v : '';
const nama = Intl.DisplayNames ? new Intl.DisplayNames(['id'], { type: 'region' }) : null;
export const namaNegara = k => nama?.of(k.toUpperCase()) || k.toUpperCase();
export const daftarNegara = () => KODE.map(k => [k, namaNegara(k)]).sort((a, b) => a[1].localeCompare(b[1], 'id'));
export function gambarBendera(k) {
  const t = namaNegara(k);
  return Object.assign(document.createElement('img'), { src: `assets/bendera/${k}.svg`, alt: t, title: t, className: 'bendera', width: 24, height: 18 });
}
