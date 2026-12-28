// Cenário 3D. Estádios, torcida, jogadores articulados, bola, rede, câmera e replay.
const Scene = (() => {
  const T = THREE, C = Core, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, PI = Math.PI;
  let ren, sc, cam, sun, rim, hemi, stad, pm, ballM, kicker, keeper, wallG, aimM, readM, dots, trail, net, parts, mark, blades, led, W = 1, H = 1, tick = 0, shake = 0;
  const U = { uT: { value: 0 }, uJ: { value: 0 } };
  const V = (x, y, z) => new T.Vector3(x, y, z), col = c => new T.Color(c).convertSRGBToLinear();
  const rnd = (a, b) => a + Math.random() * (b - a);
  // Contorno de luz: a borda dos corpos pega a cor do refletor
  const uR = { value: new T.Color(0, 0, 0) }, borda = s => { s.uniforms.uR = uR; s.fragmentShader = 'uniform vec3 uR;\n' + s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight', 'float fz=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.); outgoingLight+=uR*(diffuseColor.rgb*.7+.12)*fz*fz*fz*(.55+.45*normal.y);\n gl_FragColor = vec4( outgoingLight'); };
  const std = (c, o = {}) => { const m = new T.MeshStandardMaterial({ color: col(c), roughness: .78, metalness: 0, envMapIntensity: .55, ...o }); m.onBeforeCompile = borda; return m; };
  const lam = (c, o = {}) => new T.MeshLambertMaterial({ color: col(c), ...o }), bas = (c, o = {}) => new T.MeshBasicMaterial({ color: col(c), ...o });
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (w, h, f, rep) => { const t = new T.CanvasTexture(canvas(w, h, f)); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
  const mesh = (g, m, p, sh = true) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = sh; return o; };
  function free(o) { o.traverse(m => { if (m.skeleton) m.skeleton.dispose(); if (m.geometry && !m.geometry.keep) m.geometry.dispose(); [].concat(m.material || []).forEach(q => { q.map && q.map.dispose(); q.dispose(); }); }); o.parent && o.parent.remove(o); }
  const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
  const SKIN = ['#f6cba6', '#e3a981', '#c08055', '#96603b', '#6d4229', '#472a1b'], FONT = '"Barlow Condensed",Impact,sans-serif';
  const G = {}, geo = (k, f) => { if (!G[k]) { G[k] = f(); G[k].keep = true; } return G[k]; };
  const lathe = (pts, n = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
  const byHeight = (g, h) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, C.clamp((p.getY(i) + .055) / (h + .055), 0, 1)); return g; };

  // ---------- Jogadores ----------
  function shirt(g, w, h, t, o) { // frente em u=0, costas em u=0,5
    g.fillStyle = t.c1; g.fillRect(0, 0, w, h); g.fillStyle = t.c2;
    if (t.cam === 'listras') for (let i = 0; i < 16; i += 2) g.fillRect((i + .5) * w / 16, 0, w / 16, h);
    if (t.cam === 'faixas') for (let i = 1; i < 8; i += 2) g.fillRect(0, i * h / 8, w, h / 8);
    if (t.cam === 'metade') g.fillRect(0, 0, w / 2, h);
    if (t.cam === 'diagonal') for (const x of [-.5, 0, .5, 1]) { g.beginPath(); g.moveTo((x - .15) * w, 0); g.lineTo((x - .04) * w, 0); g.lineTo((x + .17) * w, h); g.lineTo((x + .06) * w, h); g.fill(); }
    if (t.cam === 'tri') { for (let i = 0; i < 16; i += 2) { g.fillStyle = t.c3; g.fillRect((i + .36) * w / 16, 0, w / 16 * 1.28, h); g.fillStyle = t.c2; g.fillRect((i + .5) * w / 16, 0, w / 16, h); } }
    if (t.cam === 'peito') { g.fillRect(0, h * .36, w, h * .085); g.fillStyle = t.c3; g.fillRect(0, h * .475, w, h * .085); g.fillStyle = t.c2; }
    if (t.cam === 'faixa') for (const x of [0, .5, 1]) { g.beginPath(); g.moveTo((x - .2) * w, 0); g.lineTo((x - .11) * w, 0); g.lineTo((x + .2) * w, h); g.lineTo((x + .11) * w, h); g.fill(); }
    g.fillRect(0, 0, w, h * .1); g.fillRect(0, h * .955, w, h * .045);
    for (let i = 0; i < 46; i++) { const x = Math.random() * w, y = rnd(.35, 1) * h, d = i % 2; g.strokeStyle = d ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; g.lineWidth = rnd(4, 13); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd(-30, 30), y + rnd(10, 50), x + rnd(-60, 60), y + rnd(30, 110)); g.stroke(); }
    for (const x of [.25, .75]) { const k = g.createLinearGradient((x - .08) * w, 0, (x + .08) * w, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(.5, 'rgba(0,0,0,.26)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect((x - .08) * w, 0, .16 * w, h); }
    const ink = lum(t.c1) > .5 ? '#101c22' : '#ffffff', edge = ink === '#ffffff' ? '#101c22' : '#ffffff'; g.textAlign = 'center'; g.lineJoin = 'round';
    const txt = (s, x, y, px, max) => { g.font = `800 ${px}px ${FONT}`; g.lineWidth = px * .14; g.strokeStyle = edge; g.fillStyle = ink; g.strokeText(s, x, y, max); g.fillText(s, x, y, max); };
    if (o.nome) txt(o.nome.toUpperCase(), w / 2, h * .385, h * .12, w * .26); txt(String(o.num), w / 2, h * .85, h * .45, w * .26);
    for (const x of [0, w]) txt(String(o.num), x + w * .045, h * .62, h * .16, w * .1);
    if (o.esc !== undefined) for (const x of [0, w]) { const e = escudo(o.esc), k = h * .17 / 58; g.save(); g.translate(x - w * .052 - 25 * k, h * .33); g.scale(k, k); const base = new Path2D(e.base); g.save(); g.clip(base); g.fillStyle = e.fundo; g.fillRect(0, 0, 50, 60); for (const p of e.pecas) { g.fillStyle = p.c; g.fill(new Path2D(p.d)); } if (e.icone) { g.save(); g.translate(14.2, 10); g.scale(.9, .9); g.fillStyle = e.icone.c; g.fill(new Path2D(e.icone.d), 'evenodd'); g.restore(); } g.restore(); g.lineWidth = 5; g.strokeStyle = e.aro || edge; g.stroke(base); g.fillStyle = e.sigla.c; g.font = `800 ${e.sigla.s}px ${FONT}`; g.fillText(o.esc.sigla, 25, e.sigla.y); g.restore(); }
  }
  function face(g, w, h, skin, hair, bald) { // rosto pintado; o centro fica em u=0,25
    g.fillStyle = skin; g.fillRect(0, 0, w, h); const cx = w * .25, ey = h * .475;
    const sh = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    sh(cx, h * .72, w * .1, h * .1, 'rgba(40,15,5,.1)'); for (const s of [-1, 1]) {
      sh(cx + s * w * .05, ey, w * .034, h * .05, 'rgba(60,20,10,.16)'); sh(cx + s * w * .049, ey, w * .023, h * .026, '#fbfaf6'); sh(cx + s * w * .047, ey, w * .0115, h * .024, '#2b1a10'); sh(cx + s * w * .044, ey - h * .008, w * .003, h * .006, '#fff');
      g.strokeStyle = 'rgba(30,14,8,.9)'; g.lineWidth = h * .009; g.beginPath(); g.ellipse(cx + s * w * .049, ey + h * .004, w * .025, h * .032, 0, PI * 1.08, PI * 1.92); g.stroke();
      g.strokeStyle = bald ? '#1c130e' : hair; g.lineWidth = h * .021; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + s * w * .024, ey - h * .062); g.quadraticCurveTo(cx + s * w * .05, ey - h * .09, cx + s * w * .077, ey - h * .056); g.stroke(); }
    g.strokeStyle = 'rgba(95,30,25,.85)'; g.lineWidth = h * .013; g.beginPath(); g.moveTo(cx - w * .034, h * .675); g.quadraticCurveTo(cx, h * .695, cx + w * .034, h * .672); g.stroke(); sh(cx, h * .7, w * .024, h * .012, 'rgba(160,60,50,.35)');
  }
  // Braço ou perna inteiros numa malha só, que dobra na junta sem emenda
  const limb = (k, pts, j, w) => geo(k, () => { const c = new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0))).getPoints(34).map(p => [Math.max(.001, p.x), p.y]), g = lathe(c, 20), p = g.attributes.position, I = [], Wt = []; for (let i = 0; i < p.count; i++) { const a = C.clamp((j + w - p.getY(i)) / (2 * w), 0, 1), q = a * a * (3 - 2 * a); I.push(0, 1, 0, 0); Wt.push(1 - q, q, 0, 0); } g.setAttribute('skinIndex', new T.Uint16BufferAttribute(I, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(Wt, 4)); return g; });
  function skinLimb(parent, g, m, pos, a, b) { m.skinning = true; const s = new T.SkinnedMesh(g, m); s.position.copy(pos); s.castShadow = true; s.receiveShadow = true; s.frustumCulled = false; parent.add(s); let r = parent; while (r.parent) r = r.parent; r.updateMatrixWorld(true); s.bind(new T.Skeleton([a, b])); return s; }
  let folds; const foldMap = () => folds = folds || (() => { const t = tex(512, 512, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 150; i++) { const x = Math.random() * 512, y = Math.random() * 512, d = Math.random() < .5, l = rnd(40, 150); g.lineCap = 'round'; for (let w = 22; w > 2; w -= 5) { g.strokeStyle = d ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * .3, y + l * .7, x + l * rnd(-.2, .8), y + l); g.stroke(); } } }, [1, 1]); t.encoding = T.LinearEncoding; return t; })();
  function player(t, o = {}) {
    const root = new T.Group(), hip = new T.Group(), body = new T.Group(); root.add(hip); hip.add(body); hip.position.y = .93; // hip = quadril e pernas; body = tronco, que gira por cima
    const gk = o.gk, kit = gk ? { cam: 'lisa', c1: t.gol, c2: '#101c22' } : t, sk = SKIN[o.pele ?? 2], hc = o.cabc || '#1c130e', cab = o.cab ?? 0;
    const skin = std(sk, { roughness: .58 }), top = std('#ffffff', { map: tex(1024, 512, (g, w, h) => shirt(g, w, h, kit, { nome: o.nome, num: o.num ?? 1, esc: t })), side: 2, bumpMap: foldMap(), bumpScale: .012 });
    const slv = std(kit.cam === 'lisa' ? kit.c1 : kit.c2, { side: 2 }), cuff = std(kit.cam === 'lisa' ? kit.c2 : kit.c1), sho = std(gk ? '#101c22' : t.cal, { side: 2, bumpMap: foldMap(), bumpScale: .01 }), soc = std(gk ? kit.c1 : t.meia), stripe = std(gk ? '#ffffff' : t.c2), boot = std(gk ? '#f4f4f2' : t.bola, { roughness: .32 }), sole = std('#15181a'), hair = std(hc, { roughness: .95 });
    const add = (p, g, m, pos, sc3, rot) => { const q = mesh(g, m, pos); sc3 && q.scale.set(...sc3); rot && q.rotation.set(...rot); p.add(q); return q; };
    const ball = (k, r) => geo('s' + r, () => new T.SphereGeometry(r, 16, 12));
    add(body, geo('torso', () => byHeight(lathe([[.01, -.055], [.18, -.055], [.18, 0], [.172, .12], [.188, .26], [.206, .38], [.2, .45], [.165, .51], [.1, .545], [.068, .56]], 32), .56)), top, null, [1, 1, .68]);
    add(body, geo('col', () => new T.TorusGeometry(.072, .013, 8, 24)), cuff, [0, .555, .004], [1, .9, 1], [PI / 2 - .12, 0, 0]);
    add(hip, geo('hips', () => lathe([[0, -.13], [.15, -.12], [.19, -.04], [.183, .05], [0, .05]], 24)), sho, null, [1, 1, .74]);
    add(body, geo('neck', () => lathe([[.075, .5], [.057, .56], [.058, .66]], 16)), skin);
    const head = new T.Group(); head.position.set(0, .755, .012); body.add(head);
    const fm = std('#ffffff', { roughness: .56, map: tex(512, 256, (g, w, h) => face(g, w, h, sk, hc, cab === 3)) });
    add(head, geo('head', () => { const g = new T.SphereGeometry(.128, 36, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const d = C.clamp(-y / .128, 0, 1); x *= .88 - d * .2; z *= 1 - d * .1; if (z > 0) z += d * .012; p.setXYZ(i, x, y * 1.14, z); } g.computeVertexNormals(); return g; }), fm);
    add(head, geo('nose', () => new T.ConeGeometry(.02, .055, 10)), skin, [0, -.012, .126], [1, 1, .9], [-.25, 0, 0]); add(head, ball(0, .0165), skin, [0, -.034, .129]);
    for (const s of [-1, 1]) add(head, ball(0, .03), skin, [s * .112, -.005, -.008], [.4, 1.05, .75]);
    const lump = (k, r, amp, th) => geo(k, () => { const g = new T.SphereGeometry(r, 34, 22, 0, 6.2832, 0, th), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), q = 1 + amp * (Math.sin(v.x * 61 + v.y * 40) * Math.sin(v.z * 57 - v.y * 33 + 2) + .5 * Math.sin(v.x * 130 + v.z * 110)); p.setXYZ(i, v.x * q, v.y * q, v.z * q); } g.computeVertexNormals(); return g; });
    if (cab === 0) add(head, lump('h0', .134, .045, 1.5), hair, [0, .014, -.014], [.93, 1.17, 1.03], [-.62, 0, 0]);
    if (cab === 1) { add(head, lump('h1', .131, .01, 1.42), std(hc, { roughness: 1 }), [0, .006, -.012], [.9, 1.13, 1.02], [-.6, 0, 0]); for (let i = 0; i < 9; i++) { const a = -1.05 + i * .3; add(head, geo('sp', () => new T.ConeGeometry(.028, .1, 7)), hair, [0, .005 + Math.cos(a) * .165, -.01 - Math.sin(a) * .155], null, [-a, 0, 0]); } }
    if (cab === 2) add(head, lump('h2', .178, .07, 2.1), hair, [0, .05, -.036], [1, 1, 1], [-.66, 0, 0]);
    const arms = [-1, 1].map(s => {
      const a = new T.Bone(), e = new T.Bone(); a.position.set(s * .2, .455, 0); body.add(a); e.position.y = -.275; a.add(e);
      skinLimb(body, limb('armS', [[.05, .01], [.056, -.06], [.054, -.15], [.043, -.255], [.043, -.3], [.045, -.35], [.036, -.44], [.026, -.515]], -.275, .05), gk ? std(kit.c1) : std(sk, { roughness: .55 }), a.position, a, e);
      add(a, geo('dlt', () => new T.SphereGeometry(.071, 18, 14)), slv, [-s * .004, -.004, 0]); add(a, geo('slv', () => lathe([[.071, 0], [.076, -.08], [.081, -.15], [.085, -.205]], 22)), slv); add(a, geo('cuf', () => new T.TorusGeometry(.083, .007, 6, 24)), cuff, [0, -.203, 0], null, [PI / 2, 0, 0]);
      if (gk) { const gl = std('#ffffff', { roughness: .5 }); add(e, geo('glv', () => new T.SphereGeometry(.07, 14, 12)), gl, [0, -.29, .005], [.8, 1.25, .45]); add(e, ball(0, .026), gl, [-s * .055, -.27, .01], [1, 1.6, .9], [0, 0, -s * .6]); add(e, geo('wri', () => new T.CylinderGeometry(.044, .04, .06, 14)), sole, [0, -.215, 0]); }
      else { add(e, geo('hnd', () => new T.SphereGeometry(.041, 14, 12)), skin, [0, -.262, .004], [.6, 1.1, .95]); for (let i = 0; i < 4; i++) add(e, geo('fin', () => { const g = new T.CylinderGeometry(.0095, .008, .062, 6); g.translate(0, -.031, 0); return g; }), skin, [0, -.288, .028 - i * .0175], null, [.12 - i * .05, 0, -s * .25]); add(e, geo('thb', () => { const g = new T.CylinderGeometry(.011, .009, .055, 6); g.translate(0, -.027, 0); return g; }), skin, [-s * .008, -.24, .036], null, [-.55, 0, 0]); }
      return { s: a, e };
    });
    const legs = [-1, 1].map(s => {
      const l = new T.Bone(), k = new T.Bone(), f = new T.Group(); l.position.set(s * .096, -.03, 0); hip.add(l); k.position.y = -.43; l.add(k); f.position.y = -.41; k.add(f);
      skinLimb(hip, limb('legS', [[.09, -.08], [.088, -.2], [.072, -.34], [.059, -.42], [.058, -.46], [.06, -.52], [.055, -.6]], -.43, .06), std(sk, { roughness: .55 }), l.position, l, k);
      add(l, geo('sho', () => lathe([[.09, .04], [.112, -.06], [.128, -.2], [.134, -.29]], 24)), sho); add(l, geo('shs', () => new T.TorusGeometry(.133, .006, 6, 28)), stripe, [0, -.287, 0], null, [PI / 2, 0, 0]);
      add(k, geo('soc', () => { const g = lathe([[.061, -.055], [.067, -.09], [.072, -.14], [.066, -.22], [.05, -.33], [.043, -.38], [.045, -.42]], 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); if (z < 0) p.setZ(i, z * (1 + .3 * Math.exp(-((y + .14) ** 2) * 90))); } g.computeVertexNormals(); return g; }), soc); for (const y of [-.075, -.1]) add(k, geo('sst', () => new T.TorusGeometry(.0675, .005, 6, 24)), stripe, [0, y, 0], null, [PI / 2, 0, 0]);
      add(f, geo('boo', () => { const g = new T.SphereGeometry(.05, 22, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); p.setXYZ(i, p.getX(i) * (z > 0 ? 1 : .85), Math.max(-.032, y) * (z > 0 ? 1 - z * 7 : 1.15), z * 2.75); } g.computeVertexNormals(); return g; }), boot, [0, -.025, .055]);
      add(f, geo('sol', () => new T.BoxGeometry(.076, .012, .2)), sole, [0, -.06, .055]); for (const x of [-.026, .026]) for (const z of [0, .06, .125]) add(f, geo('stu', () => new T.CylinderGeometry(.006, .008, .014, 6)), sole, [x, -.07, z]); return { h: l, k, f };
    });
    root.traverse(m => { if (m.isMesh) m.receiveShadow = true; });
    return { root, hip, body, head, arms, legs };
  }
  const HOT = col('#f04e23'), GOOD = col('#8fe0c0');
  // sm < 1: a junta persegue a pose alvo, o que emenda um movimento no outro sem salto
  let sm = 1; const to = (r, x, y, z) => r.set(C.lerp(r.x, x, sm), C.lerp(r.y, y, sm), C.lerp(r.z, z, sm));
  const setLeg = (l, h, k, z = 0, f) => { to(l.h.rotation, h, 0, z); to(l.k.rotation, k, 0, 0); to(l.f.rotation, f ?? C.clamp(-(h + k) * .5, -.6, .5), 0, 0); };
  const setArm = (a, x, z, e, y = 0, ez = 0) => { to(a.s.rotation, x, y, z); to(a.e.rotation, e, 0, ez); };

  // ---------- Estádios ----------
  const LOOK = [
    { sky: ['#3d3a78', '#c8566a', '#ff9d5c', '#ffd79a'], cl: '#ffb787', sun: ['#ffcf9e', 1.4, [-20, 12, 24]], rim: ['#ff8a5c', .8], hemi: ['#ecd3cf', '#5a4a28', .5], g: ['#50692f', '#5e7838'], dirt: 1, haze: '#e89a72', ex: .98 },
    { sky: ['#0f56a8', '#2f83cc', '#6fb2e2', '#b9dcee'], cl: '#ffffff', sun: ['#fff0d6', 1.45, [-15, 22, 24]], rim: ['#cfe6ff', .5], hemi: ['#d4e9ff', '#40582c', .5], g: ['#386a30', '#457a3a'], haze: '#9cc9e6', ex: .92 },
    { sky: ['#2a2a6b', '#7a4a93', '#e07f7d', '#ffc793'], cl: '#ffa58e', sun: ['#ffd2a8', 1.4, [18, 15, 24]], rim: ['#ff9f9f', .8], hemi: ['#e8c8e6', '#32492c', .5], g: ['#2f6633', '#3a753d'], lights: 1, haze: '#d99a98', ex: 1 },
    { sky: ['#02061a', '#07143a', '#12295c', '#294a80'], sun: ['#eaf3ff', 1.12, [-13, 25, 24]], rim: ['#9cc4ff', 1.5], hemi: ['#a9c4f5', '#1f4426', .42], g: ['#33602a', '#417234'], lights: 1, big: 1, night: 1, haze: '#1c3a72', ex: 1.05 },
    { sky: ['#0a0420', '#210d49', '#4a1c6c', '#8a3a7c'], sun: ['#fff1de', 1.1, [12, 26, 24]], rim: ['#ff9ad0', 1.5], hemi: ['#cdb8f5', '#1f4a2a', .42], g: ['#325f2c', '#3f7036'], lights: 1, big: 1, night: 1, haze: '#4a2470', ex: 1.05 }];
  function skyTex(L) {
    return tex(1024, 512, (g, w, h) => {
      const k = g.createLinearGradient(0, 0, 0, h * .53); L.sky.forEach((c, i) => k.addColorStop(i / 3, c)); g.fillStyle = k; g.fillRect(0, 0, w, h);
      if (L.night) for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${rnd(.15, .8)})`; const s = rnd(.5, 1.5); g.fillRect(Math.random() * w, Math.random() * h * .42, s, s); }
      if (L.cl) for (let c = 0; c < 26; c++) { const x = Math.random() * w, y = rnd(.2, .46) * h, s = rnd(.5, 1.6) * (1.25 - y / h); for (let i = 0; i < 34; i++) { const px = x + C.gauss() * 34 * s, py = y + C.gauss() * 5 * s, r = rnd(6, 20) * s, q = g.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, L.cl + '2e'); q.addColorStop(1, L.cl + '00'); g.fillStyle = q; g.fillRect(px - r, py - r, 2 * r, 2 * r); } }
    });
  }
  const onLine = (x, z) => { const a = Math.abs(x), n = (v, t) => Math.abs(v - t) < .06, r = Math.hypot(x, z - 11); return n(z, 0) || (a < 20.2 && n(z, 16.5)) || (z < 16.5 && n(a, 20.16)) || (a < 9.2 && n(z, 5.5)) || (z < 5.5 && n(a, 9.16)) || (z > 16.5 && n(r, 9.15)) || r < .15; };
  let detail;
  function pitch(L) {
    const S = 2048, m = S / 80, X = x => (x + 40) * m, Z = z => (z + 14) * m;
    const t = tex(S, S, g => {
      g.fillStyle = L.g[0]; g.fillRect(0, 0, S, S); g.fillStyle = L.g[1]; for (let i = 0; i < 16; i += 2) g.fillRect(0, Z(-14 + i * 5.5), S, 5.5 * m);
      if (!L.dirt) { g.globalAlpha = .28; for (let i = 0; i < 16; i += 2) g.fillRect(X(-40 + i * 5), 0, 5 * m, S); g.globalAlpha = 1; }
      for (let i = 0; i < 260; i++) { const x = Math.random() * S, y = Math.random() * S, r = rnd(20, 110), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(20,40,0,.09)' : 'rgba(230,230,110,.07)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      const bare = (x, z, r, a) => { for (let i = 0; i < 300; i++) { const b = Math.random() * 6.3, q = Math.sqrt(Math.random()) * r; g.fillStyle = `rgba(${rnd(140, 172) | 0},${rnd(92, 116) | 0},${rnd(52, 70) | 0},${a})`; g.beginPath(); g.ellipse(X(x + Math.cos(b) * q * 1.5), Z(z + Math.sin(b) * q), rnd(3, 14), rnd(2, 8), 0, 0, 7); g.fill(); } };
      L.dirt ? [[0, 1, 5], [0, 11, 2.4], [-9, 22, 3.4], [7, 27, 4], [3, 19, 3], [-17, 8, 3.4], [14, 12, 3]].forEach(q => bare(...q, .2)) : bare(0, .7, 2.2, .06);
      g.strokeStyle = 'rgba(250,252,246,.94)'; g.lineWidth = .12 * m; g.strokeRect(X(-34), Z(0), 68 * m, 105 * m); g.strokeRect(X(-20.16), Z(0), 40.32 * m, 16.5 * m); g.strokeRect(X(-9.16), Z(0), 18.32 * m, 5.5 * m);
      g.beginPath(); g.arc(X(0), Z(11), 9.15 * m, .645, PI - .645); g.stroke(); g.beginPath(); g.arc(X(0), Z(52.5), 9.15 * m, 0, 7); g.moveTo(X(-34), Z(52.5)); g.lineTo(X(34), Z(52.5)); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(0), Z(11), .15 * m, 0, 7); g.fill();
    });
    detail = detail || tex(256, 256, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = rnd(60, 205) | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1; const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 9)); g.stroke(); } }, [1, 1]);
    const mt = new T.MeshLambertMaterial({ map: t }); mt.onBeforeCompile = s => { s.uniforms.uD = { value: detail }; s.fragmentShader = 'uniform sampler2D uD;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float dd=texture2D(uD,vUv*58.).g*.6+texture2D(uD,vUv*13.7).g*.4; diffuseColor.rgb*=.62+dd*1.75;'); };
    const p = mesh(new T.PlaneGeometry(80, 80), mt, [0, 0, 26], false); p.rotation.x = -PI / 2; p.receiveShadow = true;
    const o = mesh(new T.PlaneGeometry(500, 500), lam(L.g[0]), [0, -.04, 0], false); o.rotation.x = -PI / 2; return [p, o];
  }
  function grass(s) { // folhas de verdade em volta da bola, na cor do corte da grama
    const L = LOOK[grass.tier || 0], M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(), A = col(L.g[0]), B = col(L.g[1]), wh = col('#f2f5ec'), l = Math.hypot(s.x, s.z), ux = s.x / l, uz = s.z / l;
    for (let i = 0; i < blades.count; i++) { const r = Math.sqrt(Math.random()) * 9, a = Math.random() * 6.283, x = s.x + ux * 2.4 + Math.cos(a) * r, z = s.z + uz * 2.4 + Math.sin(a) * r, h = rnd(.6, 1.35) * (L.dirt ? .8 : 1);
      e.set(rnd(-.5, .5), a * 3, rnd(-.5, .5)); q.setFromEuler(e); M.compose(V(x, 0, z), q, V(1, h, 1)); blades.setMatrixAt(i, M);
      c.copy(Math.floor((z + 14) / 5.5) % 2 ? A : B).multiplyScalar(rnd(.8, 1.5)); if (onLine(x, z)) c.copy(wh).multiplyScalar(rnd(.7, .95)); blades.setColorAt(i, c); }
    blades.instanceMatrix.needsUpdate = blades.instanceColor.needsUpdate = true;
  }
  let people = [];
  function flushCrowd(pal) {
    const n = people.length; if (!n) return; const M = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0), cs = pal.map(col), sk = SKIN.map(col), hr = ['#1c130e', '#3a2112', '#8a5a2c', '#c9c4ba', '#d8433b'].map(col);
    const bob = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uT;uniform float uJ;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=vec3(position); float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3+instanceMatrix[3].y; transformed.y+=max(0.,sin(uT*(1.6+5.*uJ)+ph))*(.03+.34*uJ);${m.arm ? 'transformed.y-=.62*(1.-uJ);' : ''}`); }; m.customProgramCacheKey = () => m.arm ? 'arm' : 'bob'; return m; };
    const im = (g, key, arm) => { const mt = lam('#ffffff'); mt.arm = arm; const m = new T.InstancedMesh(g, bob(mt), n); m.frustumCulled = false; people.forEach((p, i) => { q.setFromAxisAngle(up, p.r); M.compose(V(p.x, p.y, p.z), q, V(p.s, p.s, p.s)); m.setMatrixAt(i, M); m.setColorAt(i, key(p, i)); }); stad.add(m); };
    const bd = new T.CylinderGeometry(.17, .24, .62, 6, 1); bd.translate(0, .5, 0); const hd = new T.IcosahedronGeometry(.125, 1); hd.translate(0, .97, .01); const ha = new T.SphereGeometry(.135, 7, 4, 0, 6.3, 0, 1.4); ha.translate(0, .985, -.02);
    const a1 = new T.CylinderGeometry(.04, .05, .5, 5), a2 = a1.clone(); a1.rotateZ(.35); a1.translate(-.24, 1.02, 0); a2.rotateZ(-.35); a2.translate(.24, 1.02, 0); const am = join([a1, a2]);
    people.forEach(p => { p.c = cs[Math.random() * cs.length | 0]; p.k = sk[Math.random() * 6 | 0]; p.h = hr[Math.random() * 5 | 0]; });
    im(bd, p => p.c); im(hd, p => p.k); im(ha, p => p.h); im(am, p => p.k, 1); people = [];
  }
  function join(gs) { const P = [], N = []; for (const g of gs) { const q = g.toNonIndexed(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return r; }
  const ADS = ['PASTEL DA FEIRA', 'NA GAVETA', 'PADARIA DO ZÉ', 'GUARANÁ DO MORRO', 'CHUTEIRA VELHA', 'BOLA MURCHA FC'];
  const glow = () => tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(235,243,255,.55)'); r.addColorStop(.5, 'rgba(210,228,255,.13)'); r.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  function lamp(x, y, z, s) { const q = new T.Sprite(new T.SpriteMaterial({ map: glow(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .8 })); q.scale.set(s * 1.3, s, 1); q.position.set(x, y, z); stad.add(q); }
  function stadium(tier, t1, t2) {
    if (stad) free(stad); stad = new T.Group(); sc.add(stad); led = null; const L = LOOK[tier], add = (...a) => a.forEach(o => stad.add(o)); grass.tier = tier;
    const st = skyTex(L), dome = mesh(new T.SphereGeometry(220, 32, 20), new T.MeshBasicMaterial({ map: st, side: 1, fog: false }), null, false); add(dome);
    const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(50, 16, 12), new T.MeshBasicMaterial({ map: st, side: 1 }))); const gr = new T.Mesh(new T.CircleGeometry(50, 16), bas(L.g[0])); gr.rotation.x = -PI / 2; gr.position.y = -3; es.add(gr);
    if (L.lights) for (const x of [-22, 22]) { const b = new T.Mesh(new T.BoxGeometry(12, 5, 1), new T.MeshBasicMaterial({ color: new T.Color(7, 7, 7.5) })); b.position.set(x, 20, 25); es.add(b); }
    if (sc.environment) sc.environment.dispose(); sc.environment = pm.fromScene(es, .05).texture;
    expo = L.ex; sun.color.copy(col(L.sun[0])); sun.intensity = L.sun[1]; sun.position.set(...L.sun[2]); rim.color.copy(col(L.rim[0])); rim.intensity = L.rim[1]; uR.value.copy(col(L.rim[0])).multiplyScalar(L.night ? 1.9 : 1.1); noite = !!L.night; Fx.length = 0; hemi.color.copy(col(L.hemi[0])); hemi.groundColor.copy(col(L.hemi[1])); hemi.intensity = L.hemi[2]; sc.fog = new T.Fog(col(L.haze), L.night ? 30 : 34, L.night ? 210 : 170);
    add(...pitch(L)); const pal = [t1.c1, t1.c1, t1.c1, t1.c2, t1.c2, t2.c1, t2.c1, t2.c2, '#f1efe8', '#c9382f', '#2d5aa8', '#e0b13a', '#26313a'];
    for (const x of [-34, 34]) { const f = mesh(new T.CylinderGeometry(.025, .025, 1.6, 6), std('#f5f5f0'), [x, .8, 0]), p = mesh(new T.PlaneGeometry(.5, .35), std('#f04e23', { side: 2 }), [x + .25, 1.42, 0]); add(f, p); }
    tier ? arena(L, tier, t1, t2, add) : varzea(add); flushCrowd(pal);
  }
  function arena(L, tier, t1, t2, add) {
    const cs = ['#0d3f4b', '#f04e23', '#f7f7f2', '#c9a227', '#0d3f4b', '#f7f7f2'], strip = tex(2048, 64, (g, w, h) => ADS.forEach((a, i) => { const bw = w / 6; g.fillStyle = cs[i]; g.fillRect(i * bw, 0, bw + 1, h); g.fillStyle = lum(cs[i]) > .5 ? '#0c2a33' : '#fff'; g.font = `800 italic 50px ${FONT}`; g.textAlign = 'center'; g.fillText(a, (i + .5) * bw, 50, bw * .88); }), [1.5, 1]);
    led = strip; const board = (w, x, z, ry) => { const g = new T.Group(); g.add(mesh(new T.BoxGeometry(w, 1.05, .16), std('#1a2226'), [0, .53, -.1], false), mesh(new T.PlaneGeometry(w, .94), new T.MeshBasicMaterial({ map: strip, color: new T.Color(1, 1, 1).multiplyScalar(L.night ? 1.7 : 1.05) }), [0, .54, 0], false)); g.position.set(x, 0, z); g.rotation.y = ry; add(g); };
    board(72, 0, -6.6, 0); board(76, -37.4, 30, PI / 2); board(76, 37.4, 30, -PI / 2);
    const conc = lam(L.night ? '#59636f' : '#98a2ab'), seatC = [t1.c1, t1.c2].map(c => col(c).lerp(col('#26313a'), .35));
    const stand = (w, x, z, ry, rows, y0, z0, den) => { // degraus de concreto, cadeiras e gente
      const sh = new T.Shape(), D = .82, Hh = .46; sh.moveTo(0, -y0); sh.lineTo(0, 0); for (let r = 0; r < rows; r++) { sh.lineTo((r + 1) * D, r * Hh); sh.lineTo((r + 1) * D, (r + 1) * Hh); } sh.lineTo(rows * D + .4, -y0);
      const g = new T.Group(), ex = new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }), b = mesh(ex, conc, [w / 2, y0, -z0], false); b.rotation.y = PI / 2; const holder = new T.Group(); b.rotation.set(0, PI / 2, 0); b.position.set(-w / 2, y0, -z0); holder.add(b); g.add(holder);
      g.add(mesh(new T.BoxGeometry(w, .9, .12), lam(t1.c1), [0, y0 + .15, -z0 + .06], false)); g.position.set(x, 0, z); g.rotation.y = ry; add(g);
      const seat = new T.InstancedMesh(new T.BoxGeometry(w - .4, .3, .1), lam('#ffffff'), rows), M = new T.Matrix4(); for (let r = 0; r < rows; r++) { seat.setMatrixAt(r, M.makeTranslation(0, y0 + r * Hh + .3, -z0 - (r + .9) * D)); seat.setColorAt(r, seatC[(r >> 2) % 2]); } seat.frustumCulled = false; g.add(seat);
      const co = Math.cos(ry), si = Math.sin(ry); for (let r = 0; r < rows; r++) for (let i = 0, n = w / .62 | 0; i < n; i++) { if (Math.random() > den || Math.abs((i * .62) % 13) < 1) continue; const lx = -w / 2 + .3 + i * .62 + rnd(-.08, .08), lz = -z0 - (r + .55) * D; people.push({ x: x + lx * co + lz * si, y: y0 + r * Hh, z: z - lx * si + lz * co, r: ry, s: rnd(.92, 1.1) }); }
    };
    const R = [0, 8, 13, 13, 14][tier], den = [0, .72, .86, .95, .97][tier];
    stand(78, 0, -9, 0, R, 1.1, 0, den); stand(66, -40, 27, PI / 2, R, 1.1, 0, den * .62); stand(66, 40, 27, -PI / 2, R, 1.1, 0, den * .62); stand(78, 0, 66, PI, R, 1.1, 0, den * .8);
    const dz = R * .82, top = 1.1 + R * .46;
    if (L.big) { stand(84, 0, -9, 0, 12, top + 2.4, dz + .4, den); stand(66, -40, 27, PI / 2, 8, top + 2.4, dz + .4, den * .5); stand(66, 40, 27, -PI / 2, 8, top + 2.4, dz + .4, den * .5); for (const s of [-1, 1]) stand(17, s * 40.5, -8.5, -s * PI / 4, R + 5, 1.1, 3.5, den * .8); }
    if (tier > 1) { const ty = top + (L.big ? 12.5 : 6), tz = -9 - dz - (L.big ? 8 : -1), roof = mesh(new T.BoxGeometry(94, .45, 13), std(L.night ? '#c9d2dc' : '#e3e6e8'), [0, ty, tz + 1], false); roof.rotation.x = .09; add(roof); add(mesh(new T.BoxGeometry(94, .5, .5), std('#8d99a5'), [0, ty + .3, tz + 7.4], false));
      for (let i = -4; i <= 4; i++) add(mesh(new T.CylinderGeometry(.16, .16, ty, 8), lam('#a9b3bd'), [i * 11, ty / 2, tz - 4], false));
      const lm = new T.InstancedMesh(new T.BoxGeometry(1.5, .42, .2), new T.MeshBasicMaterial({ color: new T.Color(5, 5.3, 6), fog: false }), 22), M = new T.Matrix4(); for (let i = 0; i < 22; i++) lm.setMatrixAt(i, M.makeTranslation(-42 + i * 4, ty - .1, tz + 7.7)); lm.frustumCulled = false; add(lm); for (let i = -3; i <= 3; i++) lamp(i * 12, ty - .1, tz + 8, L.night ? 11 : 6); }
    if (L.lights) for (const x of [-45, 45]) { add(mesh(new T.CylinderGeometry(.4, .8, 34, 10), lam('#9aa5b0'), [x, 17, -30], false)); const h = new T.Group(); for (let i = 0; i < 20; i++) h.add(mesh(new T.CircleGeometry(.72, 16), new T.MeshBasicMaterial({ color: new T.Color(6, 6.4, 7), fog: false }), [(i % 5 - 2) * 1.75, ((i / 5 | 0) - 1.5) * 1.75, .4], false)); h.add(mesh(new T.BoxGeometry(9.6, 7.8, .5), lam('#38434d'), null, false)); h.position.set(x, 35, -30); h.lookAt(0, 0, 20); add(h); if (L.night) for (let i = 0; i < 3; i++) { const g = new T.CylinderGeometry(1.6, 9, 62, 20, 1, true), cc = [], pp = g.attributes.position; for (let j = 0; j < pp.count; j++) { const f = pp.getY(j) > 0 ? .16 : 0; cc.push(f * .8, f * .9, f); } g.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); g.translate(0, -31, 0); const bm = mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: 2, fog: false }), [x, 35, -29], false); bm.quaternion.setFromUnitVectors(V(0, -1, 0), V(-Math.sign(x) * (6 + i * 22) - x * .2, -35, 26 + i * 9).normalize()); add(bm); } lamp(x * .985, 35, -29, 34); }
    if (tier === 1) { trees(add, [[-46, -24], [-34, -27], [36, -26], [47, -23], [-20, -29], [21, -30], [3, -30]]); add(mesh(new T.BoxGeometry(30, .25, 7), std('#e3e6e8'), [0, 8.4, -14], false)); for (const x of [-14, -5, 5, 14]) add(mesh(new T.CylinderGeometry(.1, .1, 8.4, 8), lam('#c4ccd2'), [x, 4.2, -16.6], false)); }
    for (let i = 0; i < 7; i++) { const f = new T.Group(), c = i % 3 ? t1 : t2; f.add(mesh(new T.CylinderGeometry(.03, .03, 3, 5), lam('#ddd'), [0, 1.5, 0], false), mesh(new T.PlaneGeometry(2.6, 1.7, 8, 1), lam('#ffffff', { side: 2, map: tex(128, 84, g => { g.fillStyle = c.c1; g.fillRect(0, 0, 128, 84); g.fillStyle = c.c2; i % 2 ? g.fillRect(0, 28, 128, 28) : g.fillRect(44, 0, 40, 84); }) }), [1.3, 2.3, 0], false)); const r = 2 + i % 5; f.position.set(-27 + i * 9 + rnd(-2, 2), 1.6 + r * .46, -9 - r * .82); f.flag = i; add(f); }
  }
  function trees(add, ps) { for (const [x, z] of ps) { const h = rnd(4, 6); add(mesh(new T.CylinderGeometry(.22, .34, h, 7), lam('#5b3f28'), [x, h / 2, z], false)); for (let i = 0; i < 6; i++) { const r = rnd(1.4, 2.5), b = mesh(new T.IcosahedronGeometry(r, 1), lam(['#38602a', '#467433', '#2d5226'][i % 3], { flatShading: true }), [x + rnd(-1.7, 1.7), h + rnd(-.4, 2.2), z + rnd(-1.2, 1.2)], false); add(b); } } }
  function varzea(add) {
    const hill = (x, z, s, c, q = .42) => { const h = mesh(new T.SphereGeometry(1, 40, 18), lam(c), [x, -5, z], false); h.scale.set(s, s * q, s * .4); add(h); }; hill(-46, -72, 52, '#4e6236'); hill(38, -78, 62, '#445a35'); hill(-2, -96, 74, '#5d6a49', .46);
    const cs = ['#c4614a', '#d99a45', '#4d8f98', '#e0cba4', '#b86f86', '#7d9a5b', '#a9603a', '#5f79a8', '#b8b0a2'];
    const house = (x, y, z, w, h, d, i) => { const c = cs[i % 9], lit = Math.random() < .5, win = tex(128, 128, g => { g.fillStyle = c; g.fillRect(0, 0, 128, 128); if (i % 4 === 0) { g.strokeStyle = 'rgba(60,25,10,.28)'; g.lineWidth = 1.5; for (let r = 0; r < 128; r += 8) { g.beginPath(); g.moveTo(0, r); g.lineTo(128, r); g.stroke(); for (let q = (r / 8 % 2) * 8; q < 128; q += 16) { g.beginPath(); g.moveTo(q, r); g.lineTo(q, r + 8); g.stroke(); } } }
        const wi = (x, y, on) => { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - 3, y - 3, 36, 34); g.fillStyle = on ? '#ffdc8a' : '#2b3a48'; g.fillRect(x, y, 30, 28); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x + 14, y, 2, 28); }; wi(16, 26, lit); wi(80, 26, !lit && i % 3); g.fillStyle = '#4b3527'; g.fillRect(80, 74, 28, 54); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, 116, 128, 12); });
      const wall = new T.MeshLambertMaterial({ map: win }), pl = lam(c), b = new T.Mesh(new T.BoxGeometry(w, h, d), [pl, pl, pl, pl, wall, wall]); b.position.set(x, y + h / 2, z); add(b); add(mesh(new T.BoxGeometry(w + .5, .18, d + .6), lam(i % 3 ? '#8d8f90' : '#9c4a30'), [x, y + h + .06, z], false));
      if (i % 3 === 0) add(mesh(new T.CylinderGeometry(.62, .5, .85, 14), lam('#2f77b8'), [x + rnd(-1, 1), y + h + .55, z], false)); if (i % 5 === 1) { add(mesh(new T.CylinderGeometry(.03, .03, 1.8, 4), lam('#ccc'), [x + 1, y + h + .9, z], false)); const an = mesh(new T.SphereGeometry(.4, 10, 6, 0, 6.3, 0, .9), lam('#e8e8e4', { side: 2 }), [x - 1, y + h + .5, z + .6], false); an.rotation.x = 2.1; add(an); } };
    let i = 0; for (let r = 0; r < 5; r++) for (let x = -58 + r * 2; x < 58; x += rnd(4.4, 5.6)) house(x + rnd(-.4, .4), r * 2.7 - (r ? .6 : 0), -19 - r * 5.5 + rnd(-.8, .8), rnd(3.8, 5), rnd(2.9, 4.6), 4, i++);
    i = 0; for (let r = 0; r < 2; r++) for (let x = -50; x < 50; x += rnd(5, 6.4)) house(x, r * 3, 76 + r * 6, rnd(4, 5.4), rnd(3, 5), 4, i++);
    add(mesh(new T.PlaneGeometry(94, 2.5), new T.MeshLambertMaterial({ map: tex(2048, 64, (g, w, h) => { g.fillStyle = '#d8cfba'; g.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(90,70,45,${rnd(.03, .12)})`; g.fillRect(Math.random() * w, rnd(20, 60), rnd(10, 90), rnd(4, 30)); } g.textAlign = 'center'; [['NA GAVETA F.C.', '#c4432a'], ['PASTEL DA FEIRA', '#1d5f6e'], ['RESPEITA A VÁRZEA', '#2b2b2b'], ['PADARIA DO ZÉ', '#b5841f'], ['BOLA MURCHA', '#3c6b34']].forEach(([s, c], k) => { g.fillStyle = c; g.font = `800 italic 46px ${FONT}`; g.fillText(s, (k + .5) * w / 5, 48, w / 5 * .8); }); }) }), [0, 1.25, -11.5], false));
    const fe = tex(64, 64, g => { g.strokeStyle = 'rgba(225,225,215,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }, [180, 9]); add(mesh(new T.PlaneGeometry(94, 4.6), new T.MeshBasicMaterial({ map: fe, transparent: true, side: 2, depthWrite: false }), [0, 2.3, -7.6], false)); for (let k = -9; k <= 9; k++) add(mesh(new T.CylinderGeometry(.05, .05, 4.7, 8), lam('#cfccc0'), [k * 5.2, 2.35, -7.6]));
    trees(add, [[-31, -14], [30, -14.5], [-48, -13], [47, -14], [-30, 70], [6, 71], [31, 69]]);
    for (const x of [-24, 0, 24]) { add(mesh(new T.CylinderGeometry(.09, .12, 7.5, 6), lam('#6b5a48'), [x, 3.75, -13.4], false)); lamp(x, 7.4, -13.2, 3.4); }
    add(mesh(new T.BoxGeometry(60, .5, .18), lam('#e9e4d6'), [0, .25, -8.2], false), mesh(new T.BoxGeometry(60, .14, .2), lam('#1d6f86'), [0, .42, -8.19], false));
    for (let k = 0; k < 74; k++) { const back = k > 56; people.push({ x: rnd(-29, 29), y: -.02 + .32, z: back ? rnd(69, 71) : -8.7 - Math.random() * 1.7, r: back ? PI : 0, s: rnd(1.3, 1.55) }); }
    for (let k = 0; k < 3; k++) { const p = mesh(new T.PlaneGeometry(.9, .9), bas(['#e2432e', '#f2c230', '#2e8bb0'][k], { side: 2 }), [-16 + k * 15, 15 + k * 1.6, -40], false); p.rotation.z = PI / 4; p.kite = k + 1; add(p); }
  }

  // ---------- Gol e rede ----------
  function goal() {
    const g = new T.Group(), w = std('#ffffff', { roughness: .3, envMapIntensity: 1, emissive: col('#3a3a3a') }), r = .06, rod = std('#c4ccd2'); const cyl = (a, b, q, m) => { const A = V(...a), B = V(...b), o = mesh(new T.CylinderGeometry(q, q, A.distanceTo(B), 14), m); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); g.add(o); };
    for (const s of [-1, 1]) { cyl([s * (C.GW + r), 0, 0], [s * (C.GW + r), C.GH + r * 2, 0], r, w); cyl([s * (C.GW + r), C.GH + r, 0], [s * (C.GW + r), C.GH + r, -1.15], .022, rod); cyl([s * (C.GW + r), C.GH + r, -1.15], [s * (C.GW + r), 0, -1.95], .022, rod); } cyl([-C.GW - r * 2, C.GH + r, 0], [C.GW + r * 2, C.GH + r, 0], r, w); cyl([-C.GW, .02, -1.92], [C.GW, .02, -1.92], .022, rod);
    const nt = (ru, rv) => { const t = tex(64, 64, c => { c.strokeStyle = 'rgba(255,255,255,1)'; c.lineWidth = 4; c.beginPath(); for (const [a, b, d, e] of [[0, 16, 16, 0], [16, 0, 48, 0], [48, 0, 64, 16], [64, 16, 64, 48], [64, 48, 48, 64], [48, 64, 16, 64], [16, 64, 0, 48], [0, 48, 0, 16]]) { c.moveTo(a, b); c.lineTo(d, e); } c.stroke(); }, [ru, rv]); return new T.MeshBasicMaterial({ map: t, transparent: true, side: 2, depthWrite: false, opacity: .55 }); };
    net = mesh(new T.PlaneGeometry(C.GW * 2, 2.55, 44, 16), nt(48, 17), null, false); const p = net.geometry.attributes.position; net.base = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 1.275, x = p.getX(i), sag = Math.sin(y / 2.55 * PI) * .1 * (1 + .3 * Math.sin(x * 2.4)); p.setXYZ(i, x, y * .97, -1.9 + y * .3 + sag); net.base.push([x, y * .97, -1.9 + y * .3 + sag]); } g.add(net);
    const quad = (a, ru, rv) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(a.flat(), 3)); q.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); g.add(new T.Mesh(q, nt(ru, rv))); }; for (const s of [-1, 1]) quad([[s * C.GW, 0, 0], [s * C.GW, 0, -1.9], [s * C.GW, 2.47, -1.13], [s * C.GW, 2.47, 0]], 11, 17); quad([[-C.GW, 2.47, 0], [C.GW, 2.47, 0], [C.GW, 2.47, -1.13], [-C.GW, 2.47, -1.13]], 48, 7); return g;
  }
  function bumpNet(b) { const p = net.geometry.attributes.position, on = b && b.in && b.p[2] < -.9; net.amp = C.lerp(net.amp || 0, on ? .6 : 0, on ? .45 : .05); if (on) net.at = [b.p[0], b.p[1]]; if (!net.at || net.amp < .004) return; net.base.forEach((q, i) => { const d = (q[0] - net.at[0]) ** 2 + (q[1] - net.at[1]) ** 2; p.setZ(i, q[2] - net.amp * (Math.exp(-d * 1.5) + .12 * Math.sin(Math.sqrt(d) * 5 - tick * .4) * Math.exp(-d * .3))); }); p.needsUpdate = true; }

  function ballTex(c) { // gomos: 12 pentágonos e 20 hexágonos
    const f = 1.618, pt = [], hx = []; for (const a of [-1, 1]) for (const b of [-f, f]) pt.push([0, a, b], [a, b, 0], [b, 0, a]); const i = 1 / f; for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const d of [-1, 1]) hx.push([a, b, d]); hx.push([0, a * f, b * i], [a * i, 0, b * f], [a * f, b * i, 0]); }
    const nm = (v, w) => { const l = Math.hypot(...v); return [...v.map(q => q / l), w]; }, cs = [...pt.map(v => nm(v, -.022)), ...hx.map(v => nm(v, 0))], n = parseInt(c.slice(1), 16), rgb = [n >> 16, n >> 8 & 255, n & 255];
    ballM.material.map && ballM.material.map.dispose(); ballM.material.map = tex(384, 192, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = x / w * 6.2832, t = y / h * PI, X = -Math.cos(p) * Math.sin(t), Y = Math.cos(t), Z = Math.sin(p) * Math.sin(t); let a = -9, b = -9, k = 0; for (let j = 0; j < 32; j++) { const d = X * cs[j][0] + Y * cs[j][1] + Z * cs[j][2] + cs[j][3]; if (d > a) { b = a; a = d; k = j; } else if (d > b) b = d; } const o = (y * w + x) * 4, s = a - b < .014 ? .55 : 1; for (let q = 0; q < 3; q++) im.data[o + q] = (k < 12 ? rgb[q] : 250) * s; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); }); ballM.material.needsUpdate = true; }

  const vento = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=vec3(position); float vq=position.y/.07; transformed.x+=vq*vq*.022*(sin(uT*1.9+instanceMatrix[3].x*.9+instanceMatrix[3].z*.5)+.5*sin(uT*4.3+instanceMatrix[3].z*3.));`); }; return m; };

  // ---------- Efeitos: faíscas, fumaça, fogos e flashes (dois lotes de pontos) ----------
  const NF = 420, Fx = []; let noite = false, soft, sparks, emit = null;
  function initFx() {
    const mk = (add, r) => { const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['cor', 4], ['tam', 1]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(NF * n), n));
      const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { k: { value: 1 } }, vertexShader: 'attribute vec4 cor;attribute float tam;uniform float k;varying vec4 c;void main(){c=cor;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=min(400.,tam*k/max(.1,-q.z));gl_Position=projectionMatrix*q;}', fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=${add ? 'pow(max(0.,1.-d),1.6)' : 'smoothstep(1.,.15,d)'};if(a<.01)discard;gl_FragColor=vec4(c.rgb,c.a*a);}` })); m.frustumCulled = false; m.renderOrder = r; sc.add(m); return m; };
    soft = mk(0, 6); sparks = mk(1, 7);
  }
  // o: {p, v, c, s tamanho, gr crescimento, l vida, g gravidade, d arrasto, a opacidade, add}
  const puff = o => { if (Fx.length > 760) Fx.shift(); Fx.push({ g: 0, d: 0, gr: 0, a: 1, t: 0, ...o }); };
  const cor = (c, k = 1) => { const q = col(c); return [q.r * k, q.g * k, q.b * k]; };
  const faiscas = (p, n, c, f, s = .09, l = .5) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), b = rnd(-.4, 1), r = rnd(.3, 1) * f; puff({ p: [...p], v: [Math.cos(a) * r, b * r, Math.sin(a) * r * .7 + r * .3], c, s: rnd(.5, 1.2) * s, l: rnd(.4, 1) * l, g: 6, d: 1.5, add: 1 }); } };
  const poeira = (p, n, c, f, s, a = .3) => { for (let i = 0; i < n; i++) puff({ p: [p[0] + rnd(-.15, .15), Math.max(.06, p[1]), p[2] + rnd(-.15, .15)], v: [rnd(-f, f), rnd(.1, .6) * f, rnd(-f, f)], c, s: rnd(.6, 1.2) * s, gr: s * 1.8, l: rnd(.5, 1.1), d: 2.5, a }); };
  const fumo = c => { const q = cor(c), l = Math.max(...q); return l < .25 ? [.55, .56, .58] : q.map(v => .18 + v / l * .75); };
  function fogos(cs) { const p = [rnd(-17, 17), rnd(8.5, 15), -8.5], c = cor(cs[Math.random() * cs.length | 0], 5), r = rnd(4.5, 8); puff({ p: [...p], v: [0, 0, 0], c: [6, 6, 6], s: 5, l: .16, add: 1 }); for (let i = 0; i < 46; i++) { const a = rnd(0, 6.283), y = rnd(-1, 1), q = Math.sqrt(1 - y * y) * r; puff({ p: [...p], v: [Math.cos(a) * q, y * r, Math.sin(a) * q * .4], c, s: rnd(.22, .42), l: rnd(.8, 1.5), g: 3, d: 1.3, add: 1 }); } }
  function fx(k, p, cs = ['#ffffff']) {
    if (k === 'goal' || k === 'taca') { golpe = calm ? 0 : 1; if (!calm) emit = { t: 0, l: k === 'taca' ? 9 : 4.2, cs, f: .25 }; faiscas(p, 16, [2.2, 2.2, 2], 3, .08); }
    else if (k === 'post') { golpe = calm ? 0 : .8; faiscas(p, 34, [6, 4.2, 1.6], 6, .08, .6); }
    else if (k === 'save') { golpe = calm ? 0 : .35; faiscas(p, 14, [3, 3.1, 3.4], 3.4, .1, .35); poeira(p, 5, [.8, .82, .8], .7, .25, .16); }
    else if (k === 'wall') { faiscas(p, 8, [2, 2, 2], 2.4, .08, .3); poeira(p, 7, [.75, .74, .7], .9, .3, .2); }
  }
  const vezes = k => (k | 0) + (Math.random() < k % 1 ? 1 : 0);
  function stepFx(dt, v, n) {
    const arena = grass.tier > 0, run = n > -70 && n < 60; if (!calm && arena && Math.random() < dt * (v.joy ? 34 : run ? 22 : noite ? 2.5 : .8)) puff({ p: [rnd(-36, 36), rnd(2.2, 7.5), rnd(-19, -11)], v: [0, 0, 0], c: noite ? [9, 9.4, 10] : [4, 4, 4.2], s: rnd(.5, .95), l: .11, add: 1 }); // máquinas fotográficas
    if (emit) { const e = emit; e.t += dt; if (e.t > e.l) emit = null; else { [-17, -8, 8, 17].forEach((x, i) => { for (let z = vezes(dt * 17); z--;) puff({ p: [x + rnd(-.3, .3), arena ? 3 : .8, -11], v: [rnd(-.5, .5) + .5, rnd(1.4, 2.6), rnd(-.2, .5)], c: fumo(e.cs[i % e.cs.length]), s: 1.2, gr: 2.2, l: rnd(1.6, 2.7), d: .5, a: .42 }); for (let z = vezes(dt * 40); z--;) puff({ p: [x, arena ? 3 : .8, -10.9], v: [rnd(-.6, .6), rnd(.5, 2), rnd(0, .6)], c: [7, 2.6, .9], s: rnd(.15, .5), l: .22, g: 2, add: 1 }); }); if (noite && (e.f -= dt) < 0) { e.f = rnd(.28, .6); fogos([...e.cs, '#ffd34d', '#ffffff']); } } }
    if (v.sim && v.sim.shot.q === 0 && n > 0 && !v.sim.res && !v.replay) for (let i = 0; i < 2; i++) puff({ p: [...v.sim.b.p], v: [rnd(-.7, .7), rnd(-.4, .8), rnd(-.3, .7)], c: [6, 2.1, .5], s: rnd(.06, .17), l: rnd(.2, .5), g: 1, add: 1 });
    const q = v.replay ? dt * .5 : dt, k = H * (post || 1 ? ratio : 1) / (2 * Math.tan(cam.fov / 114.6)), ct = [0, 0];
    for (let i = Fx.length - 1; i >= 0; i--) { const f = Fx[i]; f.t += q; if (f.t > f.l) { Fx.splice(i, 1); continue; } const dr = Math.exp(-f.d * q); f.v[1] -= f.g * q; for (let j = 0; j < 3; j++) { f.v[j] *= dr; f.p[j] += f.v[j] * q; } if (f.p[1] < .03) f.p[1] = .03; }
    [soft, sparks].forEach((m, w) => { const P = m.geometry.attributes.position, K = m.geometry.attributes.cor, Z = m.geometry.attributes.tam; let c = 0; for (const f of Fx) { if (!!f.add !== !!w || c >= NF) continue; const u = f.t / f.l, a = f.a * (w ? 1 - u * u : Math.min(1, u * 6) * (1 - u)); P.setXYZ(c, ...f.p); K.setXYZW(c, ...f.c, a); Z.setX(c, f.s + f.gr * f.t); c++; } m.geometry.setDrawRange(0, c); m.visible = c > 0; P.needsUpdate = K.needsUpdate = Z.needsUpdate = true; m.material.uniforms.k.value = k; });
  }

  // Sombra de contato; à noite, as quatro sombras dos refletores
  let pes, raios; const NS = 14;
  function initSombras() {
    const t = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.45, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), r = tex(64, 128, g => { for (let y = 0; y < 128; y++) { const a = Math.pow(1 - y / 128, 1.3), w = 9 + y * .1, k = g.createLinearGradient(32 - w, 0, 32 + w, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(.5, `rgba(0,0,0,${a})`); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 127 - y, 64, 1); } });
    const mk = (m, o, n, ge) => { const q = new T.InstancedMesh(ge, new T.MeshBasicMaterial({ map: m, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }), n); q.frustumCulled = false; q.renderOrder = 1; sc.add(q); return q; };
    const a = new T.PlaneGeometry(1, 1); a.rotateX(-PI / 2); const b = new T.PlaneGeometry(1, 1); b.translate(0, .5, 0); b.rotateX(-PI / 2); pes = mk(t, .5, NS, a); raios = mk(r, .3, NS * 4, b);
  }
  function sombras(v, p) {
    const M = new T.Matrix4(), q = new T.Quaternion(), w = V(0, 0, 0), up = V(0, 1, 0), L = [kicker]; if (!v.menu) L.push(keeper, ...(wallG.men || [])); let i = 0, j = 0;
    for (const o of L) { if (!o || i >= NS - 1) continue; o.hip.getWorldPosition(w); const alto = Math.max(0, w.y - .95), k = 1 / (1 + alto * 1.6), dei = w.y < .6 ? 1.7 : 1; pes.setMatrixAt(i++, M.compose(V(w.x, .012, w.z), q.identity(), V(1.05 * k * dei, 1, .8 * k))); if (noite) for (let a = 0; a < 4; a++) { q.setFromAxisAngle(up, .7 + a * PI / 2 + w.x * .02); raios.setMatrixAt(j++, M.compose(V(w.x, .014 + a * .001, w.z), q, V(.75, 1, 2 * Math.min(1, w.y)))); } }
    const s = .42 / (1 + p[1] * .55); pes.setMatrixAt(i++, M.compose(V(p[0], .013, p[2]), q.identity(), V(s, 1, s))); pes.count = i; raios.count = j; pes.instanceMatrix.needsUpdate = raios.instanceMatrix.needsUpdate = true;
  }

  function init(cv) {
    ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; pm = new T.PMREMGenerator(ren);
    sc = new T.Scene(); cam = new T.PerspectiveCamera(34, 1, .1, 500); hemi = new T.HemisphereLight(); sun = new T.DirectionalLight(); rim = new T.DirectionalLight(); rim.position.set(6, 14, -30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 22, bottom: -24, near: 1, far: 90 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; sun.target.position.set(0, 0, 14); sc.add(hemi, sun, sun.target, rim, goal());
    ballM = mesh(new T.SphereGeometry(C.R * 1.1, 32, 24), std('#ffffff', { roughness: .35, envMapIntensity: .9 })); sc.add(ballM);
    const bg = new T.ConeGeometry(.011, .07, 3, 1, true); bg.translate(0, .035, 0); const nn = bg.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); blades = new T.InstancedMesh(bg, vento(new T.MeshLambertMaterial()), 30000); blades.receiveShadow = true; blades.frustumCulled = false; blades.setColorAt(0, new T.Color()); sc.add(blades);
    const flat = (c, o = {}) => bas(c, { transparent: true, depthTest: false, side: 2, ...o });
    readM = new T.Group(); for (const [c, a, b] of [['#0c2a33', .8, 1.06], ['#ffffff', .86, 1], ['#ffffff', 0, .1]]) { const m = new T.Mesh(new T.RingGeometry(a, b, 48), flat(c)); m.renderOrder = 9; readM.add(m); } readM.visible = false; sc.add(readM);
    aimM = new T.Group(); for (const [c, a, b] of [['#0c2a33', .19, .33], ['#ffffff', .22, .3], ['#f04e23', 0, .055]]) { const m = new T.Mesh(new T.RingGeometry(a, b, 40), flat(c)); m.renderOrder = 9; aimM.add(m); } sc.add(aimM);
    dots = Array.from({ length: 26 }, () => { const m = new T.Mesh(geo('dot', () => new T.SphereGeometry(.055, 10, 8)), flat('#ffffff')); m.renderOrder = 8; sc.add(m); return m; });
    const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(new Float32Array(60 * 3), 3)); tg.setAttribute('color', new T.BufferAttribute(new Float32Array(60 * 3), 3)); const ix = []; for (let i = 0; i < 29; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); trail = new T.Mesh(tg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: 2 })); trail.frustumCulled = false; sc.add(trail);
    parts = Array.from({ length: 130 }, () => { const m = new T.Mesh(geo('cf', () => new T.PlaneGeometry(1, 1)), new T.MeshBasicMaterial({ side: 2 })); m.visible = false; sc.add(m); return m; });
    // faixa no chão que mostra para onde o cobrador pode andar
    mark = new T.Group(); mark.rotation.x = -PI / 2; const base = tex(512, 256, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 7; g.setLineDash([20, 14]); g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 10, h / 2 - 10, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.025)'; g.fill(); }); mark.zone = new T.Mesh(new T.PlaneGeometry(5.8, 3), new T.MeshBasicMaterial({ map: base, transparent: true, depthWrite: false })); mark.ring = new T.Mesh(new T.RingGeometry(.36, .47, 40), bas('#ffffff', { transparent: true, depthWrite: false })); mark.go = new T.Mesh(new T.RingGeometry(.12, .24, 30), bas('#ffffff', { transparent: true, depthWrite: false }));
    mark.arr = [-1, 1].map(s => { const sh = new T.Shape(); sh.moveTo(s * .6, .17); sh.lineTo(s * .9, 0); sh.lineTo(s * .6, -.17); const m = new T.Mesh(new T.ShapeGeometry(sh), bas('#ffffff', { transparent: true, side: 2, depthWrite: false })); m.position.z = .02; return m; }); mark.ring.position.z = .02; mark.pin = new T.Group(); mark.pin.add(mark.ring, ...mark.arr); mark.add(mark.zone, mark.pin, mark.go); sc.add(mark); wallG = new T.Group(); sc.add(wallG); initFx(); initSombras(); initPost(); resize();
  }
  // Cena em HDR -> brilho (bloom) -> cor de cinema. Sem suporte a HDR, desenha direto.
  let post = null, expo = 1, golpe = 0; const PV = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  function initPost() {
    if (!ren.capabilities.isWebGL2 || !ren.extensions.get('EXT_color_buffer_float')) { ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; return; }
    ren.outputEncoding = T.LinearEncoding; const o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, main = new T.WebGLMultisampleRenderTarget(4, 4, o); main.samples = 4; const small = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }));
    const sh = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: PV, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false }), cs = new T.Scene(), cc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; cs.add(quad);
    const bright = sh({ t: { value: null }, e: { value: 1 } }, 'uniform sampler2D t;uniform float e;void main(){vec3 c=min(texture2D(t,v).rgb*e,vec3(12.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.25,2.6,l),1.);}');
    const blur = sh({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
    const mix = sh({ t: { value: null }, a: { value: null }, b: { value: null }, e: { value: 1 }, k: { value: 0 } }, `uniform sampler2D t,a,b;uniform float e,k;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 o=(v-.5)*k*.016; vec3 m=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b); vec3 c=m*e*(.86+k*.12)+texture2D(a,v).rgb*.34+texture2D(b,v).rgb*.46; c=aces(c); c=mix(c,c*c*(3.-2.*c),.24); float l=dot(c,vec3(.3,.59,.11)); float gr=clamp((c.g-max(c.r,c.b))*2.2,0.,1.); c=mix(vec3(l),c,1.-.27*gr); c*=1.-.06*gr; c=mix(c,c*vec3(.93,1.,1.07),(1.-l)*.5); c=mix(c,c*vec3(1.05,1.01,.95),l*.6);
      vec2 q=v-.5; c*=1.-dot(q,q)*.42; c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.; gl_FragColor=vec4(c,1.);}`);
    post = { main, small, cs, cc, quad, bright, blur, mix };
  }
  const pass = (m, rt) => { post.quad.material = m; ren.setRenderTarget(rt); ren.render(post.cs, post.cc); };
  function output() {
    if (!post) { ren.toneMappingExposure = expo; return ren.render(sc, cam); } const p = post; ren.setRenderTarget(p.main); ren.render(sc, cam); const auto = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false;
    p.bright.uniforms.t.value = p.main.texture; p.bright.uniforms.e.value = expo; pass(p.bright, p.small[0]); const bl = (a, b, k) => { p.blur.uniforms.t.value = a.texture; p.blur.uniforms.d.value.set(k / a.width, 0); pass(p.blur, b); p.blur.uniforms.t.value = b.texture; p.blur.uniforms.d.value.set(0, k / b.height); pass(p.blur, a); };
    bl(p.small[0], p.small[1], 1); p.blur.uniforms.t.value = p.small[0].texture; p.blur.uniforms.d.value.set(1 / p.small[0].width, 0); pass(p.blur, p.small[2]); bl(p.small[2], p.small[3], 1.3); bl(p.small[2], p.small[3], 2.2);
    const u = p.mix.uniforms; u.t.value = p.main.texture; u.a.value = p.small[0].texture; u.b.value = p.small[2].texture; u.e.value = expo; u.k.value = golpe; pass(p.mix, null); ren.shadowMap.autoUpdate = auto;
  }
  let ratio = Math.min(self.devicePixelRatio || 1, 2), slow = 0, seen = 0;
  function resize() { const c = ren.domElement; W = c.clientWidth || 1; H = c.clientHeight || 1; ren.setPixelRatio(ratio); ren.setSize(W, H, false); cam.aspect = W / H; if (post) { const w = Math.max(2, W * ratio | 0), h = Math.max(2, H * ratio | 0); post.main.setSize(w, h); post.small.forEach((r, i) => { const k = i < 2 ? 4 : 10; r.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); }); } }
  function lite() { post.main.dispose(); post.small.forEach(r => r.dispose()); post = null; ren.setRenderTarget(null); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; } // sem brilho nem HDR
  function tune(dt) { // aparelho lento: reduz a resolução e a grama até ficar fluido
    seen++; if (seen < 40) return; slow = slow * .95 + dt * .05; if (seen % 60 === 0 && slow > .026) { if (ratio > 1) { ratio = Math.max(1, ratio - .35); resize(); } else if (blades.count > 5000) blades.count = 5000; else if (post) lite(); else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } else if (ratio > .75) { ratio = .75; resize(); } } }

  let S = null, ptr = { p: V(0, 3, 30), t: V(0, 1, 0), f: 34 }, snap = true, lastB = null, kp = null, spotKey = '', lastN = 0;
  function teams(a, b) { if (kicker) free(kicker.root); if (keeper) free(keeper.root); kicker = player(a, { nome: a.jog, num: a.num, pele: a.pele, cab: a.cab, cabc: a.cabc }); keeper = player(b, { gk: true, num: 1, pele: (b.pele + 1) % 6, cab: 0 }); sc.add(kicker.root, keeper.root); ballTex(a.bola); S = { a, b }; wallG.key = ''; kp = null; }
  function newKicker(a) { free(kicker.root); kicker = player(a, { nome: a.jog, num: a.num, pele: a.pele, cab: a.cab, cabc: a.cabc }); sc.add(kicker.root); if (S) S.a = a; }
  function setWall(f, men, jac) {
    const key = men + '|' + jac; if (wallG.key !== key) { while (wallG.children.length) free(wallG.children[0]); wallG.men = []; for (let i = 0; i < men + (jac ? 1 : 0); i++) { const p = player(S.b, { num: [4, 5, 8, 10, 6, 11, 3][i], pele: (S.b.pele + i * 2) % 6, cab: [0, 1, 0, 2, 3, 0, 0][i], cabc: ['#1c130e', '#b9782a', '#3a2112'][i % 3] }); p.root.scale.setScalar([1, 1.03, .98, 1.02, 1, .99, 1][i]); wallG.add(p.root); wallG.men.push(p); } wallG.key = key; }
    wallG.position.set(f.x, 0, f.z); wallG.rotation.y = Math.atan2(-f.d.x, -f.d.z);
  }
  // Agachar com os pés no chão: quanto o quadril desce -> ângulos de coxa e joelho. lift tira o pé do gramado.
  const crouch = (l, drop, z = 0, lift = 0) => { const a = Math.acos(C.clamp(1 - drop / .84, .2, 1)); setLeg(l, -a - lift * .5, a * 2 + lift, z, a + lift * .5); };
  const near = (dt, k) => 1 - Math.exp(-dt * k), headTo = (p, yaw, pitch, dt) => { const q = near(dt, 9); p.head.rotation.y = C.lerp(p.head.rotation.y, C.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -1.25, 1.25), q); p.head.rotation.x = C.lerp(p.head.rotation.x, pitch, q); };
  // ---------- Pés no chão ----------
  // Cada pisada fica presa num ponto do gramado; coxa, joelho e tornozelo são calculados do quadril até ela.
  const IM = new T.Matrix4(), IV = new T.Vector3(), COXA = .43, CANELA = .41, SOLA = .072, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mixA = (a, b, w) => a + (b - a) * w;
  function ikLeg(p, j, x, y, z, pitch, yaw, w = 1) {
    if (w <= .001) return; const l = p.legs[j]; p.hip.updateWorldMatrix(true, false); IV.set(x, y, z).applyMatrix4(IM.copy(p.hip.matrixWorld).invert()).sub(l.h.position);
    const d = Math.max(.001, IV.length()), L = C.clamp(d, .3, .836); IV.multiplyScalar(L / d); const k = Math.acos(C.clamp((L * L - COXA * COXA - CANELA * CANELA) / (2 * COXA * CANELA), -1, 1)), m = COXA + CANELA * Math.cos(k), rz = Math.asin(C.clamp(IV.x / Math.max(.05, m), -.95, .95)), h = wrap(Math.atan2(IV.z, IV.y) - Math.atan2(-CANELA * Math.sin(k), -m * Math.cos(rz)));
    const ry = Math.atan2(p.hip.matrixWorld.elements[8], p.hip.matrixWorld.elements[10]); l.h.rotation.set(mixA(l.h.rotation.x, h, w), 0, mixA(l.h.rotation.z, rz, w)); l.k.rotation.x = mixA(l.k.rotation.x, k, w); l.f.rotation.set(mixA(l.f.rotation.x, C.clamp(pitch - h - k, -1.1, 1), w), C.clamp(wrap(yaw - ry), -.8, .8) * w, mixA(0, -rz * .8 - p.hip.rotation.z, w));
  }
  // o: x, z, yaw do corpo; vx, vz; w = meia largura; S = comprimento do ciclo; b = parte do ciclo com o pé no chão; ph = fase (opcional); lead = perna que pisa na fase 0
  function gait(p, o) {
    const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), home = j => { const s = (j ? 1 : -1) * o.w; return [o.x + cy * s, o.z - sy * s]; }, novo = () => ({ ph: 0, x: o.x, z: o.z, f: [0, 1].map(j => { const h = home(j); return { x: h[0], z: h[1], yaw: o.yaw + (j ? .12 : -.12), y: 0, pit: 0, sw: -1 }; }) });
    let g = p.gt; if (!g || Math.hypot(g.x - o.x, g.z - o.z) > .8) g = p.gt = novo(); g.x = o.x; g.z = o.z; const sp = Math.hypot(o.vx, o.vz), S = o.S, b = o.b, run = o.run || 0; g.ph += sp * o.dt / S; const ph = o.ph ?? g.ph, anda = o.hold || sp > .22;
    g.f.forEach((f, j) => { const h = home(j), open = o.yaw + (j ? 1 : -1) * .12 * (1 - run);
      if (anda) { const q = (((ph + (j === (o.lead || 0) ? 0 : .5)) % 1) + 1) % 1;
        if (q < b) { if (f.sw >= 0) { f.sw = -1; if (o.plant && o.plant.j === j) { f.x = o.plant.x; f.z = o.plant.z; } } const r = q / b; f.y = 0; f.pit = o.hold ? C.lerp(f.pit, 0, .4) : ss((r - .5) / .5) * (.55 + .35 * run) - (r < .16 ? (1 - r / .16) * .22 : 0); }
        else { const u = (q - b) / (1 - b); if (f.sw < 0 || u < f.sw - .2) { f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.p0 = f.pit; } f.sw = u; let tx, tz; if (o.plant && o.plant.j === j) { tx = o.plant.x; tz = o.plant.z; } else { const a = S * ((1 - u) * (1 - b) + b / 2) / Math.max(.01, sp); tx = h[0] + o.vx * a; tz = h[1] + o.vz * a; }
          const e = ss(u); f.x = C.lerp(f.fx, tx, e); f.z = C.lerp(f.fz, tz, e); f.yaw = f.fy + wrap(open - f.fy) * e; f.y = Math.sin(Math.PI * Math.pow(u, .8)) * (.05 + Math.min(.07, S * .04)) + run * .24 * Math.sin(Math.PI * Math.min(1, u * 1.35)) ** 2; f.pit = C.lerp(Math.max(f.p0, .5 * (.4 + run)), -.24, ss(u * 1.15)); } }
      else if (f.sw >= 0) { if (f.fx == null) { f.fx = f.x; f.fz = f.z; f.fy = f.yaw; } f.sw += o.dt / .27; const e = ss(f.sw); f.x = C.lerp(f.x, h[0], Math.min(1, e * .5 + .02)); f.z = C.lerp(f.z, h[1], Math.min(1, e * .5 + .02)); f.yaw += wrap(open - f.yaw) * e * .5; f.y = Math.sin(Math.PI * Math.min(1, f.sw)) * .055; f.pit = C.lerp(f.pit, 0, e); if (f.sw >= 1) { f.sw = -1; f.y = 0; f.fx = null; } }
      else { const dx = h[0] - f.x, dz = h[1] - f.z, d = Math.hypot(dx, dz), atras = dx * sy + dz * cy; f.y = 0; f.pit = C.lerp(f.pit, C.clamp((atras - .16) * 1.8, 0, .9), near(o.dt, 14)); const e = g.f[1 - j], hh = home(1 - j), de = Math.hypot(hh[0] - e.x, hh[1] - e.z); if (e.sw < 0 && d >= de - .001 && (d > .075 || Math.abs(wrap(open - f.yaw)) > .4)) { f.sw = 0; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.p0 = f.pit; } } });
    return g.f;
  }
  function pisa(p, wa = 1, wb = wa) { if (!p.gt) return; p.gt.f.forEach((f, j) => { const t = Math.max(0, f.pit), a = .12 * (1 - Math.cos(t)); ikLeg(p, j, f.x + Math.sin(f.yaw) * a, SOLA + f.y + .12 * Math.sin(t), f.z + Math.cos(f.yaw) * a, f.pit, f.yaw, j ? wb : wa); }); }
  const passo = (v, lado) => C.lerp(C.clamp(.62 + v * .42, .7, 2.3), .58, lado); // passada cresce com a velocidade e encurta de lado

  // Cada homem da barreira tem lugar, passo, tempo de salto e reação próprios. A altura do salto que vale na colisão é C.jumpY.
  function animWall(v, n, b, dt) {
    const off = v.wall.off, men = v.wall.men, sim = v.sim, side = v.spot.deg >= 0 ? 1 : -1, slow = v.replay ? .5 : 1, jt = sim ? sim.wall.jt : null, plan = jt ?? (sim && sim.ai && sim.ai.jump ? sim.ai.jumpN : null);
    const w = wallG, c = Math.cos(w.rotation.y), sn = Math.sin(w.rotation.y), dx = b[0] - w.position.x, dz = b[2] - w.position.z, bx = dx * c - dz * sn, bz = dx * sn + dz * c, gone = n > 0 && bz < -.4, res = v.res, tr = res ? (n - sim.resN) * C.DT : 0;
    if (w.spot !== spotKey) { w.spot = spotKey; w.t = 0; w.men.forEach(m => m.x = null); } w.t += dt; let hitI = -1; if (res === 'wall') { let d = 9; for (let i = 0; i < men; i++) { const e = sim.ev.find(e => e.r === 'wall'), q = Math.abs((e.p[0] - w.position.x) * c - (e.p[2] - w.position.z) * sn - off - (i - (men - 1) / 2) * .52); if (q < d) { d = q; hitI = i; } } }
    w.men.forEach((p, i) => {
      if (i >= men) return lie(p, off, n, gone, dt); const slot = off + (i - (men - 1) / 2) * .52, r = [0, .55, .2, .8, .35, .65][i]; // r = jeito de cada um
      if (p.x == null) { p.x = n > -999 ? slot : off + side * 1.3 + (i - (men - 1) / 2) * .78; p.vx = 0; p.ph = r * 6; p.yaw = 0; } const old = p.x, k = n > -20 ? 14 : 5; p.x += C.clamp((slot - p.x) * near(dt, k), -2.2 * dt, 2.2 * dt); if (n > 0) p.x = C.lerp(p.x, slot, near(dt, 20));
      p.vx = C.lerp(p.vx, (p.x - old) / Math.max(.008, dt), near(dt, 12)); const m = C.clamp(Math.abs(p.vx) / .45, 0, 1), dir = Math.sign(p.vx); p.ph += Math.abs(p.vx) * dt * 2 * PI / .62;
      const tj = jt == null ? -1 : (n - jt) * C.DT - r * .035, air = tj > 0 && tj < .64, y = air ? Math.max(0, 3.13 * tj - 4.9 * tj * tj) * (.95 + r * .12) : 0, fall = tj >= .64 ? .19 * Math.exp(-(tj - .64) * 6) * Math.min(1, (tj - .64) * 22) : 0, pre = plan != null && n > 0 && n <= plan + r * 4 ? ss((n - plan + 16) / 14) : 0;
      let drop = .012 + Math.sin(tick * .04 + r * 9) * .008 + (n > -30 && !gone && tj < 0 ? .05 * ss((n + 30) / 24) : 0) + pre * .13 + fall, bxr = .04 + pre * .22 + fall * 1.3, bzr = Math.sin(tick * .022 + r * 7) * .025, tw = 0, party = res && tr > .35 + r * .3 && (tj < 0 || tj > .8), sd = i % 2 ? 1 : -1;
      sm = near(dt, (air || pre ? 30 : 13) * slow); let hop = 0;
      const guard = () => { // mãos protegendo; quem está na ponta deixa um braço para fora
        if (i % 3 === 1) { setArm(p.arms[0], -.75, .5, -1.75); setArm(p.arms[1], -.62, -.5, -1.6); } else { setArm(p.arms[0], -.42 - y * .5, .28, -.62); setArm(p.arms[1], -.42 - y * .5, -.28, -.62); }
        if (men > 1 && (i === 0 || i === men - 1) && !air) { const o = i ? 1 : 0; setArm(p.arms[o], .1, (o ? 1 : -1) * (.28 + m * .2), -.35); } };
      if (party && res === 'goal') { setArm(p.arms[0], i % 2 ? -.2 : .25, i % 2 ? .35 : -.72, i % 2 ? -2.45 : -.35, 0, i % 2 ? 0 : 1.75); setArm(p.arms[1], i % 2 ? -.2 : .25, i % 2 ? -.35 : .72, i % 2 ? -2.45 : -.35, 0, i % 2 ? 0 : -1.75); bxr = .16 + r * .2; drop += .02; }
      else if (party && i !== hitI) { const h = Math.max(0, Math.sin(tr * 9 + r * 6)) * Math.exp(-tr * .7); hop = h * .14; setArm(p.arms[0], -.3, i % 2 ? -2.5 : -.3, -.5); setArm(p.arms[1], -.3, i % 3 ? 2.4 : .3, -.6 - h * .5); }
      else guard();
      if (i === hitI) { const q = Math.exp(-tr * 3) * Math.min(1, tr * 14); bxr -= .5 * q; drop += .1 * q; if (tr > .2) { setArm(p.arms[0], -.75, .55, -1.5); setArm(p.arms[1], -.75, -.55, -1.5); bxr += .4 * ss((tr - .25) / .4); drop += .07 * ss((tr - .25) / .4); } }
      if (air) { const q = Math.sin(C.clamp(tj / .64, 0, 1) * PI); p.legs.forEach((l, j) => setLeg(l, -.12 - q * .28 * (j === (i % 2) ? 1 : .4), .1 + q * .85 * (j === (i % 2) ? 1 : .55), (j ? .05 : -.05), .55 * q)); bxr = .05 - q * .1; tw = sd * q * .16; drop = 0; }
      else p.legs.forEach((l, j) => { const a = p.ph + j * PI; crouch(l, drop + .02 * m, (j ? 1 : -1) * .07, hop * 2); });
      const goalYaw = gone && (tj < 0 || tj > .72) ? sd * 2.7 : C.clamp(Math.atan2(bx - p.x, Math.max(.5, bz)), -.5, .5) * .6; p.yaw = gone ? p.yaw + (goalYaw - p.yaw) * near(dt, (2.4 + r * 2) * slow) : C.lerp(p.yaw, goalYaw, near(dt, 7));
      p.root.position.set(p.x, y + hop, 0); p.root.rotation.y = p.yaw; to(p.body.rotation, bxr, tw, bzr - p.vx * .06); p.hip.position.y = C.lerp(p.hip.position.y, .93 - (air ? 0 : drop), sm);
      const wy = w.rotation.y + p.yaw; gait(p, { x: w.position.x + p.x * c, z: w.position.z - p.x * sn, yaw: wy, vx: p.vx * c, vz: -p.vx * sn, dt: dt * slow, w: .125 + r * .025, S: .56, b: .6 }); p.solo = C.lerp(p.solo ?? 1, air || hop > .015 ? 0 : 1, air ? 1 : near(dt, 22 * slow)); if (air) p.gt = null;
      p.hip.position.x = Math.sin(tick * .017 + r * 11) * .018 * (1 - m); p.hip.rotation.z = Math.sin(tick * .017 + r * 11) * .03 * (1 - m); pisa(p, p.solo);
      const peek = n < -900 && (w.t + r * 5) % 5.5 < 1.1 && w.t > .8; headTo(p, peek ? sd * 1.2 : Math.atan2(bx - p.x, bz) - p.yaw, res === 'goal' && party ? .4 : gone ? -.05 : air ? -.18 : .05, dt * slow); sm = 1;
    });
  }
  // O "jacaré": ajoelha, deita atrás da barreira e ergue a cabeça depois do chute
  function lie(p, off, n, gone, dt) {
    p.born = p.born == null || p.sk !== spotKey ? 0 : p.born + dt; p.sk = spotKey; const g = n > -40 && n !== -999 ? 1 : ss((p.born - .5) / .9), k = Math.sin(g * PI);
    sm = 1; p.root.position.set(off - .9 * g, 0, -.5); p.hip.position.y = C.lerp(.93, .17, g) - k * .1; p.hip.rotation.z = -PI / 2 * g; setLeg(p.legs[0], .1 * g - k * .9, .2 * g + k * 1.7); setLeg(p.legs[1], -.2 * g - k * .4, .4 * g + k * 1.5); setArm(p.arms[0], -2.7 * g - k * .4, 0, -.3); setArm(p.arms[1], -1 * g, 0, -1.4 * g); p.head.rotation.z = C.lerp(p.head.rotation.z, gone ? .55 : 0, near(dt, 6));
  }
  const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t, ss = t => { t = C.clamp(t, 0, 1); return t * t * (3 - 2 * t); }, WU = 17, CICLO = 2.15;
  function drawKicker(sp, n, st, dt, menu, u, sim) {
    const k = kicker, l = Math.atan2(-sp.x, -sp.z), fx = Math.sin(l), fz = Math.cos(l), rx = -fz, rz = fx; if (!kp) kp = { ...st, m: 0, vl: 0, vb: 0, al: 0, ab: 0, ph: 0, yaw: l, s: 0, plan: null, cel: null, quieto: 0 };
    const q = 1 - Math.exp(-dt * 14), pl = kp.lat, pb = kp.back; kp.lat = C.lerp(kp.lat, st.lat, q); kp.back = C.lerp(kp.back, st.back, q); const idt = 1 / Math.max(.008, dt), vq = 1 - Math.exp(-dt * 9);
    kp.vl = C.lerp(kp.vl, (kp.lat - pl) * idt, vq); kp.vb = C.lerp(kp.vb, (kp.back - pb) * idt, vq); const wv = Math.hypot(kp.vl, kp.vb), sd = Math.sign(st.lat) || -1; kp.m = C.lerp(kp.m, C.clamp(wv / 1.7, 0, 1), vq);
    const live = !!sim, n0 = live ? -(sim.shot.rn || C.RUN) : 0; let e, ft = 0, v = wv;
    if (live) { // mesma conta para quem chuta, quem defende e o replay
      if (!kp.plan || kp.plan.key !== sim.shot) { const p = C.runPlan(sim.shot.l ?? st.lat, sim.shot.b ?? st.back, sim.shot.r || 0, sim.shot.T || 1), want = -PI / 2, dist = Math.max(.2, (1 - kp.s) * p.d - 4.5 * WU * C.DT); let k1 = kp.ph + dist * 2 * PI / CICLO; k1 += Math.atan2(Math.sin(want - k1), Math.cos(want - k1)); if (k1 < kp.ph + .5) k1 += 2 * PI; kp.plan = { ...p, key: sim.shot, a0: kp.ph, a1: k1, s0: p.g, sw: C.planPos(p, Math.max(0, -n0 - WU) * C.DT) }; }
      const p = kp.plan, tt = C.clamp(n - n0, 0, -n0) * C.DT; e = Math.min(1, C.planPos(p, tt)); v = p.v + p.a * tt; const vf = Math.min(5.5, p.v + p.a * p.t), tau = .15; if (n > 0) ft = vf * tau * (1 - Math.exp(-n * C.DT / tau)); kp.ph = C.lerp(p.a0, p.a1, C.clamp((e - p.s0) / Math.max(.02, p.sw - p.s0), 0, 1)); if (n < 34) kp.pos = 0; kp.ph += kp.pos || 0;
    } else { e = u > 0 ? C.runAt(u) : 0; kp.plan = null; const d = Math.hypot(Math.abs(kp.lat) - .3, kp.back - .12), ds = Math.max(0, e - kp.s) * d; if (u > 0) { v = ds * idt; kp.ph += ds * 2 * PI / C.clamp(.75 + v * .4, .9, CICLO); } else kp.ph += wv * dt * 2 * PI / passo(wv, kp.lado || 0); }
    kp.s = e; const back = C.lerp(kp.back, .12, e) - ft, bow = Math.sin(Math.min(1, e) * PI) * .16 * sd, lat = C.lerp(kp.lat, sd * .3, e) + bow; // chega em leve arco
    const slowT = S.slow ? .5 : 1; if (S.joy && live && n > 40) { const q = kp.cel = kp.cel || { v: Math.random() * 3 | 0, t: 0, x: 0, z: 0, yaw: kp.yaw, sp: 0 }; q.t += dt * slowT; const alvo = q.v === 1 ? (q.t < 1.5 ? 2.3 : 0) : q.v === 2 ? (q.t < 1.7 ? 1 : 0) : 0; q.sp = C.lerp(q.sp, alvo, near(dt * slowT, 5)); if (q.v === 1) q.yaw += sd * 2.05 * dt * slowT * ss(q.t / .3) * (q.t < 1.5 ? 1 : Math.exp(-(q.t - 1.5) * 6)); q.x += Math.sin(q.yaw) * q.sp * dt * slowT; q.z += Math.cos(q.yaw) * q.sp * dt * slowT; } else if (!live || n < 30) kp.cel = null; const cel = kp.cel;
    const ox = k.root.position.x, oz = k.root.position.z; k.root.position.set(sp.x - fx * back + rx * lat + (cel ? cel.x : 0), 0, sp.z - fz * back + rz * lat + (cel ? cel.z : 0));
    const ball = cel ? cel.yaw : l - Math.atan2(-kp.lat, kp.back) * .75 * (1 - e * .8), go = Math.atan2(-kp.vb * fx + kp.vl * rx, -kp.vb * fz + kp.vl * rz), want = !live && !u && kp.m > .2 ? turn(ball, go, .7 * kp.m) : ball; kp.yaw = menu ? want : turn(kp.yaw, want, 1 - Math.exp(-dt * 10)); k.root.rotation.y = kp.yaw;
    const ki = sd < 0 ? 0 : 1, K = k.legs[ki], P = k.legs[1 - ki], aK = k.arms[ki], aP = k.arms[1 - ki], sK = ki ? 1 : -1, idle = Math.sin(tick * .045), slowmo = S.slow ? .45 : 1; sm = menu ? 1 : 1 - Math.exp(-dt * 24 * slowmo); let y = .93, bx = .04, by = 0, bz = 0, hy = 0, hx = menu ? 0 : .1;
    let hop = 0; const kick = live && n > -WU, s = Math.sin(kp.ph), c = Math.cos(kp.ph);
    if (kick) { sm = 1 - Math.exp(-dt * 38 * slowmo); // armada, contato e saída
      const a = ss((n + WU) / WU), f = ss(n / 26), z = ss((n - 30) / 46); let h, kn; if (n < 0) { h = C.lerp(.75, -.12, a * a * a); kn = C.lerp(1.15, .3, Math.pow(a, 5)) + Math.sin(a * PI) * .75; } else { h = C.lerp(-.12, -1.35, f); kn = C.lerp(.3, .08, Math.min(1, f * 3)); }
      setLeg(K, C.lerp(h, -.06, z), C.lerp(kn, .12, z), sK * .2 * (1 - z), n < 12 ? .55 : null); setLeg(P, C.lerp(C.lerp(-.5, .2, ss((n + WU) / 40)), .04, z), C.lerp(.38, .1, z), -sK * .05); y -= .075 * Math.exp(-(((n + 8) / 16) ** 2));
      setArm(aP, C.lerp(C.lerp(.45, -.7, n < 0 ? a * .5 : .5 + f * .5), .1, z), -sK * C.lerp(1.35, .22, z), -.45); setArm(aK, C.lerp(C.lerp(-.6, .8, n < 0 ? a * .5 : .5 + f * .5), .1, z), sK * C.lerp(.55, .2, z), -.7); bx = C.lerp(C.lerp(-.1, .3, ss((n + WU) / 34)), .05, z); by = -sK * C.lerp(C.lerp(.55, -.45, ss((n + WU) / 32)), 0, z); hy = -by * .72; bz = -sK * .2 * (1 - z); y -= .055 * (1 - z); hx = C.lerp(.35, .02, z);
      if (cel) { const t = cel.t, j = ss(t / .28), w = Math.min(1, cel.sp / 1.6); hx = -.12;
        if (cel.v === 0) { const o = Math.sin(t * 7.6), amp = Math.exp(-Math.max(0, t - .8) * 1.1); hop = Math.max(0, o) * .24 * amp * j; y -= Math.max(0, -o) * .1 * amp * j; const so = .5 + .5 * o; setArm(aK, C.lerp(-1, -2.75, so) * j, sK * .12, C.lerp(-1.9, -.5, so) * j); setArm(aP, C.lerp(-.6, -1.1, so) * j, -sK * .3, -1.9 * j); bx = .16 - so * .22; } // soco no ar
        else if (cel.v === 1) { const g = Math.sin(kp.ph) * .08 * w; setArm(k.arms[0], .1, (-1.45 + g) * j, -.12); setArm(k.arms[1], .1, (1.45 + g) * j, -.12); bz = -sd * .17 * w; bx = .12 * w; } // aviãozinho, vira para a câmera
        else { const o = Math.sin(t * 5) * .1; setArm(k.arms[0], -.35, (-2.75 + o) * j, -.15); setArm(k.arms[1], -.35, (2.75 + o) * j, -.15); bx = -.1; hx = -.42; } } // braços para o céu
      else if (S.sad && n > 60) { const j = ss((n - 60) / 45); hx = C.lerp(hx, .5, j); if (sim.resN % 2) { setArm(k.arms[0], -.2, .35, -2.45); setArm(k.arms[1], -.2, -.35, -2.45); bx = C.lerp(bx, .1, j); } else { bx = C.lerp(bx, .78, j); y -= .12 * j; setArm(k.arms[0], -.95, -.12, -.35); setArm(k.arms[1], -.95, .12, -.35); } } } // mãos na cabeça ou nos joelhos
    else if (live || u > 0) { const w = C.clamp(v / 4.2, .25, 1), lift = (x) => Math.max(0, x); // passada proporcional à velocidade: o pé não patina
      setLeg(K, -.12 * w - s * .82 * w, .22 + lift(c) * 1.45 * w + lift(-s) * .12); setLeg(P, -.12 * w + s * .82 * w, .22 + lift(-c) * 1.45 * w + lift(s) * .12);
      setArm(aK, .05 + s * .85 * w, sK * .13, -.5 - .85 * w); setArm(aP, .05 - s * .85 * w, -sK * .13, -.5 - .85 * w); bx = .08 + .17 * w; by = sK * s * .2 * w; hy = -sK * s * .13 * w; bz = sK * c * .03 * w; y += -.05 * w - .03 * w * Math.cos(2 * (kp.ph - 2.7)); }
    else { const w = kp.m; setLeg(K, -.05 - s * .5 * w, .1 + Math.max(0, c) * .85 * w, sK * .08 * (1 - w)); setLeg(P, .02 + s * .5 * w, .08 + Math.max(0, -c) * .85 * w, -sK * .08 * (1 - w));
      if (menu) { setArm(k.arms[0], .25, -.72, -.35, 0, 1.75); setArm(k.arms[1], .05, .16 + idle * .02, -.25); k.head.rotation.y = idle * .15; } else { setArm(aK, .08 + s * .5 * w, sK * (.17 + idle * .02), -.3 - w * .35); setArm(aP, .08 - s * .5 * w, -sK * (.17 + idle * .02), -.3 - w * .35); by = sK * s * .1 * w; hy = -sK * s * .07 * w; } y += w * (.014 * Math.cos(2 * (kp.ph - 3.5)) - .014) - .012 + idle * .004;
      if (!menu) { kp.quieto = w > .12 ? 0 : kp.quieto + dt; const t = kp.quieto; if (t > 1.6) { const c1 = (t - 1.6) % 11, a = ss(c1 / .5) * (1 - ss((c1 - 4.2) / .5)), h = ss((c1 - 5.4) / .4) * (1 - ss((c1 - 7) / .4)); // parado: mãos na cintura, depois solta os braços e respira fundo
        if (a > .01) { setArm(k.arms[0], C.lerp(.08, .3, a), C.lerp(-.17, -.8, a), C.lerp(-.3, -.4, a), 0, 1.75 * a); setArm(k.arms[1], C.lerp(.08, .3, a), C.lerp(.17, .8, a), C.lerp(-.3, -.4, a), 0, -1.75 * a); } if (h > .01) { const q = Math.sin(t * 17) * .16 * h; setArm(k.arms[0], .05 + q, -.24 - q * .5, -.35 + q); setArm(k.arms[1], .05 - q, .24 + q * .5, -.35 - q); y += .008 * h; bx -= .05 * h; } hx = .1 - .16 * ss((c1 - 1) / .6) * (1 - ss((c1 - 3.6) / .5)); } } }
    // peso: inclina na arrancada e freia para trás; em pé, o quadril passa de uma perna para a outra
    const nx = (k.root.position.x - ox) * idt, nz = (k.root.position.z - oz) * idt, sal = Math.hypot(k.root.position.x - ox, k.root.position.z - oz) > .8 || menu, wx = sal ? 0 : nx, wz = sal ? 0 : nz, Y = kp.yaw, fr = wx * Math.sin(Y) + wz * Math.cos(Y), la = wx * Math.cos(Y) - wz * Math.sin(Y); kp.al = C.lerp(kp.al, la, near(dt, 5)); kp.ab = C.lerp(kp.ab, fr, near(dt, 5)); const vt = Math.hypot(wx, wz); kp.lado = C.lerp(kp.lado || 0, vt > .2 ? Math.abs(la) / vt : 0, near(dt, 8));
    if (!kick && !menu) { bx += C.clamp((fr - kp.ab) * .11, -.14, .2); bz -= C.clamp((la - kp.al) * .1, -.14, .14); } const manso = menu || kick ? 0 : (1 - Math.min(1, vt)) * Math.sin(tick * .016); k.hip.position.x = C.lerp(k.hip.position.x, manso * .025, near(dt, 6));
    to(k.body.rotation, bx, by, bz - manso * .03); to(k.hip.rotation, 0, hy, manso * .035 + (kick ? 0 : sK * c * .035 * Math.min(1, vt / 2))); if (!menu) to(k.head.rotation, hx - bx * .6, -by * .7, 0); else k.head.rotation.x = 0; k.hip.position.y = C.lerp(k.hip.position.y, y, sm); k.root.position.y = hop; sm = 1; if (menu) { k.gt = null; return k.root.position; }
    const run = C.clamp((vt - 1.7) / 2, 0, 1), F = (kp.ph + PI / 2) / (2 * PI), corre = live || u > 0, dts = dt * slowT, lx = Math.cos(l), lz = -Math.sin(l), P1 = 1 - ki;
    if (corre && n < 34) { const p = kp.plan, falta = p ? (p.a1 - kp.ph) / (2 * PI) : 9, S1 = p && p.sw > p.s0 + .02 ? 2 * PI * p.d * (p.sw - p.s0) / Math.max(.5, p.a1 - p.a0) : C.clamp(.75 + vt * .4, .9, CICLO); // o pé de apoio pisa ao lado da bola
      const ap = falta < .66 ? { j: P1, x: sp.x + lx * -sK * .29 - fx * .03, z: sp.z + lz * -sK * .29 - fz * .03 } : null; gait(k, { x: k.root.position.x, z: k.root.position.z, yaw: kick ? l : kp.yaw, vx: wx, vz: wz, dt: dts, w: .1, S: S1, b: C.lerp(.6, .36, run), run, ph: F, lead: P1, hold: kick, plant: ap });
      if (kick) { const f = k.gt.f[P1]; if (ap && n < 4) { f.x = ap.x; f.z = ap.z; } f.y = 0; f.pit = ss((n - 6) / 22) * .95; f.sw = -1; pisa(k, P1 ? 0 : 1 - ss((n - 24) / 10), P1 ? 1 - ss((n - 24) / 10) : 0); const wc = Math.exp(-((n / 5.5) ** 2)), kf = V(0, 0, 0); k.root.updateMatrixWorld(true); K.f.getWorldPosition(kf); if (kf.y < .09) ikLeg(k, ki, kf.x, .09, kf.z, .5, l + sK * -.35, 1); ikLeg(k, ki, sp.x - fx * .17, .1, sp.z - fz * .17, .5, l + sK * -.35, wc); k.volta = 0; } else pisa(k); }
    else if (hop > .015) { k.gt = null; }
    else { if (live && k.volta === 0) { k.volta = 1; const w = V(0, 0, 0); k.gt = null; gait(k, { x: k.root.position.x, z: k.root.position.z, yaw: kp.yaw, vx: 0, vz: 0, dt: 0, w: .12, S: 1, b: .6 }); for (const j of [0, 1]) { k.legs[j].f.getWorldPosition(w); const f = k.gt.f[j]; f.x = w.x; f.z = w.z; f.y = Math.max(0, w.y - SOLA); } k.gt.f[ki].sw = .35; k.gt.f[ki].fx = k.gt.f[ki].x; k.wk = 0; } // depois do chute, a perna desce e ele se equilibra em passos curtos
      const S1 = passo(vt, kp.lado); if (live) { const a = vt * dt * 2 * PI / S1; kp.pos = (kp.pos || 0) + a; kp.ph += a; } gait(k, { x: k.root.position.x, z: k.root.position.z, yaw: kp.yaw, vx: wx, vz: wz, dt: dts, w: C.lerp(.12, .14, kp.lado), S: S1, b: C.lerp(.62, .42, run), run: run * .7, ph: F, lead: P1 }); k.wk = live ? Math.min(1, (k.wk ?? 1) + dts * 7) : 1; pisa(k, k.wk); }
    return k.root.position;
  }
  let ks = null;
  function drawKeeper(v, k, n, ball, dt) {
    const g = keeper, slow = v.replay ? .5 : 1, sim = v.sim, d = k.dive && n >= k.dive.n ? k.dive : null, p = C.pose(k, n), wallS = v.spot.deg >= 0 ? 1 : -1;
    if (!ks || ks.key !== spotKey || ks.who !== g) ks = { key: spotKey, who: g, x: k.x + (n === -999 ? wallS * .9 : 0), vx: 0, ph: 0, yaw: 0, t: 0, n, off: 0 }; if (n < ks.n - 4) { ks.x = k.x; ks.vx = ks.off = 0; ks.snap = 1; } ks.n = n; ks.t += dt;
    // passos laterais: o corpo persegue a posição real; depois do salto, a diferença some no ar
    if (!d) { const o = ks.x, mv = (k.x - ks.x) * near(dt, n > 0 ? 24 : 9); ks.x += n > 0 ? mv : C.clamp(mv, -3.4 * dt, 3.4 * dt); ks.vx = C.lerp(ks.vx, (ks.x - o) / Math.max(.008, dt), near(dt, 14)); ks.off = ks.x - k.x; } else ks.off *= Math.exp(-dt * 14 * slow);
    const res = v.res, tr = res ? (n - sim.resN) * C.DT : 0, bearing = Math.atan2(ball[0] - ks.x, Math.max(.6, ball[2])); sm = ks.snap ? 1 : near(dt, (d ? 34 : 15) * slow); ks.snap = 0; const A = g.arms, G = g.legs; let hy, z = 0, rx = 0, tw = 0, hx = -.12, lift = 0, yaw = bearing * .7, X = ks.x, face = null; g.hug = 0;
    if (!d) {
      const m = C.clamp(Math.abs(ks.vx) / .5, 0, 1), dir = Math.sign(ks.vx) || 1; ks.ph += Math.abs(ks.vx) * dt * 2 * PI / .66; const set = n > -999 ? ss((n + 34) / 26) : 0, bob = Math.sin(tick * .17) * (1 - set), split = n > -16 && n < 6 ? Math.sin((n + 16) / 22 * PI) : 0; // saltito de preparação no instante do chute
      let drop = .1 + bob * .014 + set * .1 - split * .06, relax = 0; lift = split * .05 + Math.max(0, bob) * .012; rx = .28 + set * .16; z = -ks.vx * .07;
      setArm(A[0], -.7 + set * .15 + bob * .05, -(.62 + set * .38), -1 + set * .35); setArm(A[1], -.7 + set * .15 - bob * .05, .62 + set * .38, -1 + set * .35);
      if (n === -999 && ks.t > .5 && ks.t < 2.3) { const i = wallS > 0 ? 1 : 0, s = i ? 1 : -1, wv = Math.sin(ks.t * 11) * .22; setArm(A[i], -1.45, s * (.75 + wv), -.12); setArm(A[1 - i], -1.75, -s * -.25, -1.9); drop = .03; rx = .06; } // arruma a barreira no grito
      else if (n === -999 && ks.t % 7 > 5.8) { const c = Math.abs(Math.sin(ks.t * 9)); setArm(A[0], -1.05, .12 - c * .3, -.75); setArm(A[1], -1.05, -.12 + c * .3, -.75); drop = .06; rx = .14; } // bate as luvas
      if (res) { relax = ss((tr - .15) / .4); drop = C.lerp(drop, .02, relax); rx = C.lerp(rx, .05, relax); if (relax > .1) { if (res === 'goal') { setArm(A[0], .25, -.72, -.35, 0, 1.75); setArm(A[1], .25, .72, -.35, 0, -1.75); face = .45; rx = .16; } else if (res === 'save') { if (sim.b.held) { g.hug = relax; hug(A); } else { setArm(A[0], -1.5, -.25, -1.6 + Math.sin(tr * 12) * .35); setArm(A[1], -1.5, .25, -1.6 - Math.sin(tr * 12) * .35); } } else { setArm(A[0], -.9, -.5, -.35 + Math.sin(tr * 7) * .12); setArm(A[1], -.9, .5, -.35 + Math.sin(tr * 7) * .12); } } }
      hy = .93 - drop - .035 * (1 - relax); G.forEach((l, i) => { const s = i ? 1 : -1; crouch(l, drop, s * (.2 + set * .08 - relax * .12), split * .25); }); ks.solo = split > .05 ? 0 : 1; ks.abre = .25 + set * .07 - relax * .1;
    } else {
      ks.solo = -1; const tt = (n - d.n) * C.DT, dx = d.x - k.x, sd = Math.sign(dx) || 1, tl = tt - C.landT(k), e = p.e; X = p.bx + ks.off; hy = p.by; yaw = bearing * .7 * (1 - e);
      const push = Math.sin(C.clamp(tt / .16, 0, 1) * PI), held = sim.b.held && res === 'save', ang = Math.atan2(p.ax, p.ay) * e;
      if (Math.abs(dx) < .75) { // bola perto do corpo: agacha para a baixa, salta para a alta
        const low = ss((1.15 - d.y) / .5), u = Math.min(1, tt / .16), end = tl > 0 ? ss((tl - .25) / .5) : 0; X = C.lerp(k.x, k.x + dx * .7, u) + ks.off; const top = Math.max(0, p.by - .93) * (1 - low), drop = (low * .44 * u + (1 - low) * (push * .16 + (tl > 0 ? .2 * Math.exp(-tl * 6) * Math.min(1, tl * 20) : 0))) * (1 - end) + .04; hy = .93 - drop; lift = top; z = -sd * .16 * u * (1 - end); rx = C.lerp(.2, .85, low) * (1 - end) * u;
        G.forEach((l, i) => { const s = i ? 1 : -1; top > .04 ? setLeg(l, i ? -.45 : .1, i ? .85 : .35, s * .1, .5) : crouch(l, drop, s * (.12 + low * .22 * u)); }); if (end < .5 && !held) { const a = u * (1 - end); setArm(A[0], C.lerp(C.lerp(-.6, -.1, a), -.75, low), -C.lerp(.6, C.lerp(3.3, .12, low), a), C.lerp(-.8, -.12, a)); setArm(A[1], C.lerp(C.lerp(-.6, -.1, a), -.75, low), C.lerp(.6, C.lerp(3.3, .12, low), a), C.lerp(-.8, -.12, a)); } else held ? hug(A) : (setArm(A[0], -.5, -.35, -.9), setArm(A[1], -.5, .35, -.9)); if (held) g.hug = ss((tr - .05) / .3);
      } else {
        const down = tl > 0, up = down && !(res === 'goal' && tl < 1.5) && res ? ss((tl - .6) / .9) : 0, fly = 1 - (down ? ss(tl / .22) : 0), slide = down ? sd * .32 * (1 - Math.exp(-tl * 5)) : 0, bounce = down ? .06 * Math.exp(-tl * 9) * Math.abs(Math.sin(tl * 17)) : 0, reach = ss(e * 1.5), T0 = sd > 0 ? 0 : 1, B0 = 1 - T0, sT = T0 ? 1 : -1, kn = Math.sin(up * PI); // T0 = lado de cima, B0 = lado de baixo
        const off0 = 1 - ss(e * 1.7); X += slide; hy = C.lerp(C.lerp(p.by, .73, off0) + bounce, .92, up) - kn * .06; z = -ang * (1 - up); tw = -sd * .3 * e * fly; rx = .3 * (1 - e) + (down ? .22 : -.12 * e) * (1 - up) + kn * .35; hx = -.25 * fly;
        // impulsão com a perna do lado da bola; a de cima sobe com o joelho dobrado; no chão as duas se recolhem
        setLeg(G[B0], C.lerp(C.lerp(.28, -.7, off0), -.4, 1 - fly) - kn * .7, C.lerp(C.lerp(.1, 1.4, off0), .75, 1 - fly) * (1 - up) + kn * 1.5, (B0 ? 1 : -1) * .1, C.lerp(.6 * fly, .7, off0)); setLeg(G[T0], C.lerp(-.95, -.55, 1 - fly) * (1 - up) - kn * .9, C.lerp(1.35, .95, 1 - fly) * (1 - up) + kn * 1.1, sT * C.lerp(.16, .04, 1 - fly), .3 * fly);
        if (held) { g.hug = ss((tl + .12) / .25); } if (g.hug > .3) hug(A);
        else if (down && res === 'goal') { const hit = Math.max(0, Math.sin((tl - .5) * 11)) * (tl > .5 && tl < 1.4 ? 1 : 0); setArm(A[B0], -.4, -sT * 2.5, -.5); setArm(A[T0], -1.1 - hit * .7, sT * .35, -.7); hx = .4; } // soca o gramado
        else { const r = reach * (1 - ss((tl - .25) / .4)); setArm(A[B0], C.lerp(-.7, .02, r), -sT * C.lerp(.62, 3.34, r), C.lerp(-1, -.05, r)); setArm(A[T0], C.lerp(-.7, -.12, r), sT * C.lerp(.62, 3.28, r), C.lerp(-1, -.16, r)); }
      }
    }
    ks.yaw = C.lerp(ks.yaw, yaw, near(dt, 10 * slow)); g.root.position.set(X, lift, .35); g.root.rotation.y = ks.yaw; g.hip.rotation.z = d ? z : C.lerp(g.hip.rotation.z, 0, sm); g.hip.position.y = C.lerp(g.hip.position.y, hy, d ? Math.max(sm, near(dt, 60)) : sm);
    to(g.body.rotation, rx, tw, d ? 0 : z); if (ks.solo >= 0) { gait(g, { x: X, z: .35, yaw: ks.yaw, vx: ks.vx, vz: 0, dt: dt * slow, w: ks.abre, S: .5 + Math.min(.25, Math.abs(ks.vx) * .1), b: .56 }); ks.wg = C.lerp(ks.wg ?? 1, ks.solo, near(dt, 26 * slow)); pisa(g, ks.wg); }
    else if (d && g.gt) { const tt = (n - d.n) * C.DT, perto = Math.abs(d.x - k.x) < .75, B = d.x > k.x ? 1 : 0, w = perto ? (lift > .03 ? 0 : 1 - ss((tt - .7) / .3)) : 1 - ss((tt - .1) / .14); if (!perto) g.gt.f[B].pit = ss(tt / .2) * .9; pisa(g, perto || B === 0 ? w : 0, perto || B === 1 ? w : 0); if (tt > 1.1) g.gt = null; } // a perna de impulso empurra o chão antes de sair
    headTo(g, d && Math.abs(z) > .4 ? 0 : bearing - ks.yaw, face ?? hx - rx * .6, dt * slow); sm = 1;
    if (g.hug > 0) { g.root.updateMatrixWorld(true); g.chest = g.body.localToWorld(V(0, .3, .3)); }
  }
  const hug = A => { setArm(A[0], -.85, .32, -1.45); setArm(A[1], -.85, -.32, -1.45); };
  // v: {spot, wall, k, sim, stance, aim, path, joy, res, menu, replay}
  function draw(v, dt) {
    tick += dt * 60; U.uT.value += dt; U.uJ.value = C.lerp(U.uJ.value, v.joy && !calm ? 1 : 0, Math.min(1, dt * 4)); if (led && !calm) led.offset.x += dt * .012; if (dt < .09) tune(dt);
    const sp = v.spot, n = v.sim ? v.sim.n : -999, b = v.sim ? v.sim.b : null, key = sp.x + '|' + sp.z + '|' + grass.tier; if (key !== spotKey) { spotKey = key; grass(sp); } S.joyT = v.joy ? (S.joyT || 0) + dt * 60 : 0; S.joy = v.joy && !calm; S.sad = v.res && v.res !== 'goal'; S.byKeeper = v.res === 'save'; S.slow = !!v.replay;
    wallG.visible = !v.menu; keeper.root.visible = !v.menu; if (!v.menu) { setWall(C.wallFrame(sp, 0), v.wall.men, v.wall.jac); const bp = b ? b.p : [sp.x, C.R, sp.z]; animWall(v, n, bp, dt); drawKeeper(v, v.sim ? v.sim.k : v.k, n, bp, dt); }
    const kpos = drawKicker(sp, n, v.stance, dt, v.menu, v.run || 0, v.sim);
    if (!calm) stad.children.forEach(o => { if (o.flag != null) o.rotation.set(0, Math.sin(tick * .03 + o.flag) * .5, Math.sin(tick * (.04 + U.uJ.value * .06) + o.flag * 2) * .4); if (o.kite) { o.position.x += Math.sin(tick * .012 + o.kite * 2) * .012; o.position.y += Math.cos(tick * .017 + o.kite) * .01; } });
    if (b && b.held && v.sim.k) { const q = C.pose(v.sim.k, n); b.p[0] = q.hx; b.p[1] = Math.max(.15, q.hy); b.p[2] = .5; if (keeper.hug) { const h = keeper.chest; b.p[0] = C.lerp(b.p[0], h.x, keeper.hug); b.p[1] = C.lerp(b.p[1], h.y, keeper.hug); b.p[2] = C.lerp(b.p[2], h.z, keeper.hug); } }
    const p = b ? b.p : [sp.x, C.R, sp.z]; ballM.position.set(...p); if (v.menu) { const l = Math.atan2(-sp.x, -sp.z); ballM.position.set(kpos.x + Math.sin(l + .75) * .5, C.R, kpos.z + Math.cos(l + .75) * .5); }
    if (b && n > 0 && !b.held && lastN !== n) { ballM.rotation.x -= .11 * (v.replay ? .5 : 1); ballM.rotation.y += v.sim.shot.c * .3; } if (n > 0 && lastN <= 0 && n < 30) burst(p); lastN = n;
    if (b && n > 0 && !b.held) { lastB = lastB || []; lastB.unshift(V(...p)); lastB.length = Math.min(lastB.length, 30); } else if (n <= 0) lastB = null; ribbon(v.sim && v.sim.shot.q === 0, v.sim && v.sim.res && n > v.sim.resN + 45);
    aimM.visible = !!v.aim; if (v.aim) { aimM.position.set(v.aim.x, v.aim.y, .02); aimM.scale.setScalar(1.15 + Math.sin(tick * .1) * .06); }
    readM.visible = !!v.read; if (v.read) { readM.position.set(v.read.x, v.read.y, .45); readM.scale.setScalar(.3 + v.read.e * .75); readM.children.forEach((m, i) => { if (i) { m.material.color.copy(v.read.falta < .1 ? HOT : GOOD); if (i === 2) m.scale.setScalar(.3 / readM.scale.x); } }); }
    dots.forEach((m, i) => { const q = v.path && v.path[i]; m.visible = !!q; if (q) { m.position.set(...q); m.scale.setScalar(C.lerp(.7, 1.7, 1 - q[2] / sp.z)); m.material.opacity = 1 - i / v.path.length * .6; } });
    mark.visible = !!v.aim; if (v.aim) { const l = Math.atan2(sp.x, sp.z), m = (C.NEAR + C.FAR) / 2; mark.position.set(sp.x + Math.sin(l) * m, .012, sp.z + Math.cos(l) * m); mark.rotation.z = l; mark.pin.position.set(kp.lat, -(kp.back - m), 0); mark.pin.visible = !v.run; mark.ring.material.color.copy(v.weak ? HOT : GOOD); mark.arr.forEach(a => a.visible = !v.go); mark.go.visible = !!v.go; if (v.go) { mark.go.position.set(v.go.lat, -(v.go.back - m), .02); mark.go.scale.setScalar(1 + Math.sin(tick * .2) * .12); } }
    golpe = Math.max(0, golpe - dt * 2.2); bumpNet(b); stepParts(dt); camera(v, p, n, dt); sombras(v, ballM.position.toArray()); stepFx(dt, v, n); output();
  }
  function ribbon(hot, off) { trail.visible = !!lastB && lastB.length > 2 && !off; if (!trail.visible) return; const P = trail.geometry.attributes.position, K = trail.geometry.attributes.color, N = lastB.length, dir = V(), side = V(), c = hot ? [1, .25, .03] : [.75, .85, .9]; for (let i = 0; i < 30; i++) { const a = lastB[Math.min(i, N - 1)], b = lastB[Math.min(i + 1, N - 1)]; if (i < N - 1) { dir.subVectors(a, b); side.crossVectors(dir, V().subVectors(cam.position, a)); if (side.lengthSq() > 1e-9) side.normalize(); } const w = .1 * (1 - i / 30), f = i < N ? Math.pow(1 - i / N, 1.6) * (hot ? .9 : .5) : 0; P.setXYZ(i * 2, a.x + side.x * w, a.y + side.y * w, a.z + side.z * w); P.setXYZ(i * 2 + 1, a.x - side.x * w, a.y - side.y * w, a.z - side.z * w); K.setXYZ(i * 2, c[0] * f, c[1] * f, c[2] * f); K.setXYZ(i * 2 + 1, c[0] * f, c[1] * f, c[2] * f); } P.needsUpdate = K.needsUpdate = true; }
  const spawn = (m, p, v, c, s, g, life) => { m.visible = true; m.position.set(...p); m.v = v; m.g = g; m.life = life; m.scale.set(...s, 1); m.material.color.copy(col(c)); m.rotation.set(rnd(0, 6), rnd(0, 6), 0); };
  function burst(p) { poeira(p, LOOK[grass.tier].dirt ? 12 : 6, LOOK[grass.tier].dirt ? cor('#b98a5c') : cor('#9db07a'), .9, .3, LOOK[grass.tier].dirt ? .4 : .22); if (!calm) shake = Math.max(shake, .16); const g = LOOK[grass.tier].dirt ? ['#a5713f', '#8a5a30', '#6b8d3a'] : ['#3b853e', '#2f7434', '#6b4a2a']; for (let i = 0; i < 26; i++) spawn(parts[i], [p[0], .05, p[2]], [rnd(-1.4, 1.4), rnd(1, 3.4), rnd(-2.4, .6)], g[i % 3], [rnd(.02, .05), rnd(.03, .07)], 9.8, 1); }
  function confetti(cols) { shake = .5; if (calm) return; parts.forEach((m, i) => { if (i > 25) spawn(m, [C.gauss() * 4.5, rnd(4, 9), rnd(.5, 7)], [rnd(-.4, .4), -rnd(1, 2.4), rnd(-.3, .3)], cols[i % cols.length], [.12, .19], 0, 6); }); }
  function stepParts(dt) { for (const m of parts) if (m.visible) { m.v[1] -= m.g * dt; m.position.x += m.v[0] * dt; m.position.y += m.v[1] * dt; m.position.z += m.v[2] * dt; m.rotation.x += dt * 5; m.rotation.y += dt * 4; m.life -= dt; if (m.position.y < 0 || m.life < 0) m.visible = false; } }
  function camera(v, p, n, dt) {
    const s = v.spot, L = Math.hypot(s.x, s.z), ux = s.x / L, uz = s.z / L, a = cam.aspect; let P, Q, fov, rate = 6;
    if (v.cam) { P = V(...v.cam[0]); Q = V(...v.cam[1]); fov = v.cam[2]; rate = 999; } // usado só nos testes
    else if (v.menu) { const k = kicker.root.position, l = Math.atan2(ux, uz) + (v.menu.a || 0), tall = a < .95, d = tall ? 4.9 : 4.1; P = V(k.x + Math.sin(l) * d, 1.35, k.z + Math.cos(l) * d); const r = tall ? 0 : -.95 * Math.min(1.25, a / 1.5); Q = V(k.x + Math.cos(l) * r, tall ? .45 : 1.02, k.z - Math.sin(l) * r); fov = 34; rate = 9; }
    else if (v.replay) { const sd = s.x >= 0 ? -1 : 1; P = V(sd * 3, 1.75, -4.9); Q = V(p[0] * .8, C.lerp(1.1, p[1], .55), Math.max(p[2], 1.5)); fov = a < 1 ? 62 : 44; rate = 14; }
    else { const go = n > 0 && !calm ? C.clamp(n / 130, 0, 1) : 0, e = go * go * (3 - 2 * go), h = 2 * Math.atan(Math.tan(.262) / a) * 57.3; fov = Math.min(60, Math.max(33, h)); const off = kp ? kp.lat * .55 * (1 - e) : 0; P = V(s.x + ux * 12.8 + uz * off - s.x * e * .5, C.lerp(4.7, 3.5, e), s.z + uz * 12.8 - ux * off - s.z * e * .5); const g = V(-ux, 0, -uz); Q = P.clone().add(g.multiplyScalar(20)); let tilt = C.lerp(a < .8 ? 17.5 : 11.2, a < .8 ? 10 : 7.5, e);
      if (v.def) { const f = n > -999 && !calm ? C.clamp((n + 20) / 95, 0, 1) : 0, w = f * f * (3 - 2 * f), hf = C.lerp(21, 17.5, w), vf = 2 * Math.atan(Math.tan(hf / 114.6) / a) * 57.3; fov = Math.min(a < .8 ? 44 : 60, Math.max(C.lerp(27, 19, w), vf)); tilt = C.lerp(a < .8 ? 14 : 11.5, a < .8 ? 9.5 : 8.5, w); } // na defesa, mais perto do gol
      Q.y = P.y - 20 * Math.tan(tilt / 57.3); }
    const q = snap ? 1 : 1 - Math.exp(-dt * rate); ptr.p.lerp(P, q); ptr.t.lerp(Q, q); ptr.f = C.lerp(ptr.f, fov, q); snap = false; shake = Math.max(0, shake - dt * 1.4); const k = calm ? 0 : shake * .09;
    cam.position.set(ptr.p.x + rnd(-k, k), ptr.p.y + rnd(-k, k), ptr.p.z); cam.fov = ptr.f; cam.updateProjectionMatrix(); cam.lookAt(ptr.t); cam.updateMatrixWorld();
  }
  const ray = new T.Raycaster(), at = (x, y) => { ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); return ray.ray; };
  function pick(x, y, z = 0) { const { origin: o, direction: d } = at(x, y), t = (z - o.z) / d.z; return { x: o.x + d.x * t, y: o.y + d.y * t }; }
  function ground(x, y, s) { const { origin: o, direction: d } = at(x, y), t = -o.y / Math.min(-.02, d.y), X = o.x + d.x * t - s.x, Z = o.z + d.z * t - s.z, L = Math.hypot(s.x, s.z), ux = s.x / L, uz = s.z / L; return { lat: X * uz - Z * ux, back: X * ux + Z * uz }; }
  function onScreen(x, y, z) { const q = V(x, y, z).project(cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H }; }
  const _k = () => ({ x: kicker.root.position.x, z: kicker.root.position.z, j: [kicker.legs[0].h.rotation.x, kicker.legs[0].k.rotation.x, kicker.legs[1].h.rotation.x, kicker.legs[1].k.rotation.x, kicker.arms[0].s.rotation.x, kicker.arms[1].s.rotation.x] }); // usado só nos testes
  const _w = () => ({ k: [keeper.root.position.x, keeper.hip.position.y + keeper.root.position.y, keeper.hip.rotation.z, ...keeper.legs.flatMap(l => [l.h.rotation.x, l.k.rotation.x])], w: wallG.men.map(m => [m.root.position.x, m.root.position.y]) }); // idem
  const _p = () => kicker.legs.flatMap(l => l.f.getWorldPosition(V(0, 0, 0)).toArray()); // idem: tornozelos
  return { _k, _w, _p, _lite: lite, init, resize, stadium, teams, newKicker, draw, pick, ground, onScreen, confetti, hit: k => shake = k, fx, cut: () => { snap = true; lastB = null; }, lum, SKIN };
})();
