// The 3D film studio: pick a subject, light and camera move, then press Action.
{
const PICK = {
  subject: ['Jewellery', 'Food', 'Cars', 'Homes', 'Fashion', 'Shop'],
  light: ['Golden', 'Neon', 'Studio'],
  move: ['Orbit', 'Crash zoom', 'Drone'],
};
const BIZ = { Jewellery: 'Jewellery', Food: 'Hospitality', Cars: 'Automobile', Homes: 'Real estate', Fashion: 'Fashion', Shop: 'Something else' };
const stage = $('stage'), hero = $('top');
let api = null; // set once WebGL is running

function paintPicks() { for (const k in PICK) for (const b of $(k).children) b.setAttribute('aria-pressed', b.textContent === st[k]); }
for (const k in PICK) {
  $(k).innerHTML = PICK[k].map(o => `<button type="button">${o}</button>`).join('');
  $(k).onclick = e => {
    const b = e.target.closest('button'); if (!b) return; st[k] = b.textContent;
    if (k === 'subject') { st.biz = BIZ[st.subject]; api?.subject(true); } if (k === 'light') api?.light(); if (k === 'move') api?.peek();
    paintPicks(); draw();
  };
}
$('bname').oninput = e => { st.name = e.target.value; api?.sign(); draw(); };
paintPicks();

function start() {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), small = innerWidth < 700;
  { const set = T.Color.prototype.set; T.Color.prototype.set = function (v) { set.call(this, v); return v && v.isColor ? this : this.convertSRGBToLinear(); }; } // brand colours are sRGB
  const ren = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 60);
  sc.fog = new T.Fog(0x5a0a24, 11, 26);

  /* reflections come from a little room of light panels */
  {
    const r = new T.Scene(), panel = (c, k, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); r.add(m); };
    r.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x3a1420, side: T.BackSide })));
    panel('#ffffff', 9, 5, 5, [0, 9, 2]); panel('#ffe1a8', 7, 3, 7, [-9, 2, 3]); panel('#ffd0dc', 5, 3, 7, [9, 1, 2]); panel('#ffffff', 5, 8, 1, [0, 2, 9]); panel('#ffffff', 4, 1, 6, [5, 3, -8]);
    const pm = new T.PMREMGenerator(ren); sc.environment = pm.fromScene(r, .02).texture; pm.dispose();
  }

  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .5, metalness: 0, envMapIntensity: .7, ...o });
  const M = {
    gold: mat('#ffbf3a', { metalness: 1, roughness: .16, envMapIntensity: 1.3 }), dark: mat('#1b0a11', { roughness: .4, metalness: .3 }), steel: mat('#c9c4c6', { metalness: 1, roughness: .25 }),
    white: mat('#fff3e6', { roughness: .7 }), red: mat('#c3173a', { roughness: .4 }), yellow: mat('#ffc814', { roughness: .4 }), brass: mat('#e8a83c', { metalness: 1, roughness: .22, envMapIntensity: 1.2 }),
    glass: mat('#0d2230', { metalness: .6, roughness: .05, envMapIntensity: 1.6 }), glow: new T.MeshBasicMaterial({ color: '#ffd98a' }), rubber: mat('#120c0e', { roughness: .9 }), green: mat('#2f7d3b', { roughness: .7 }),
  };
  const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 32) => new T.CylinderGeometry(a, b, h, n);
  const lathe = (pts, n = 48) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
  const extrude = (pts, d, bevel) => { const s = new T.Shape(); pts.forEach((p, i) => p.length === 2 ? (i ? s.lineTo(...p) : s.moveTo(...p)) : s.quadraticCurveTo(...p)); const q = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 }); q.translate(0, 0, -d / 2); return q; };

  /* the set */
  const wallC = document.createElement('canvas'); wallC.width = 4; wallC.height = 256;
  { const x = wallC.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3a3a3a'); gr.addColorStop(.62, '#ffffff'); gr.addColorStop(1, '#8a8a8a'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); }
  const wall = new T.Mesh(new T.CylinderGeometry(15, 15, 15, 48, 1, true), new T.MeshBasicMaterial({ map: new T.CanvasTexture(wallC), side: T.BackSide, fog: false })); wall.position.y = 6; sc.add(wall);
  const floor = new T.Mesh(new T.CircleGeometry(15, 64), mat('#7a1030', { roughness: .32, metalness: .25, envMapIntensity: .5 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  const disc = new T.Group(); sc.add(disc);
  add(disc, cyl(2.5, 2.65, .3, 72), mat('#3a0a1c', { roughness: .25, metalness: .4 }), 0, .15);
  const rim = add(disc, new T.TorusGeometry(2.56, .035, 10, 90), new T.MeshBasicMaterial({ color: '#ffd21f' }), 0, .29, 0, Math.PI / 2); rim.castShadow = false;
  for (const r of [4.35, 4.75]) { const t = add(sc, new T.TorusGeometry(r, .035, 8, 100), M.steel, 0, .05, 0, Math.PI / 2); t.castShadow = false; }

  /* our film camera, riding the dolly track */
  const rig = new T.Group(), reels = []; sc.add(rig);
  {
    const b = new T.Group(); b.position.y = 1.55; rig.add(b);
    add(b, box(.42, .5, .85), M.dark); add(b, box(.44, .1, .87), M.yellow, 0, -.08);
    add(b, cyl(.15, .17, .36), M.steel, 0, .02, .58, Math.PI / 2); add(b, box(.42, .34, .1), M.dark, 0, .02, .8); add(b, new T.CircleGeometry(.13, 24), M.glass, 0, .02, .86);
    for (const z of [-.24, .3]) { const w = new T.Group(); w.position.set(0, .52, z); b.add(w); add(w, cyl(.27, .27, .14), M.dark, 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) add(w, cyl(.065, .065, .16, 14), M.yellow, 0, Math.sin(i * 1.257) * .16, Math.cos(i * 1.257) * .16, 0, 0, Math.PI / 2); reels.push(w); }
    for (let i = 0; i < 3; i++) { const a = i * 2.094, l = add(rig, cyl(.03, .035, 1.35, 10), M.steel, Math.sin(a) * .24, .7, Math.cos(a) * .24); l.rotation.set(-Math.cos(a) * .35, 0, Math.sin(a) * .35); }
    add(rig, box(.9, .08, .9), M.dark, 0, .1);
  }
  /* studio lamps */
  const lamps = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * 4.3, 0, -3.4); add(l, cyl(.04, .04, 3.2, 10), M.dark, 0, 1.6); const h = new T.Group(); h.position.y = 3.3; h.rotation.set(.25, -s * .75, 0); add(h, box(1.5, 1.05, .22), M.dark); const f = add(h, new T.PlaneGeometry(1.36, .92), new T.MeshBasicMaterial({ color: '#fff' }), 0, 0, .12); f.castShadow = false; l.add(h); sc.add(l); return f.material; });

  const amb = new T.HemisphereLight('#ffe9d6', '#4a0c22', .5), key = new T.SpotLight('#fff', 2, 30, .55, .6, 1), side = new T.PointLight('#fff', 1, 16, 1.6), back = new T.PointLight('#fff', 1, 16, 1.6);
  key.position.set(-3.6, 7.5, 5); key.target.position.set(0, .8, 0); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 512 : 1024); key.shadow.bias = -.0006; key.shadow.radius = 4;
  side.position.set(4.4, 2.6, 2.6); back.position.set(-2.5, 3.2, -4); sc.add(amb, key, key.target, side, back);
  const MOOD = {
    Golden: { wall: '#b3452a', floor: '#8a2526', key: '#ffd09a', side: '#ff8a3c', back: '#ffd21f', k: 2.3, s: 1.4, b: 2 },
    Neon: { wall: '#3b1263', floor: '#32104d', key: '#d7c2ff', side: '#ff2f7d', back: '#19d3e8', k: 1.1, s: 4.6, b: 4.6 },
    Studio: { wall: '#a8123a', floor: '#8c1034', key: '#ffffff', side: '#ffe3d2', back: '#ffffff', k: 2.2, s: 1.1, b: 1.2 },
  };
  let mood = MOOD[st.light];
  const col = {}, lerpC = (c, to, k) => c.lerp(col[to] || (col[to] = new T.Color(to)), k);
  function lights(k) { lerpC(wall.material.color, mood.wall, k); lerpC(sc.fog.color, mood.wall, k); lerpC(floor.material.color, mood.floor, k); lerpC(key.color, mood.key, k); lerpC(side.color, mood.side, k); lerpC(back.color, mood.back, k); key.intensity += (mood.k - key.intensity) * k; side.intensity += (mood.s - side.intensity) * k; back.intensity += (mood.b - back.intensity) * k; lerpC(lamps[0].color, mood.back, k); lerpC(lamps[1].color, mood.side, k); }

  /* the six subjects, each standing on the disc at y = 0 */
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const MAKE = {
    Jewellery(g) {
      add(g, cyl(.95, 1.05, .34, 64), mat('#5b0b2a', { roughness: .85 }), 0, .17); add(g, new T.TorusGeometry(.96, .03, 10, 64), M.gold, 0, .34, 0, Math.PI / 2);
      const r = new T.Group(); r.position.y = 1.02; g.add(r);
      add(r, new T.TorusGeometry(.66, .095, 24, 90), M.gold);
      add(r, cyl(.22, .1, .2, 24), M.gold, 0, .74);
      const gem = new T.MeshPhysicalMaterial({ color: '#dff4ff', metalness: .15, roughness: 0, envMapIntensity: 2.6, flatShading: true, clearcoat: 1, emissive: '#5fb7e6', emissiveIntensity: .12 });
      const d = add(r, lathe([[0, 0], [.4, .4], [.42, .44], [.25, .6], [0, .6]], 10), gem, 0, .72);
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; add(r, cyl(.025, .03, .42, 8), M.gold, Math.sin(a) * .3, 1, Math.cos(a) * .3, Math.cos(a) * .5, 0, -Math.sin(a) * .5); }
      for (let i = -3; i < 4; i++) if (i) add(r, new T.OctahedronGeometry(.075), gem, Math.sin(i * .24) * .72, Math.cos(i * .24) * .72, 0);
      return t => { d.rotation.y = t * .5; r.position.y = 1.02 + Math.sin(t * 1.4) * .03; };
    },
    Food(g) {
      const leaf = add(g, new T.SphereGeometry(1, 40, 12), M.green, 0, .04, 0); leaf.scale.set(1.9, .04, .95); add(g, box(3.4, .02, .05), mat('#7fbf55'), 0, .085);
      add(g, lathe([[0, 0], [.55, 0], [.6, .05], [.66, .4], [.74, .44], [.7, .46], [.6, .42], [.5, .08], [0, .08]]), M.brass, -.35, .08);
      add(g, lathe([[0, 0], [.34, 0], [.36, .04], [.42, 1.12], [.52, 1.18], [.5, 1.21], [.38, 1.14], [0, 1.12]]), M.brass, -.35, .17);
      const f = mat('#f3d6a6', { roughness: .95 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * .34; add(g, new T.SphereGeometry(.07 + (i % 4) * .015, 12, 8), f, -.35 + Math.cos(a) * r, 1.33, Math.sin(a) * r); }
      const v = mat('#b5651d', { roughness: .95 }); [[.75, .22, .25, 0], [1.15, .22, -.2, .2], [.9, .5, .02, .25]].forEach(p => { const d = add(g, new T.TorusGeometry(.25, .15, 14, 30), v, p[0], p[1], p[2], Math.PI / 2 + p[3]); d.scale.z = .85; });
      const s = Array.from({ length: 7 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, opacity: 0, depthWrite: false, color: '#fff3e2' })); g.add(p); return p; });
      return t => s.forEach((p, i) => { const k = (t * .28 + i / 7) % 1; p.position.set(-.35 + Math.sin(k * 5 + i) * .14, 1.45 + k * 1.3, 0); p.scale.setScalar(.35 + k * .7); p.material.opacity = Math.sin(k * Math.PI) * .3; });
    },
    Cars(g) {
      const paint = new T.MeshPhysicalMaterial({ color: '#d0102f', metalness: .35, roughness: .25, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.2 });
      const c = new T.Group(); c.scale.setScalar(1.12); g.add(c);
      add(c, extrude([[-1.65, .32], [-1.68, .62], [-1.6, .84, -1.3, .86], [-.7, .9], [.55, .88], [1.35, .78, 1.6, .6], [1.66, .32]], 1.14, .07), paint);
      add(c, extrude([[-1.15, .88], [-.78, 1.24, -.5, 1.29], [.12, 1.29], [.4, 1.24, .82, .88]], .84, .07), M.glass);
      add(c, extrude([[-.72, 1.27], [-.5, 1.33], [.1, 1.33], [.26, 1.27]], .82, .05), paint);
      add(c, box(2.2, .06, 1.32), M.dark, 0, .33);
      const W = []; for (const x of [-1.02, 1.02]) for (const z of [-.6, .6]) { const w = new T.Group(); w.position.set(x, .31, z); c.add(w); add(w, cyl(.33, .33, .24, 36), M.rubber, 0, 0, 0, Math.PI / 2); add(w, cyl(.21, .21, .26, 24), M.steel, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) add(w, box(.05, .36, .27), M.dark, 0, 0, 0, 0, 0, i * .628); W.push(w); }
      for (const z of [-.42, .42]) { add(c, box(.06, .1, .28), M.glow, 1.6, .62, z); add(c, box(.06, .09, .3), new T.MeshBasicMaterial({ color: '#ff2a3c' }), -1.74, .68, z); add(c, box(.16, .1, .08), paint, .5, .98, z * 1.45); }
      return (t, dt, film) => W.forEach(w => { w.rotation.z -= dt * (film ? 7 : 1.2); });
    },
    Homes(g) {
      const h = new T.Group(); h.position.set(-.1, 0, 0); g.add(h);
      add(h, box(3.5, .08, 2.6), M.green, .1, .04); add(h, box(1.1, .04, .7), new T.MeshStandardMaterial({ color: '#22b8d6', roughness: .05, metalness: .3, envMapIntensity: 1.5 }), 1.1, .09, .85); add(h, box(1.24, .03, .84), M.white, 1.1, .075, .85);
      add(h, box(2, .92, 1.3), M.white, -.35, .54, -.15); add(h, box(2.15, .07, 1.5), M.dark, -.35, 1.03, -.12);
      add(h, box(1.7, .8, 1.35), M.red, .3, 1.46, -.05); add(h, box(1.95, .07, 1.65), M.white, .3, 1.89, .02); add(h, box(.09, .95, .09), M.dark, 1.08, .55, .5);
      add(h, box(.82, .58, .04), M.glow, -.62, .54, .5); add(h, box(1.2, .5, .04), M.glow, .3, 1.48, .64); add(h, box(.34, .7, .05), mat('#7d3a18'), .22, .43, .51);
      for (const x of [-.1, .3, .7]) add(h, box(.035, .5, .06), M.dark, x, 1.48, .65);
      add(h, box(1.5, .2, .03), M.glass, .3, 1.16, .82);
      [[-1.45, .9, .55], [1.55, -.6, .7], [-1.5, -.8, .8]].forEach(([x, z, s]) => { add(h, cyl(.04, .05, .5 * s), mat('#5b3018'), x, .3 * s, z); add(h, new T.IcosahedronGeometry(.36 * s, 1), M.green, x, .8 * s, z); });
    },
    Fashion(g) {
      add(g, cyl(.5, .58, .1, 48), M.dark, 0, .05);
      const silk = new T.MeshPhysicalMaterial({ color: '#c4105c', roughness: .38, metalness: .15, clearcoat: .4, side: T.DoubleSide, envMapIntensity: 1 });
      const pts = [[.98, .12], [.92, .3], [.74, .7], [.52, 1.1], [.33, 1.42], [.27, 1.52], [.33, 1.68], [.43, 1.88], [.43, 1.98], [.36, 2.14], [.2, 2.26], [.12, 2.32]], geo = lathe(pts, 160), a = geo.attributes.position;
      for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i), z = a.getZ(i), k = Math.max(0, (1.45 - y) / 1.3), s = (1 + Math.sin(Math.atan2(z, x) * 16) * .075 * k); a.setXYZ(i, x * s, y, z * s * (y > 1.45 ? .72 : .72 + k * .28)); } geo.computeVertexNormals();
      const d = new T.Group(); g.add(d); add(d, geo, silk);
      const hem = add(d, new T.TorusGeometry(.97, .045, 10, 90), M.gold, 0, .2, 0, Math.PI / 2); hem.scale.set(1, 1, 1);
      const belt = add(d, new T.TorusGeometry(.275, .035, 10, 60), M.gold, 0, 1.52, 0, Math.PI / 2); belt.scale.y = .74;
      const neck = add(d, new T.TorusGeometry(.25, .03, 10, 60), M.gold, 0, 2.14, .06, Math.PI / 2 - .35); neck.scale.y = .8; add(d, new T.OctahedronGeometry(.07), M.gold, 0, 2.02, .32);
      add(d, cyl(.1, .12, .22), mat('#e9c7a6'), 0, 2.4); add(d, new T.SphereGeometry(.09, 20, 12), M.gold, 0, 2.54);
      const sash = new T.CatmullRomCurve3([V(-.36, 2.12, .02), V(-.1, 1.92, .34), V(.26, 1.62, .27), V(.4, 1.4, -.05), V(.72, .8, -.45), V(1.1, .16, -.6)]); add(d, new T.TubeGeometry(sash, 60, .075, 10), M.yellow).scale.set(1, 1, 1);
      return t => { d.rotation.y = Math.sin(t * .6) * .35; };
    },
    Shop(g) {
      add(g, box(2.9, 1.7, 1.3), M.white, 0, .85, -.35); add(g, box(3.06, .1, 1.46), M.dark, 0, 1.74, -.35); add(g, box(3.1, .1, 1.9), mat('#a8707d'), 0, .05, -.1);
      add(g, box(1.55, .85, .05), M.glow, -.52, .75, .31); add(g, box(.62, 1.25, .06), M.red, .92, .72, .31); add(g, new T.SphereGeometry(.045, 12, 8), M.gold, .7, .7, .37);
      for (let i = 0; i < 9; i++) add(g, box(.32, .05, .78), i % 2 ? M.white : M.red, -1.28 + i * .32, 1.42, .64, .42);
      const cols = [M.yellow, M.red, M.brass, M.green, M.yellow]; for (let i = 0; i < 5; i++) add(g, i % 2 ? cyl(.1, .13, .3, 20) : box(.2, .24 + i * .03, .16), cols[i], -1.15 + i * .31, .5, .42); add(g, box(1.6, .06, .3), mat('#7d3a18'), -.52, .34, .42);
      for (const x of [-1.6, 1.55]) { add(g, cyl(.16, .12, .26, 20), M.red, x, .13, .7); add(g, new T.IcosahedronGeometry(.25, 1), M.green, x, .44, .7); }
    },
  };
  const holder = new T.Group(); holder.position.y = .3; sc.add(holder); let cur, tick, pop = 0; const cache = {};
  function setSubject(fx) {
    if (cur) holder.remove(cur); if (!cache[st.subject]) { const g = new T.Group(); cache[st.subject] = { g, tick: MAKE[st.subject](g) }; }
    ({ g: cur, tick } = cache[st.subject]); holder.add(cur); pop = calm ? 1 : 0; if (fx) burst(V(0, 1.3, 0), 90, 3.4);
  }

  /* the business name, built as a thick 3D sign */
  const sign = new T.Group(), SW = 5.6, SH = 2.1; sc.add(sign);
  const cF = document.createElement('canvas'), cB = document.createElement('canvas'); for (const c of [cF, cB]) { c.width = 1024; c.height = 384; }
  const tF = new T.CanvasTexture(cF), tB = new T.CanvasTexture(cB); tF.encoding = T.sRGBEncoding; tF.anisotropy = 4;
  const face = new T.MeshBasicMaterial({ map: tF, alphaTest: .5, fog: false }), deep = new T.MeshStandardMaterial({ map: tB, alphaTest: .5, roughness: .4, side: T.DoubleSide, color: '#8e1238' });
  { const q = new T.PlaneGeometry(SW, SH); for (let i = 0; i < 14; i++) { const m = new T.Mesh(q, i === 13 ? face : deep); m.position.z = i * .019; sign.add(m); } }
  let two = false;
  function setSign() {
    const s = (st.name.trim() || 'Your Brand').slice(0, 28), latin = /^[\x00-\x7f]*$/.test(s), txt = latin ? s.toUpperCase() : s, w = txt.split(/\s+/); let lines = [txt];
    if (txt.length > 11 && w.length > 1) { let best = 1, bd = 99; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } } lines = [w.slice(0, best).join(' '), w.slice(best).join(' ')]; } two = lines.length > 1;
    [[cF, 1], [cB, 0]].forEach(([c, front]) => {
      const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 384); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
      let z = lines.length > 1 ? 176 : 270; const font = () => x.font = latin ? `${z}px Anton, Impact, sans-serif` : `800 ${z}px "Mukta Malar", sans-serif`; font(); while (z > 40 && Math.max(...lines.map(l => x.measureText(l).width)) > 970) { z -= 6; font(); }
      lines.forEach((l, i) => { const y = lines.length > 1 ? 178 + i * 184 : 210 + z * .36; if (front) { const gr = x.createLinearGradient(0, y - z * .9, 0, y); gr.addColorStop(0, '#fff4b0'); gr.addColorStop(.5, '#ffd21f'); gr.addColorStop(1, '#ff9d1c'); x.fillStyle = gr; } else { x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 9; x.strokeText(l, 512, y); } x.fillText(l, 512, y); });
    });
    tF.needsUpdate = tB.needsUpdate = true;
  }

  /* sparks and floating dust */
  const NS = small ? 260 : 460, sp = new Float32Array(NS * 3).fill(-50), sv = new Float32Array(NS * 3), sl = new Float32Array(NS); let si = 0;
  const cloud = (arr, size, op) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(arr, 3)); const p = new T.Points(q, new T.PointsMaterial({ map: puff, size, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, color: '#ffd98a' })); p.frustumCulled = false; sc.add(p); return p; };
  const sparks = cloud(sp, .15, 1), dA = new Float32Array(150 * 3).map((_, i) => i % 3 === 1 ? Math.random() * 5 : (Math.random() - .5) * 11), dust = cloud(dA, .05, .7);
  function burst(p, n, v) { for (let k = 0; k < n; k++) { const i = si++ % NS, a = Math.random() * 6.283, u = Math.random() * 1.6 - .3, s = v * (.4 + Math.random()); sp.set([p.x, p.y, p.z], i * 3); sv.set([Math.cos(a) * s, u * s + 1.6, Math.sin(a) * s], i * 3); sl[i] = 1.6 + Math.random(); } }

  /* turning the set by hand */
  let ang = .35, hgt = 2.2, vel = 0, drag = null, moved = 0, turned = 0, idle = 0;
  const cv = $('gl');
  cv.onpointerdown = e => { drag = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); turned += Math.abs(dx); vel = -dx * .006; ang += vel; if (e.pointerType === 'mouse') hgt = Math.min(5.5, Math.max(.7, hgt + dy * .012)); idle = 0; if (turned > 160) done('spin'); };
  cv.onpointerup = cv.onpointercancel = e => { if (drag && moved < 8 && e.type === 'pointerup') { burst(V(0, 1.5, 0), 70, 3); pop = calm ? 1 : .35; } drag = null; };
  cv.onkeydown = e => { const k = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (k) { ang += k; e.preventDefault(); done('spin'); } };

  /* framing */
  let W = 1, H = 1, far = 1;
  function fit() {
    const b = stage.getBoundingClientRect(); if (!b.width || !b.height) return; W = b.width; H = b.height; ren.setPixelRatio(tier > 1 ? .8 : tier ? 1 : Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75)); ren.setSize(W, H, false);
    cam.aspect = W / H; far = Math.max(1, 1.3 / cam.aspect);
    if (!film && innerWidth > 1120) { cam.setViewOffset(W, H, -W * .2, 0, W, H); far = Math.max(1, 1.9 / cam.aspect); } else cam.clearViewOffset();
    cam.updateProjectionMatrix(); if (!looping) frame(performance.now());
  }

  /* the ad itself: three shots, nine seconds */
  let film = null, ended = false, cutAt = 0;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x), backOut = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
  const polar = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);
  function shot(t) {
    const wide = Math.max(1, 1.3 / cam.aspect), far = Math.pow(wide, .3), lens = (deg, k) => 2 * Math.atan(Math.tan(deg * Math.PI / 360) * k) * 180 / Math.PI, w = Math.pow(wide, .7), drop = wide > 1.6 ? 1.5 : 0;
    if (t < 2.4) { const k = t / 2.4; return [polar(-.95 + k * .75, ({ Cars: 4.7, Homes: 4.8, Shop: 4.8, Fashion: 4.3, Food: 3.8 }[st.subject] || 3.5) * Math.sqrt(far), 1.15 + k * .5), V(0, 1.35, 0), lens(32, Math.pow(wide, .35))]; }
    if (t < 5.6) {
      const k = (t - 2.4) / 3.2;
      if (st.move === 'Orbit') return [polar(-2.3 + ease(k) * 3.9, 5.4 * far, 1.5 + k * .8), V(0, 1.25, 0), lens(36, w)];
      if (st.move === 'Crash zoom') { const z = Math.pow(k, 3.2); return [polar(.7 - k * .35, (11.5 - z * 7.7) * Math.sqrt(far), 2.6 - z * 1), V(0, 1.35, 0), lens(58 - z * 26, Math.pow(wide, .4))]; }
      return [polar(1.8 - ease(k) * 2, (2.2 + ease(k) * 3.8) * far, 8 - ease(k) * 6.6), V(0, 1.1, 0), lens(42, w)];
    }
    const k = clamp((t - 5.6) / 3.4), e = 1 - Math.pow(1 - k, 3), d = Math.max(0, t - 9);
    return [polar(-.32 + e * .32 + Math.sin(d * .3) * .22, (11.2 - e * 2.1) * far, .8 + e * 1.1), V(0, 2 - drop * e, 0), lens(35, w)];
  }
  const cuts = [2.4, 5.6];

  let slow = 0, seenF = 0, tier = 0;
  function tune(ms) { if (tier > 1 || ms > 400) return; seenF++; slow += ms; if (seenF < 45) return; const avg = slow / seenF; seenF = slow = 0; if (avg < 30) return; tier++; if (tier === 1) fit(); else { key.castShadow = false; ren.setPixelRatio(.8); ren.setSize(W, H, false); } }
  let last = performance.now(), looping = false, clock = 0, vis = true;
  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; clock += dt; lights(calm ? 1 : 1 - Math.pow(.02, dt));
    pop = Math.min(1, pop + dt * 1.8); cur.scale.setScalar(Math.max(.001, backOut(pop))); tick?.(clock, dt, !!film);
    const lift = two && /Jewellery|Fashion/.test(st.subject) ? .5 : 0; let signY = 3.25 + lift, signS = 1;
    if (film) {
      const t = film.t = Math.max(0, (now - film.t0) / 1000), [p, l, f] = shot(t); cam.position.copy(p); cam.lookAt(l); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
      if (cuts[cutAt] && t > cuts[cutAt] - .12) { cutAt++; if (!calm) shutter(.75, 0, 110).then(() => film && shutter(0, 1, 260)); }
      const k = clamp((t - 5.75) / .9); signS = k ? 1 : .001; signY = -1.2 + backOut(k) * (4.45 + lift);
      if (t > 6.3 && !film.hit) { film.hit = 1; burst(V(-1.6, 2.6, -.6), 150, 4.4); burst(V(1.6, 2.6, -.6), 150, 4.4); }
      if (t > 7.4 && film.hit === 1) { film.hit = 2; burst(V(0, 3.4, -.6), 120, 5); }
      $('time').textContent = '00:0' + Math.floor(Math.min(9, t)); if (t > 9 && !ended) { ended = true; wrap(); }
    } else {
      idle += dt; if (!drag) { ang += vel; vel *= Math.pow(.02, dt); if (!calm && idle > 1.2) ang += dt * .13; }
      cam.position.copy(polar(ang, 10.4 * far, hgt + .6)); cam.lookAt(0, 1.9, 0); if (cam.fov !== 35) { cam.fov = 35; cam.updateProjectionMatrix(); }
    }
    sign.position.set(0, signY, -.9); sign.scale.setScalar(signS); sign.rotation.y = 0;
    if (!film) { sign.position.set(-Math.sin(ang) * .9, signY + Math.sin(clock) * .05, -Math.cos(ang) * .9); sign.rotation.y = ang; }
    rig.visible = !film; const ra = ang + .82; rig.position.copy(polar(ra, 4.55, 0)); rig.rotation.y = ra + Math.PI; reels.forEach(r => { r.rotation.x += dt * 2; });
    let any = false; for (let i = 0; i < NS; i++) if (sl[i] > 0) { any = true; sl[i] -= dt; sv[i * 3 + 1] -= dt * 6; for (let a = 0; a < 3; a++) sp[i * 3 + a] += sv[i * 3 + a] * dt; if (sp[i * 3 + 1] < .05) { sp[i * 3 + 1] = .05; sv[i * 3 + 1] *= -.4; } if (sl[i] <= 0) sp[i * 3 + 1] = -50; } sparks.visible = any; if (any) sparks.geometry.attributes.position.needsUpdate = true;
    dust.rotation.y = clock * .03; ren.render(sc, cam);
  }
  function loop(now) { if (!looping) return; tune(now - last); frame(now); requestAnimationFrame(loop); }
  function run() { const on = (vis || !!film) && !document.hidden; if (on && !looping) { looping = true; last = performance.now(); requestAnimationFrame(loop); } else if (!on) looping = false; }
  const seen = new IntersectionObserver(e => { vis = e[0].isIntersecting; run(); }); seen.observe(stage); document.addEventListener('visibilitychange', run);

  /* action, end card, close */
  let busy = false, token = 0;
  async function action() {
    if (busy) return; busy = true; const me = ++token; audio(); document.body.classList.add('filming'); hero.classList.add('film'); $('endcard').hidden = true; $('clapname').textContent = st.name.trim() || 'Your Brand'; $('clapinfo').textContent = `${st.light} light, ${st.move.toLowerCase()}`;
    film = { t0: performance.now() + 1e7, t: 0 }; ended = false; cutAt = 0; fit(); $('stop').focus({ preventScroll: true });
    $('board').classList.add('in'); await wait(calm ? 200 : 750); if (me !== token) return; $('board').classList.add('shut'); clapSound(); await wait(330); if (me !== token) return;
    $('board').classList.remove('in', 'shut'); score(); film = { t0: performance.now(), t: 0 }; shutter(0, 1, 420); run();
  }
  function wrap() { $('endname').textContent = st.name.trim() || 'your brand'; $('endcard').hidden = false; busy = false; done('film'); $('real').focus({ preventScroll: true }); }
  function close() { token++; stopScore(); film = null; ended = false; busy = false; $('board').classList.remove('in', 'shut'); $('endcard').hidden = true; hero.classList.remove('film'); document.body.classList.remove('filming'); ang = .2; vel = 0; if ($('iris').style.display !== 'none') shutter(.6, 1, 200); fit(); run(); $('action').focus({ preventScroll: true }); }
  $('action').onclick = action; $('again').onclick = () => { busy = false; action(); }; $('stop').onclick = close; $('edit').onclick = close; $('real').onclick = () => { close(); draw(); $('talk').scrollIntoView(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && film) close(); }); $('bname').onkeydown = e => { if (e.key === 'Enter') action(); };

  api = { subject: setSubject, light: () => { mood = MOOD[st.light]; }, sign: setSign, peek: () => { vel = .09; idle = 0; } };
  setSign(); setSubject(); lights(1);
  const sized = new ResizeObserver(fit); sized.observe(stage); fit(); run();
  document.fonts?.load('100px Anton').then(setSign).catch(() => { }); document.fonts?.load('800 100px "Mukta Malar"', 'அ').then(setSign).catch(() => { });
  stage.classList.add('ready');
}
try { if (!window.THREE) throw 0; start(); } catch (e) { console.warn('3D is not available', e); stage.classList.add('flat'); $('action').onclick = () => $('talk').scrollIntoView(); $('action').textContent = 'Tell us your idea'; }

/* keep the visitor's choices if the page updates while open */
const hot = window.claude?.hot; hot?.snapshot?.(() => st);
hot?.ready?.(d => { if (d?.roll) { st = { ...st, ...d }; $('bname').value = st.name; paintPicks(); drawRoll(); draw(); api?.sign(); api?.subject(); api?.light(); } });
if (calm) iris(1); else shutter(.02, 1, 1000);
}
