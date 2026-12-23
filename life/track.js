// The live satellite tracker: a small world map with real satellites, worked out second by second from public orbit data.
import { load, where } from './sky.js';
const HOME = [-29.86, 31.03], K = Math.PI / 180, RE = 6378.135, STARS = ['Space Station', 'Hubble', 'Tiangong station'], num = v => Math.round(v).toLocaleString('en-ZA').replace(/[\s,]/g, ' ');
const base = [Math.cos(HOME[0] * K) * Math.cos(HOME[1] * K), Math.cos(HOME[0] * K) * Math.sin(HOME[1] * K), Math.sin(HOME[0] * K)];
export async function track(box, open) {
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), pick = box.querySelector('.sat-pick'), say = k => box.querySelector(`[data-k=${k}]`), img = new Image; img.src = 'life/data/world.webp';
  const sats = await load(); if (!sats.length) { box.classList.add('off'); return { draw() { }, count: 0 }; }
  await img.decode().catch(() => { });
  let near = null, want = sats.some(s => s[0] === STARS[0]) ? STARS[0] : '*', all = [];
  const at = (s, ms) => { const p = where(s, ms), r = Math.hypot(...p); return { s, r, p, la: Math.asin(p[2] / r) / K, lo: Math.atan2(p[1], p[0]) / K }; };
  const far = q => Math.hypot(...q.p.map((v, i) => v - base[i])) * RE, up = q => q.p.reduce((a, v, i) => a + v * base[i], 0) > 1;
  const chosen = () => want === '*' ? near : all.find(q => q.s[0] === want) || near;
  for (const [key, label] of [...STARS.filter(n => sats.some(s => s[0] === n)).map(n => [n, n]), ['*', 'Closest to Durban']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.n = key; b.onclick = () => { want = key; draw(); }; pick.append(b); }
  function draw() {
    const d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = W / 2, now = Date.now(); if (!W) return; if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0);
    all = sats.map(s => at(s, now)); near = all.reduce((a, q) => far(q) < far(a) ? q : a); const me = chosen(), xy = q => [(q.lo + 180) / 360 * W, (90 - q.la) / 180 * H];
    g.drawImage(img, 0, 0, W, H);
    const line = (from, to, dash, c) => { g.beginPath(); g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = 1.6; let last; for (let m = from; m <= to; m += .75) { const [x, y] = xy(at(me.s, now + m * 60000)); last === undefined || Math.abs(x - last) > W / 2 ? g.moveTo(x, y) : g.lineTo(x, y); last = x; } g.stroke(); g.setLineDash([]); };
    line(-45, 0, [], 'rgba(255,191,63,.85)'); line(0, 45, [3, 4], 'rgba(255,255,255,.7)');
    g.fillStyle = '#ffd170'; for (const q of all) if (q !== me) { const [x, y] = xy(q); g.globalAlpha = .85; g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); } g.globalAlpha = 1;
    const [hx, hy] = xy({ la: HOME[0], lo: HOME[1] }); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.strokeRect(hx - 3.5, hy - 3.5, 7, 7); g.font = '600 12px Sora,system-ui,sans-serif'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 5; g.fillText('Durban', hx + 9, hy + 4); g.shadowBlur = 0;
    const [x, y] = xy(me); g.fillStyle = 'rgba(255,191,63,.28)'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
    const a = Math.cbrt(398600.8 / (me.s[2] * 2 * Math.PI / 86400) ** 2);
    say('name').textContent = me.s[0]; say('high').textContent = num(me.r * RE - 6371) + ' km'; say('fast').textContent = num(Math.sqrt(398600.8 * (2 / (me.r * RE) - 1 / a)) * 3600) + ' km/h'; say('far').textContent = num(far(me)) + ' km';
    const n = all.filter(up).length; say('up').textContent = `${n} of the ${all.length} satellites we follow ${n === 1 ? 'is' : 'are'} above Durban’s horizon now.`;
    for (const b of pick.children) b.setAttribute('aria-pressed', b.dataset.n === want); }
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; let best = 24, hit; for (const q of all) { const l = Math.hypot((q.lo + 180) / 360 * r.width - X, (90 - q.la) / 180 * r.height - Y); if (l < best) best = l, hit = q; } if (hit) { want = hit.s[0]; draw(); } });
  setInterval(() => { if (open() && !document.hidden) draw(); }, 1000);
  return { draw, state: () => ({ want, all: all.map(q => [q.s[0], q.la, q.lo]) }) };
}
