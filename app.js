// Cuddzy Tales: everything on the page except the 3D studio (that is studio.js)
const $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- what the visitor has chosen ---------- */
let st = { need: ['Reels'], biz: 'Jewellery', name: '', subject: 'Jewellery', light: 'Golden', move: 'Orbit', roll: [] };

/* ---------- film roll: eight things to play with ---------- */
const TASKS = [['spin', 'Spin the 3D set'], ['film', 'Direct your own ad'], ['drone', 'Fly the drone'], ['grade', 'Drag raw to finished'], ['sound', 'Give the street its sound'], ['poster', 'Star in a film poster'], ['name', 'Smash our name'], ['clap', 'Clap the clapperboard']];
function drawRoll() {
  $('cells').innerHTML = TASKS.map(([k]) => `<i class="${st.roll.includes(k) ? 'on' : ''}"></i>`).join('');
  $('todo').innerHTML = TASKS.map(([k, t]) => `<li class="${st.roll.includes(k) ? 'on' : ''}">${t}</li>`).join('');
  $('rollbtn').setAttribute('aria-label', `Film roll: ${st.roll.length} of ${TASKS.length} played`);
}
let toastT;
function toast(t) { $('toast').textContent = t; $('toast').classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('show'), 2600); }
function done(k) {
  if (st.roll.includes(k)) return;
  st.roll.push(k); drawRoll();
  if (st.roll.length === TASKS.length) { toast('Film roll complete. You are officially a director!'); confetti(); }
  else toast(`Frame ${st.roll.length} of ${TASKS.length} captured: ${TASKS.find(x => x[0] === k)[1]}`);
  draw();
}
$('rollbtn').onclick = () => { const o = $('rollbox').hidden; $('rollbox').hidden = !o; $('rollbtn').setAttribute('aria-expanded', o); };
addEventListener('click', e => { if (!e.target.closest('.roll')) { $('rollbox').hidden = true; $('rollbtn').setAttribute('aria-expanded', false); } });

function confetti() {
  if (calm) return;
  const cols = ['#ffd21f', '#e3264f', '#fff6ec', '#ff8a3c', '#0f7a7a'], box = document.createElement('div');
  box.className = 'conf';
  box.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % 5]};animation-delay:${Math.random() * .7}s;--r:${Math.random() * 900 - 450}deg;--d:${Math.random() * 160 - 80}px"></i>`).join('');
  document.body.append(box); setTimeout(() => box.remove(), 4200);
}

/* ---------- camera shutter used for cuts ---------- */
const N = 8, shades = ['#2b0716', '#430d24', '#2f0819', '#4c0f29'];
$('iris').innerHTML = Array.from({ length: N }, (_, i) => `<path fill="${shades[i % 4]}" stroke="#7a1232" stroke-width="3"/>`).join('');
const blades = [...$('iris').children];
function iris(o) {
  const r = o * 1130, th = o * 1.1, s = 2 * Math.PI / N, L = 2600;
  blades.forEach((b, i) => {
    const a = th + i * s, x = r * Math.cos(a), y = r * Math.sin(a), d = k => th + k * s + s / 2 + Math.PI / 2;
    const e = 2 * r * Math.sin(s / 2) + L, p = d(i), q = d(i - 1);
    b.setAttribute('d', `M${x} ${y}L${x + e * Math.cos(p)} ${y + e * Math.sin(p)}L${x + L * Math.cos(q)} ${y + L * Math.sin(q)}Z`);
  });
}
let irisRun = 0;
function shutter(from, to, ms) {
  const id = ++irisRun; $('iris').style.display = 'block';
  return new Promise(res => {
    const end = () => { iris(to); if (to >= 1) $('iris').style.display = 'none'; res(); };
    if (calm) return end();
    const t0 = performance.now();
    (function f(t) {
      if (id !== irisRun) return res();
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      iris(from + (to - from) * e); k < 1 ? requestAnimationFrame(f) : end();
    })(t0);
  });
}

/* ---------- sound, made in the browser, only after a tap ---------- */
let AC, muted = false, bus;
function audio() {
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); bus = AC.createGain(); bus.connect(AC.destination); }
  AC.resume(); bus.gain.value = muted ? 0 : .5; return AC;
}
function noise(t, len, freq, vol, type = 'bandpass', to) {
  const n = Math.floor(AC.sampleRate * len), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = b; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  if (to) { g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + len); } else { g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); }
  s.connect(f).connect(g).connect(bus); s.start(t); s.stop(t + len); return s;
}
function tone(t, f0, f1, len, vol, type = 'sine') {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(len, .18));
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(bus); o.start(t); o.stop(t + len); return o;
}
function clapSound() { if (!audio()) return; const t = AC.currentTime; noise(t, .07, 1900, 1.6); noise(t + .012, .12, 900, .9); }
let playing = [];
function score() { // nine seconds of drums, bass and a big reveal at 5.6 s
  if (!audio()) return; stopScore(); const t = AC.currentTime + .05, p = playing;
  for (let i = 0; i < 12; i++) p.push(tone(t + i * .467, 150, 48, .28, 1));
  for (let i = 0; i < 22; i++) if (i % 4 !== 0) p.push(tone(t + i * .2335, i % 3 ? 330 : 250, i % 3 ? 210 : 160, .13, .32));
  for (let i = 0; i < 24; i++) p.push(noise(t + i * .2335, .05, 7000, i % 2 ? .22 : .1, 'highpass'));
  [55, 55, 65.4, 49].forEach((f, i) => p.push(tone(t + i * 1.4, f * 2, f * 2, 1.3, .3, 'triangle')));
  p.push(noise(t + 4.2, 1.4, 300, .5, 'bandpass', 6000), tone(t + 5.6, 120, 36, 1.8, 1.4), noise(t + 5.6, 1.6, 3500, .5, 'highpass'));
  [220, 277.2, 329.6, 440, 554.4].forEach((f, i) => p.push(tone(t + 5.6 + i * .05, f, f, 3.4, .16, 'triangle')));
}
function stopScore() { playing.forEach(o => { try { o.stop(); } catch { } }); playing = []; }
$('mute').onclick = () => { muted = !muted; if (bus) bus.gain.value = muted ? 0 : .5; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', !muted); };

/* ---------- raw to finished ---------- */
const g = $('grade'), setG = () => $('screen').style.setProperty('--x', g.value + '%');
let touched = false;
g.oninput = () => { touched = true; setG(); done('grade'); };
const look = new IntersectionObserver(es => {
  if (!es[0].isIntersecting || calm) return; look.disconnect(); const t0 = performance.now();
  (function f(t) { if (touched) return; const k = Math.min(1, Math.max(0, (t - t0) / 2600)); g.value = 52 + 34 * Math.sin(k * Math.PI * 2) * (1 - k * .3); setG(); if (k < 1) requestAnimationFrame(f); })(t0);
}, { threshold: .5 });
look.observe($('screen'));

/* ---------- smash our name: particles that rebuild themselves ---------- */
{
  const cv = $('dust'), c = cv.getContext('2d'), FR = 'M296 203L284 165Q281 157 272 157H188Q180 157 177 165L164 200H118Q96 200 96 222V366Q96 392 122 392H330Q352 392 352 366V222Q352 200 330 200H306';
  const shapes = ['name', 'cam', 'tamil', 'play'], labels = ['Our name, in thousands of pieces', 'Lights, camera', 'வணக்கம் means welcome', 'Press play on your brand'];
  let W, H, R, P = [], at = 0, px = -1e4, py = -1e4, live = false, raf = 0, tilt = 0;
  function points(kind) {
    const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d', { willReadFrequently: true });
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff6ec';
    const fit = (t, y, f, max, col) => { let s = max; do { x.font = `${s}px ${f}`; s -= 4; } while (x.measureText(t).width > W * .88 && s > 20); x.fillStyle = col; x.fillText(t, W / 2, y); };
    if (kind === 'name') { fit('CUDDZY', H * .31, 'Anton', H * .42, '#ffd21f'); fit('TALES', H * .72, 'Anton', H * .42, '#fff6ec'); }
    if (kind === 'tamil') fit('வணக்கம்', H * .5, '"Mukta Malar"', H * .5, '#ffd21f');
    if (kind === 'cam') { const s = H * .8 / 260; x.translate(W / 2 - 224 * s, H / 2 - 274 * s); x.scale(s, s); x.lineWidth = 22; x.strokeStyle = '#fff6ec'; x.stroke(new Path2D(FR)); x.strokeStyle = '#ffd21f'; x.lineWidth = 42; x.beginPath(); x.arc(224, 296, 48, .5, 5.8); x.stroke(); }
    if (kind === 'play') { x.fillStyle = '#e3264f'; x.beginPath(); x.arc(W / 2, H / 2, H * .4, 0, 7); x.fill(); x.fillStyle = '#ffd21f'; x.beginPath(); x.moveTo(W / 2 - H * .12, H / 2 - H * .2); x.lineTo(W / 2 + H * .22, H / 2); x.lineTo(W / 2 - H * .12, H / 2 + H * .2); x.fill(); }
    const d = x.getImageData(0, 0, W, H).data, out = [], step = W < 600 ? 5 : 6;
    for (let j = 0; j < H; j += step) for (let i = 0; i < W; i += step) { const k = (j * W + i) * 4; if (d[k + 3] > 130) out.push([i, j, d[k + 1] > 230 ? 1 : d[k + 1] > 150 ? 0 : 2]); }
    return out;
  }
  const COL = ['#ffd21f', '#fff6ec', '#ff5a7c'];
  function aim(kind) {
    const q = points(kind).sort(() => Math.random() - .5);
    while (P.length < q.length) P.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, z: Math.random() * 2 - 1 });
    P.length = q.length; P.forEach((p, i) => { [p.tx, p.ty, p.c] = q[i]; });
  }
  function size() {
    const b = cv.getBoundingClientRect(); if (!b.width) return; R = Math.min(2, devicePixelRatio || 1);
    W = Math.round(b.width); H = Math.round(b.height); cv.width = W * R; cv.height = H * R; aim(shapes[at]); if (calm) P.forEach(p => { p.x = p.tx; p.y = p.ty; }); frame(true);
  }
  function frame(once) {
    c.setTransform(R, 0, 0, R, 0, 0); c.clearRect(0, 0, W, H); tilt += (((px > -999 ? px / W - .5 : 0)) - tilt) * .06;
    const rad = W < 600 ? 62 : 110, sz = W < 600 ? 3.4 : 4.4;
    for (let k = 0; k < 3; k++) {
      c.fillStyle = COL[k];
      for (const p of P) {
        if (p.c !== k) continue;
        const dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
        if (d2 < rad * rad) { const d = Math.sqrt(d2) || 1, f = (1 - d / rad) * 5; p.vx += dx / d * f; p.vy += dy / d * f; }
        p.vx = (p.vx + (p.tx + tilt * p.z * 46 - p.x) * .035) * .86; p.vy = (p.vy + (p.ty - p.y) * .035) * .86; p.x += p.vx; p.y += p.vy;
        const s = sz * (1 + p.z * .3); c.fillRect(p.x, p.y, s, s);
      }
    }
    if (live && !once) raf = requestAnimationFrame(() => frame());
  }
  const go = v => { if (v === live) return; live = v; cancelAnimationFrame(raf); if (v) frame(); };
  const pos = e => { const b = cv.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; };
  let hits = 0;
  cv.addEventListener('pointermove', e => { pos(e); if (++hits > 12) done('name'); });
  cv.addEventListener('pointerleave', () => { px = py = -1e4; });
  function morph() { at = (at + 1) % shapes.length; aim(shapes[at]); $('dustcap').textContent = labels[at]; P.forEach(p => { const a = Math.random() * 6.3, v = 8 + Math.random() * 26; p.vx += Math.cos(a) * v; p.vy += Math.sin(a) * v; }); if (audio()) noise(AC.currentTime, .25, 1200, .4); done('name'); }
  cv.addEventListener('click', morph); $('morph').onclick = morph;
  const sees = new IntersectionObserver(e => go(e[0].isIntersecting)); sees.observe(cv);
  const fits = new ResizeObserver(size); (document.fonts ? Promise.all([document.fonts.load('80px Anton'), document.fonts.load('800 80px "Mukta Malar"', 'வ')]) : Promise.resolve()).catch(() => { }).then(() => fits.observe(cv));
}

/* ---------- service cards tilt in 3D under the pointer ---------- */
if (!calm && matchMedia('(hover:hover)').matches) for (const a of document.querySelectorAll('.reel article')) {
  a.onpointermove = e => { const b = a.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; a.style.transform = `perspective(800px) rotateY(${x * 16}deg) rotateX(${-y * 16}deg) scale(1.02)`; };
  a.onpointerleave = () => { a.style.transform = ''; };
}

/* ---------- timeline playhead follows the scroll ---------- */
const steps = [...$('steps').children];
function play() {
  const b = $('tl').getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .85 - b.top) / (innerHeight * .7)));
  $('head').style.transform = `translateX(${p * (b.width - 3)}px)`; steps.forEach((s, i) => s.classList.toggle('on', p * 4 > i + .05));
}
addEventListener('scroll', play, { passive: true }); addEventListener('resize', play); play();

/* ---------- film strip ---------- */
const ind = [['Jewellery', '#ffd21f', '#2a0413'], ['Fashion', '#e3264f', '#fff'], ['Real estate', '#0f7a7a', '#fff'], ['Automobile', '#fff6ec', '#2a0413'], ['Manufacturing', '#ff8a3c', '#2a0413'], ['Education', '#7b3aa6', '#fff'], ['Hospitality', '#b5143c', '#fff'], ['Healthcare', '#fff6ec', '#2a0413'], ['Corporate', '#0d5c63', '#fff']];
const reel = h => `<ul${h ? ' aria-hidden="true"' : ''}>${ind.map(([n, k, t]) => `<li style="--k:${k};--t:${t}">${n}</li>`).join('')}</ul>`;
$('strip').innerHTML = reel() + reel(1);

/* ---------- open now, in Cuddalore time ---------- */
const hr = +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date());
$('open').textContent = hr >= 10 && hr < 19 ? 'Open now.' : 'Closed now, opens at 10 am.';

/* ---------- clapperboard enquiry ---------- */
const opt = { need: ['Reels', 'A brand video', 'VFX', 'Motion graphics', 'AI content', 'Digital marketing', 'A monthly package'], biz: ['Jewellery', 'Fashion', 'Real estate', 'Automobile', 'Healthcare', 'Education', 'Hospitality', 'Manufacturing', 'Something else'] };
const low = s => /^(VFX|AI)/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
function draw() {
  for (const k in opt) for (const b of $(k).children) b.setAttribute('aria-pressed', k === 'need' ? st.need.includes(b.textContent) : st.biz === b.textContent);
  const n = st.need.map(low), list = n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n.at(-1) : n[0] || 'some help with video', nm = st.name.trim();
  $('msg').textContent = `Hi Cuddzy Tales! ${nm ? `I'm from ${nm}. ` : ''}${st.roll.includes('film') ? 'I directed my own ad on your website and now I want a real one. ' : ''}I need ${list}${st.biz === 'Something else' ? ' for my business' : ` for my ${low(st.biz)} business`}. Can we talk?`;
}
function clap() { if (!calm) { $('arm').classList.add('shut'); setTimeout(() => $('arm').classList.remove('shut'), 260); } }
for (const k in opt) {
  $(k).innerHTML = opt[k].map(o => `<button type="button">${o}</button>`).join('');
  $(k).onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const v = b.textContent;
    if (k === 'need') st.need = st.need.includes(v) ? st.need.filter(x => x !== v) : [...st.need, v]; else st.biz = v;
    draw(); clap();
  };
}
$('arm').onclick = () => { clap(); clapSound(); done('clap'); };
async function copy(b, text) { const was = b.dataset.t || (b.dataset.t = b.textContent); try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text to copy'; } setTimeout(() => b.textContent = was, 1800); }
$('cpnum').onclick = e => copy(e.currentTarget, '+917708072888');
$('cpmsg').onclick = e => { clap(); copy(e.currentTarget, $('msg').textContent); };
drawRoll(); draw();
