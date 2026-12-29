/* ---------- the silent street: tap things, build a beat ---------- */
{
const S = [
  ['rain', 'Rain', '#6fc3e8', t => { noise(t, .5, 5200, .35, 'highpass'); noise(t + .1, .3, 3000, .16); }],
  ['thunder', 'Thunder', '#c9a6ff', t => { noise(t, 1.5, 170, 1.7, 'lowpass'); tone(t, 70, 34, 1.2, .9); }],
  ['bell', 'Temple bell', '#ffd21f', t => [[660, .4], [1323, .22], [1790, .13], [2660, .07]].forEach(([f, v]) => tone(t, f, f, 1.9, v))],
  ['horn', 'Auto horn', '#ff8a3c', t => { for (const o of [0, .13]) { tone(t + o, 415, 415, .1, .17, 'square'); tone(t + o, 523, 523, .1, .13, 'square'); } }],
  ['tea', 'Tea pour', '#f3b56b', t => noise(t, .42, 700, .75, 'bandpass', 2700)],
  ['dog', 'Street dog', '#8fd18a', t => { for (const o of [0, .15]) { tone(t + o, 560, 230, .11, .42, 'sawtooth'); noise(t + o, .06, 1100, .35); } }],
  ['parai', 'Parai drum', '#ff5a7c', t => { tone(t, 210, 85, .22, 1.1); noise(t, .06, 1700, .8); }],
  ['whistle', 'Theatre whistle', '#5fe0cf', t => { tone(t, 1700, 2500, .16, .2); tone(t + .17, 2500, 2100, .24, .22); }],
];
const STEPS = 32, STEP = .234, grid = S.map(() => new Uint8Array(STEPS)), skip = S.map(() => -1);
let on = false, t0 = 0, next = 0, timer = 0, raf = 0, played = new Set();
$('pads').innerHTML = S.map(([k, n, c]) => `<button type="button" data-k="${k}" style="--k:${c}">${n}</button>`).join('');
$('lanes').innerHTML = S.map(([, , c]) => `<div style="--k:${c}">${'<i></i>'.repeat(STEPS)}</div>`).join('') + '<b id="needle"></b>';
const lanes = [...$('lanes').querySelectorAll('div')], street = $('street');
const move = i => { const g = $('s-' + S[i][0]), p = $('pads').children[i]; for (const e of [g, p]) { e.classList.remove('hit'); void e.getBoundingClientRect(); e.classList.add('hit'); } };
function sched() { // a little ahead of time, so the beat stays tight
  while (t0 + next * STEP < AC.currentTime + .12) { const s = next % STEPS, at = Math.max(AC.currentTime, t0 + next * STEP); S.forEach((x, i) => { if (!grid[i][s]) return; if (skip[i] === next) { skip[i] = -1; return; } x[3](at); setTimeout(() => on && move(i), (at - AC.currentTime) * 1000); }); next++; }
}
function needle() { if (!on) return; const p = ((AC.currentTime - t0) / STEP / STEPS) % 1; $('needle').style.left = Math.max(0, p) * 100 + '%'; raf = requestAnimationFrame(needle); }
function roll(v) { if (v === on) return; if (v) { if (!audio()) return; on = true; t0 = AC.currentTime + .06; next = 0; timer = setInterval(sched, 30); needle(); } else { on = false; clearInterval(timer); cancelAnimationFrame(raf); skip.fill(-1); } $('sroll').textContent = on ? 'Pause' : 'Play my street'; street.classList.toggle('live', on); }
function tap(i) {
  if (!audio()) return; if (!on) roll(true); S[i][3](AC.currentTime); move(i);
  const abs = Math.max(0, Math.round((AC.currentTime - t0) / STEP)), s = abs % STEPS; if (!grid[i][s]) { grid[i][s] = 1; lanes[i].children[s].classList.add('on'); } if (abs >= next) skip[i] = abs;
  played.add(i); $('slabel').textContent = played.size < 4 ? `${S[i][1]} is in. It will come back every loop.` : played.size < 8 ? 'Now it feels like a film.' : 'Every sound found. You are the sound designer!'; if (played.size >= 4) done('sound');
}
$('pads').onclick = e => { const b = e.target.closest('button'); if (b) tap(S.findIndex(s => s[0] === b.dataset.k)); };
street.addEventListener('pointerdown', e => { const g = e.target.closest('[id^=s-]'); if (g) tap(S.findIndex(s => 's-' + s[0] === g.id)); });
$('sroll').onclick = () => roll(!on);
function wipe() { grid.forEach((r, i) => { r.fill(0);[...lanes[i].children].forEach(c => c.classList.remove('on')); }); }
$('sclear').onclick = () => { wipe(); roll(false); $('slabel').textContent = 'Silent again. Your turn.'; };
$('sbeat').onclick = () => { wipe(); const B = { parai: [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 26, 27, 28, 30], bell: [0, 16], tea: [4, 20], horn: [12, 29], dog: [10, 25], whistle: [31, 15], rain: [2, 6, 10, 14, 18, 22, 26, 30], thunder: [0] }; S.forEach(([k], i) => B[k].forEach(s => { grid[i][s] = 1; lanes[i].children[s].classList.add('on'); })); roll(false); roll(true); $('slabel').textContent = 'Here is one of ours. Tap along with it.'; };
new IntersectionObserver(e => { if (!e[0].isIntersecting) roll(false); }).observe($('sound')); document.addEventListener('visibilitychange', () => { if (document.hidden) roll(false); });
}

/* ---------- star in your own film poster (the photo never leaves the device) ---------- */
{
const cv = $('poster'), c = cv.getContext('2d'), W = 900, H = 1350; cv.width = W; cv.height = H;
const GEN = {
  Mass: { a: '#ffd21f', b: '#d3172f', d: '#24030f', hi: [255, 226, 130], lo: [58, 4, 20], t1: '#fff3a8', t2: '#ff9d1c', side: '#6d0a1f', ta: 'மாஸ் என்ட்ரி!', en: 'One shop. One hero. No second take.' },
  Horror: { a: '#2fd3b5', b: '#0b3a44', d: '#020c10', hi: [190, 255, 232], lo: [2, 22, 30], t1: '#f4fff9', t2: '#4fe0bd', side: '#7a0a1a', ta: 'இரவு 12 மணி...', en: 'The shop closes at nine. Something stays open.' },
  Love: { a: '#ffc2a8', b: '#e24a7f', d: '#3b0b3f', hi: [255, 232, 214], lo: [92, 18, 78], t1: '#ffffff', t2: '#ffd0dc', side: '#8e1b5a', ta: 'முதல் பார்வை', en: 'They came for the price. They stayed for the smile.' },
};
let gen = 'Mass', photo = null, ok = false;
const latin = s => /^[\x00-\x7f]*$/.test(s);
function hero(x, cx, base, s) { // stand-in star until there is a photo
  x.save(); x.translate(cx, base); x.scale(s, s); x.beginPath(); x.moveTo(-250, 0); x.bezierCurveTo(-245, -170, -190, -205, -80, -232); x.lineTo(-62, -290); x.bezierCurveTo(-112, -330, -122, -400, -112, -450); x.bezierCurveTo(-128, -520, -70, -578, 10, -574); x.bezierCurveTo(92, -578, 132, -512, 112, -446); x.bezierCurveTo(120, -396, 108, -330, 62, -290); x.lineTo(80, -232); x.bezierCurveTo(190, -205, 245, -170, 250, 0); x.closePath(); x.fill(); x.restore();
}
function star() { // photo or stand-in, printed as two-ink halftone
  const w = 300, h = 330, o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d', { willReadFrequently: true }), G = GEN[gen];
  if (photo) { const k = Math.max(w / photo.width, h / photo.height); x.drawImage(photo, (w - photo.width * k) / 2, (h - photo.height * k) * .3, photo.width * k, photo.height * k); }
  else { x.fillStyle = '#c9c9c9'; const g = x.createRadialGradient(150, 130, 20, 150, 150, 210); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8a8a8a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#2b2b2b'; hero(x, 150, 335, .5); x.fillStyle = '#f4f4f4'; x.beginPath(); x.roundRect(104, 100, 42, 25, 9); x.roundRect(156, 100, 42, 25, 9); x.fill(); x.fillRect(140, 105, 20, 5); x.fillStyle = '#777'; x.fillRect(128, 158, 46, 6); }
  const im = x.getImageData(0, 0, w, h), d = im.data; let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 64) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; if (l < lo) lo = l; if (l > hi) hi = l; }
  for (let i = 0; i < d.length; i += 4) { let l = ((d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) - lo) / Math.max(40, hi - lo); l = Math.min(1, Math.max(0, l)); l = l * l * (3 - 2 * l); for (let k = 0; k < 3; k++) d[i + k] = G.lo[k] + (G.hi[k] - G.lo[k]) * l; }
  x.putImageData(im, 0, 0); return { o, d, w, h };
}
function paint() {
  const G = GEN[gen], nm = (st.name.trim() || 'Your Brand').slice(0, 28), T = latin(nm) ? nm.toUpperCase() : nm; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, G.a); g.addColorStop(.5, G.b); g.addColorStop(1, G.d); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, 470); for (let i = 0; i < 28; i++) { c.rotate(Math.PI / 14); c.fillStyle = i % 2 ? '#ffffff26' : '#00000022'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-90, -1300); c.lineTo(90, -1300); c.fill(); } c.restore();
  // the star, cut out as a torn-paper shape
  const s = star(), px = 110, py = 130, pw = 680, ph = 748, edge = []; let r = 11; const q = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i <= 24; i++) edge.push([px + pw * i / 24, py - 12 + q() * 24]); for (let i = 1; i <= 26; i++) edge.push([px + pw - 12 + q() * 24, py + ph * i / 26]); for (let i = 1; i <= 24; i++) edge.push([px + pw - pw * i / 24, py + ph - 12 + q() * 24]); for (let i = 1; i < 26; i++) edge.push([px - 12 + q() * 24, py + ph - ph * i / 26]);
  c.save(); c.translate(W / 2, 500); c.rotate(-.035); c.translate(-W / 2, -500); const path = new Path2D(); edge.forEach((p, i) => i ? path.lineTo(...p) : path.moveTo(...p)); path.closePath(); c.shadowColor = '#0009'; c.shadowBlur = 40; c.shadowOffsetY = 18; c.lineWidth = 26; c.lineJoin = 'round'; c.strokeStyle = '#fff6ec'; c.stroke(path); c.shadowColor = 'transparent'; c.clip(path); c.imageSmoothingQuality = 'high'; c.drawImage(s.o, px, py, pw, ph);
  c.fillStyle = `rgb(${G.lo})`; const st8 = 9; for (let y = 0, j = 0; y < ph; y += st8, j++) for (let x = (j % 2) * st8 / 2; x < pw; x += st8) { const i = (Math.min(s.h - 1, y / ph * s.h | 0) * s.w + Math.min(s.w - 1, x / pw * s.w | 0)) * 4, l = (s.d[i + 1] - G.lo[1]) / (G.hi[1] - G.lo[1]), R = (1 - l) * 4.6; if (R > .7) { c.globalAlpha = .55; c.beginPath(); c.arc(px + x, py + y, R, 0, 7); c.fill(); } } c.globalAlpha = 1; c.restore();
  g = c.createLinearGradient(0, 640, 0, 960); g.addColorStop(0, G.d + '00'); g.addColorStop(1, G.d); c.fillStyle = g; c.fillRect(0, 640, W, H - 640);
  // title
  const words = T.split(/\s+/); let lines = [T]; if (T.length > 10 && words.length > 1) { let best = 1, bd = 99; for (let i = 1; i < words.length; i++) { const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } } lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')]; }
  const face = z => c.font = latin(T) ? `${z}px Anton, Impact, sans-serif` : `800 ${z}px "Mukta Malar", sans-serif`; let z = lines.length > 1 ? 190 : 250; face(z); while (z > 50 && Math.max(...lines.map(l => c.measureText(l).width)) > 770) { z -= 6; face(z); }
  c.save(); c.translate(W / 2, 1010 - (lines.length - 1) * z * .54 + z * (latin(T) ? .2 : -.12)); c.rotate(-.05); c.textAlign = 'center'; c.lineJoin = 'round'; lines.forEach((l, i) => { const y = i * z * 1.08; for (let k = 16; k > 0; k--) { c.fillStyle = c.strokeStyle = k > 13 ? '#0008' : G.side; c.lineWidth = 10; c.strokeText(l, k, y + k); } c.strokeStyle = '#1a0109'; c.lineWidth = 12; c.strokeText(l, 0, y); const f = c.createLinearGradient(0, y - z * .9, 0, y); f.addColorStop(0, G.t1); f.addColorStop(1, G.t2); c.fillStyle = f; c.fillText(l, 0, y); }); c.restore();
  // words
  c.textAlign = 'center'; c.fillStyle = '#fff6ec'; c.font = '800 54px "Mukta Malar", sans-serif'; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = G.d; c.strokeText(G.ta, W / 2, 84); c.fillText(G.ta, W / 2, 84);
  c.font = '600 32px "Mukta Malar", sans-serif'; c.fillText(G.en, W / 2, 1188); c.globalAlpha = .8; c.font = '400 25px "Mukta Malar", sans-serif'; c.fillText('Story you    Hero you    Camera, edit and VFX Cuddzy Tales', W / 2, 1236); c.globalAlpha = 1;
  c.fillStyle = '#ffd21f'; c.fillRect(0, 1272, W, 78); c.fillStyle = '#2a0413'; c.font = '800 33px "Mukta Malar", sans-serif'; c.fillText('Want it for real? Cuddzy Tales  77080 72888', W / 2, 1323);
  g = c.createRadialGradient(W / 2, 560, 380, W / 2, 620, 950); g.addColorStop(0, '#0000'); g.addColorStop(1, '#0007'); c.fillStyle = g; c.fillRect(0, 0, W, 1272);
}
$('genre').innerHTML = Object.keys(GEN).map(k => `<button type="button">${{ Mass: 'Mass hero', Horror: 'Horror', Love: 'Love story' }[k]}</button>`).join('');
const mark = () => [...$('genre').children].forEach((b, i) => b.setAttribute('aria-pressed', Object.keys(GEN)[i] === gen));
$('genre').onclick = e => { const i = [...$('genre').children].indexOf(e.target.closest('button')); if (i < 0) return; gen = Object.keys(GEN)[i]; mark(); paint(); flip(); done('poster'); };
const flip = () => { if (calm) return; cv.classList.remove('turn'); void cv.offsetWidth; cv.classList.add('turn'); };
$('pname').oninput = e => { st.name = e.target.value; $('bname').value = st.name; $('bname').dispatchEvent(new Event('input')); }; $('bname').addEventListener('input', () => { if ($('pname').value !== st.name) $('pname').value = st.name; if (ok) paint(); });
$('selfie').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { let b; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { b = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = URL.createObjectURL(f); }); } const k = Math.min(1, 1200 / Math.max(b.width, b.height)), o = document.createElement('canvas'); o.width = b.width * k; o.height = b.height * k; o.getContext('2d').drawImage(b, 0, 0, o.width, o.height); photo = o; paint(); flip(); done('poster'); $('pnote').textContent = 'Looking like a star. Your photo stays on this device.'; } catch { $('pnote').textContent = 'That photo could not be opened. Try a JPG or PNG.'; } e.target.value = ''; };
$('psave').onclick = async () => {
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)), name = 'my-film-poster.jpg'; done('poster');
  try { if (window.claude?.use) { const d = await Promise.race([claude.use('downloads'), wait(2500)]); if (d) { await d.save({ filename: name, data: blob }); return; } } } catch { return; }
  const file = new File([blob], name, { type: 'image/jpeg' }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
if (!calm && matchMedia('(hover:hover)').matches) { const w = cv.parentElement; w.onpointermove = e => { const b = w.getBoundingClientRect(); w.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 22 + 'deg'); w.style.setProperty('--rx', (.5 - (e.clientY - b.top) / b.height) * 16 + 'deg'); }; w.onpointerleave = () => { w.style.setProperty('--rx', '0deg'); w.style.setProperty('--ry', '0deg'); }; }
mark(); (document.fonts ? Promise.all([document.fonts.load('80px Anton'), document.fonts.load('800 80px "Mukta Malar"', 'அa'), document.fonts.load('600 80px "Mukta Malar"', 'a')]) : Promise.resolve()).catch(() => { }).then(() => { ok = true; $('pname').value = st.name; paint(); });
}
