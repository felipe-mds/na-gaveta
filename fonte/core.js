// Física, goleiro, barreira, pontuação e dificuldade das temporadas. Sem DOM: roda também no Node para testes.
// Eixos: x = direita, y = altura, z = distância até a linha do gol (gol em z=0, centro em x=0).
const Core = (() => {
  const R = .11, GW = 3.66, GH = 2.44, DT = 1 / 120, G = 9.81, WALL = 9.15, RUN = 36;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());

  const spot = (D, deg) => ({ D, deg, x: D * Math.sin(deg * Math.PI / 180), z: D * Math.cos(deg * Math.PI / 180) });

  // Barreira a 9,15 m, cobrindo o lado mais próximo; off desloca para os lados.
  function wallFrame(s, off) {
    const side = s.deg >= 0 ? 1 : -1, dx = side * 1.7 - s.x, dz = -s.z, L = Math.hypot(dx, dz);
    const d = { x: dx / L, z: dz / L }, n = { x: -d.z, z: d.x };
    return { d, n, x: s.x + d.x * WALL + n.x * off, z: s.z + d.z * WALL + n.z * off };
  }
  const keeperHome = s => (s.deg >= 0 ? -.75 : .75);

  // Resolve a velocidade inicial para a bola chegar ao alvo já com a curva. O vento não é compensado.
  function launch(s, shot) {
    const dx = shot.x - s.x, dz = -s.z, L = Math.hypot(dx, dz), T = L / (13 + 11 * shot.p);
    const nx = -dz / L, nz = dx / L, ac = shot.c * 13;
    const a = [nx * ac, -(G + (shot.dip > 0 ? 6.5 : 4) * shot.dip), nz * ac];
    const p = [s.x, R, s.z], to = [shot.x, shot.y, 0];
    const v = p.map((q, i) => (to[i] - q) / T - a[i] * T / 2);
    a[0] += shot.w || 0;
    return { p, v, a, T };
  }
  // Força ideal: depende da distância. z = {c: centro, w: largura da faixa boa, p: largura da faixa perfeita}.
  const zoneFor = (D, w, p) => ({ c: clamp(.6 + (D - 17) * .015, .56, .82), w, p });
  // 0 perfeito, 1 bom, 2 fraco, 3 forte
  const grade = (p, z) => Math.abs(p - z.c) <= z.p / 2 ? 0 : Math.abs(p - z.c) <= z.w / 2 ? 1 : p < z.c ? 2 : 3;
  function aimToShot(aim, fx, p, z, w) {
    let { c, dip } = fx;
    const q = grade(p, z), off = Math.max(0, Math.abs(p - z.c) - z.w / 2);
    let sig = fx.sig * (q ? 1 : .4) + (q ? .07 : .02) + (q ? .05 : .02) * (Math.abs(c) + Math.abs(dip)), y = aim.y;
    if (q === 2) { y -= .5 + off * 11; sig += off * 1.2; c *= .6; } // fraco: morre baixo e perde o efeito
    if (q === 3) { y += .55 + off * 15; sig += off * 2; } // forte demais: sobe
    const f = v => Math.round(v * 1000) / 1000;
    return { x: f(aim.x + gauss() * sig), y: f(Math.max(.13, y + gauss() * sig * .7)), c: f(c), dip: f(dip), p: f(clamp((q ? p : p + .06) + fx.v, 0, 1.4)), w: f(w || 0), q, tc: fx.tec, wk: fx.weak ? 1 : 0 };
  }
  // O corpo do cobrador define o efeito: lado = curva; perto da bola = alta e cai, longe = rasante e forte.
  const LAT = 2.4, NEAR = 1.7, FAR = 3.9;
  const fromStance = (lat, back) => ({ c: Math.abs(lat) < .5 ? 0 : clamp(Math.sign(lat) * (Math.abs(lat) - .5) / (LAT - .5), -1, 1), dip: clamp(lerp(.9, -.4, (back - NEAR) / (FAR - NEAR)), -.4, .9) });

  // Efeito final = posição + batida + pé. À esquerda da bola ele bate de direita; à direita, de esquerda.
  const TEC = ['Chapa', 'Peito', 'Trivela'];
  const TIPOS = { c: 'Curva', f: 'Força', p: 'Precisão' }; // especialidade do batedor
  function effect(lat, back, tec, pe, tp) {
    let { c, dip } = fromStance(lat, back), v = 0, zm = 1, sig = 0; const foot = lat < 0 ? 'D' : 'E', weak = foot !== pe;
    if (tec === 1) { c *= .3; v = .4; dip = Math.min(.9, dip + .25); zm = .8; sig = .13; } // forte e quase reta
    if (tec === 2) { c *= -.75; zm = .62; sig += .03; } // três dedos: a curva sai para o outro lado
    if (weak) { c *= .65; zm *= .5; sig += .16; v -= .08; }
    if (tp === 'c') c = clamp(c * 1.2, -1, 1); if (tp === 'f') v += .08; if (tp === 'p') { zm *= 1.15; sig -= .015; }
    return { c, dip, v, zm, sig, foot, weak, tec, sweep: lerp(1.15, .85, (back - NEAR) / (FAR - NEAR)) * (weak ? .85 : 1) };
  }

  // Corrida até a bola. u = fração do tempo de carga (T s) em que soltou. Continua dali com a mesma velocidade, sem tranco.
  const runAt = u => .84 * Math.pow(u, 1.7);
  function runPlan(lat, back, u, T) {
    const d = Math.hypot(Math.abs(lat) - .3, back - .12), g = runAt(u), v = d * .84 * 1.7 * Math.pow(u, .7) / T, rem = (1 - g) * d, A = 7;
    const n = clamp(Math.round((Math.sqrt(v * v + 2 * A * rem) - v) / A / DT), 16, 130), t = n * DT;
    return { d, g, v, n, t, a: 2 * (rem - v * t) / (t * t) };
  }
  const planPos = (r, s) => r.g + (r.v * s + r.a * s * s / 2) / r.d;

  const jumpY = (n, jt) => { if (jt == null || n < jt) return 0; const t = (n - jt) * DT; return Math.max(0, 3.13 * t - 4.9 * t * t); };

  // Impulso do goleiro: arranca do zero e chega à velocidade máxima em instantes, em vez de sair voando já rápido.
  const TAU = .07, reach = (sp, t) => sp * (t - TAU * (1 - Math.exp(-t / TAU)));
  const reachT = (sp, L) => { let t = L / sp + TAU; for (let i = 0; i < 4; i++) t = L / sp + TAU * (1 - Math.exp(-t / TAU)); return t; };
  // Instante (s após o salto) em que ele volta ao chão
  const landT = k => reachT(k.sp, Math.hypot(k.dive.x - k.x, k.dive.y - 1.25)) + .18 + Math.sqrt(Math.max(0, k.dive.y - .2) / 4.9);
  // Onde estão mãos (h) e quadril (b) do goleiro no instante n.
  function pose(k, n) {
    const x = k.x, d = k.dive;
    if (!d || n < d.n) return { hx: x, hy: 1.25, bx: x, by: .95, e: 0, ax: 0, ay: 1 };
    const L = Math.max(.01, Math.hypot(d.x - x, d.y - 1.25)), t = (n - d.n) * DT, tr = Math.min(L, reach(k.sp, t));
    const hx = x + (d.x - x) * tr / L; let hy = 1.25 + (d.y - 1.25) * tr / L;
    const late = t - reachT(k.sp, L) - .18; if (late > 0) hy = Math.max(.2, hy - 4.9 * late * late);
    const e = Math.min(1, tr / 1.2), ux = hx - x, uy = Math.max(.15, hy - .5), u = Math.hypot(ux, uy);
    const ax = ux / u, ay = uy / u;
    return { hx, hy, bx: lerp(x, hx - ax * 1.15, e), by: Math.max(.22, lerp(.95, hy - ay * 1.15, e)), e, ax, ay };
  }
  function seg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(px - ax - dx * t, py - ay - dy * t);
  }

  function makeSim(s, shot, wall, k) {
    const l = launch(s, shot);
    return { n: -(shot.rn || RUN), spot: s, shot, T: l.T, b: { p: l.p, v: l.v, a: l.a, in: false, held: false },
      wall: { ...wall, f: wallFrame(s, wall.off), jt: null, passed: false }, k: { x: k.x, sp: k.sp, dive: null },
      res: null, resN: 0, ev: [], ai: null };
  }
  // Movimento livre: igual para quem simula e para quem só assiste.
  function stepBall(b) {
    if (b.held) return;
    for (let i = 0; i < 3; i++) { b.p[i] += b.v[i] * DT + b.a[i] * DT * DT / 2; b.v[i] += b.a[i] * DT; }
    if (b.p[1] < R) {
      b.p[1] = R; b.a = [0, -G, 0];
      if (b.v[1] < -.6) { b.v[1] *= -.55; b.v[0] *= .85; b.v[2] *= .85; } else { b.v[1] = 0; b.v[0] *= .992; b.v[2] *= .992; }
    }
    if (b.in) {
      if (b.p[2] < -1.75 + b.p[1] * .3) { b.p[2] = -1.75 + b.p[1] * .3; b.v[2] *= -.08; b.v[0] *= .4; b.v[1] *= .5; b.a = [0, -G, 0]; }
      if (Math.abs(b.p[0]) > GW - R) { b.p[0] = Math.sign(b.p[0]) * (GW - R); b.v[0] *= -.15; }
      if (b.p[1] > GH - R) { b.p[1] = GH - R; b.v[1] = Math.min(0, b.v[1]); }
      if (b.p[2] > -.15 && b.v[2] > 0) b.v[2] = 0;
    } else if (b.p[2] < -6.2) { b.p[2] = -6.2; b.v[2] *= -.3; b.v[0] *= .5; b.a = [0, -G, 0]; }
  }
  const r3 = a => a.map(v => Math.round(v * 1000) / 1000);
  function emit(sim, type, res) {
    const b = sim.b;
    if (type !== 'out' && type !== 'goal') b.a = [0, -G, 0];
    sim.ev.push({ n: sim.n, t: type, p: r3(b.p), v: r3(b.v), i: b.in ? 1 : 0, h: b.held ? 1 : 0, r: res || null });
    if (res) { sim.res = res; sim.resN = sim.n; }
  }
  function applyEvent(sim, e) {
    const b = sim.b; b.p = [...e.p]; b.v = [...e.v]; b.in = !!e.i; b.held = !!e.h;
    if (e.t !== 'out' && e.t !== 'goal') b.a = [0, -G, 0];
    if (e.r) { sim.res = e.r; sim.resN = e.n; }
  }

  function step(sim) {
    sim.n++;
    if (sim.n <= 0) return;
    const b = sim.b, q = [...b.p];
    stepBall(b);
    const ai = sim.ai;
    if (ai && !sim.res) {
      if (ai.jump && sim.wall.jt == null && sim.n >= ai.jumpN) sim.wall.jt = sim.n;
      if (!sim.k.dive && sim.n >= ai.react) cpuDive(sim, ai);
    }
    if (sim.res) return;
    const w = sim.wall, f = w.f;
    const at = (t) => q.map((v, i) => lerp(v, b.p[i], t));
    if (!w.passed) {
      const s0 = (q[0] - f.x) * f.d.x + (q[2] - f.z) * f.d.z, s1 = (b.p[0] - f.x) * f.d.x + (b.p[2] - f.z) * f.d.z;
      if (s1 >= 0) {
        w.passed = true;
        const c = at(clamp(-s0 / (s1 - s0 || 1), 0, 1)), u = (c[0] - f.x) * f.n.x + (c[2] - f.z) * f.n.z, ju = jumpY(sim.n, w.jt);
        const body = c[1] > ju - .05 && c[1] < ju + 1.9, lie = w.jac && c[1] < .48;
        if (Math.abs(u) < w.men * .26 + .08 && (body || lie)) {
          const along = b.v[0] * f.d.x + b.v[2] * f.d.z;
          b.p = c; b.v = [-f.d.x * along * .28 + f.n.x * u * 1.6, Math.abs(b.v[1]) * .4 + 1.6, -f.d.z * along * .28 + f.n.z * u * 1.6];
          return emit(sim, 'wall', 'wall');
        }
      }
    }
    if (q[2] > .4 && b.p[2] <= .4) {
      const c = at((q[2] - .4) / (q[2] - b.p[2])), k = pose(sim.k, sim.n);
      const d = Math.min(seg(c[0], c[1], k.bx, k.by, k.hx, k.hy), seg(c[0], c[1], k.bx, k.by, lerp(sim.k.x, k.bx, k.e * .5), .15) + .06);
      if (d < .45) {
        b.p = c;
        const hd = Math.hypot(c[0] - k.hx, c[1] - k.hy);
        if (hd < .24 && sim.shot.p < .8) { b.held = true; b.v = [0, 0, 0]; return emit(sim, 'catch', 'save'); }
        const side = c[0] - k.bx || .1;
        b.v = [Math.sign(side) * (3 + Math.abs(b.v[0]) * .4), 2.6, 3.4];
        return emit(sim, 'parry', 'save');
      }
    }
    if (q[2] > 0 && b.p[2] <= 0) {
      const c = at(q[2] / (q[2] - b.p[2])), px = GW + .06, by = GH + .06, ax = Math.abs(c[0]);
      const dP = c[1] < by + .1 ? ax - px : 9, dB = ax < px + .1 ? c[1] - by : 9;
      const post = Math.abs(dP) < .17, bar = Math.abs(dB) < .17;
      if (post || bar) {
        b.p = c; const inside = (post ? dP < -.07 : true) && (bar ? dB < -.07 : true);
        if (inside) {
          b.in = true; b.v = [post ? -Math.sign(c[0]) * 3 : b.v[0], bar ? -4 : b.v[1], b.v[2] * .75];
          return emit(sim, 'postin', 'goal');
        }
        b.v = [post ? Math.sign(c[0]) * dP * 22 : b.v[0] * .7, bar ? dB * 24 + 1 : b.v[1], -b.v[2] * .5];
        return emit(sim, 'post', 'post');
      }
      if (ax < GW && c[1] < GH) { b.in = true; sim.hit = [c[0], c[1]]; return emit(sim, 'goal', 'goal'); }
      return emit(sim, 'out', 'out');
    }
    if (sim.n > 720) emit(sim, 'out', 'out');
  }

  // O goleiro da máquina lê a trajetória: quanto mais curva, mais ele se engana.
  function cpuDive(sim, ai) {
    const b = sim.b, t = Math.max(.05, (b.p[2] - .4) / -b.v[2]);
    const real = b.p[0] + b.v[0] * t + b.a[0] * t * t / 2, line = b.p[0] + b.v[0] * t;
    const y = b.p[1] + b.v[1] * t + b.a[1] * t * t / 2;
    const easy = sim.shot.q === 2 ? .2 : 1; // bola fraca o goleiro lê inteira
    const tx = lerp(real, line, ai.fool * easy) + (ai.nx + (sim.shot.tc === 1 ? ai.tr : 0)) * easy, // no peito a bola treme
      ty = Math.max(.3, y + ai.ny * easy);
    // Espera a hora certa: pular cedo demais faz as mãos caírem antes da bola chegar.
    if (reachT(sim.k.sp, Math.hypot(tx - sim.k.x, ty - 1.25)) + .1 < t) { // enquanto espera, ajusta com passos curtos
      const d = tx - sim.k.x, m = Math.min(Math.abs(d), 1.7 * DT, ai.side); if (Math.abs(d) > .25) { sim.k.x += Math.sign(d) * m; ai.side -= m; } return;
    }
    dive(sim, tx, ty);
  }
  // Onde a bola vai cruzar a linha do goleiro, e em quanto tempo (s)
  function forecast(sim) {
    const b = { p: [...sim.b.p], v: [...sim.b.v], a: [...sim.b.a] }; if (b.v[2] >= -1) return null; let i = 0;
    while (b.p[2] > .4 && i++ < 400) stepBall(b); return b.p[2] > .4 ? null : { x: b.p[0], y: b.p[1], t: i * DT };
  }
  // Leitura de quem defende: aparece com 20% do voo e começa errada (a curva engana), até ficar certa perto do fim
  const READ = .2;
  function reading(sim, er) {
    if (sim.n <= 0 || sim.res) return null; const f = forecast(sim); if (!f) return null; const u = sim.n * DT / (sim.n * DT + f.t); if (u < READ) return null;
    const e = Math.pow(clamp(1 - (u - READ) / .5, 0, 1), 1.3), x = f.x + (er.x - sim.shot.c * .9) * e, y = clamp(f.y + er.y * e, .15, 2.9);
    return { x, y, e, t: f.t, falta: f.t - reachT(sim.k.sp, Math.max(.05, Math.hypot(x - sim.k.x, y - 1.25) - .35)) };
  }
  // Salto de quem joga: a mão corrige um pouco quando a escolha foi quase certa
  function humanDive(sim, x, y) {
    const f = forecast(sim), d = f ? Math.hypot(x - f.x, y - f.y) : 9; if (d < 1) { const k = .55 * (1 - d); x = lerp(x, f.x, k); y = lerp(y, f.y, k); } dive(sim, x, y);
  }
  function dive(sim, x, y) {
    if (sim.k.dive || sim.res) return;
    sim.k.dive = { n: Math.max(1, sim.n), x: clamp(x, sim.k.x - 3.5, sim.k.x + 3.5), y: clamp(y, .2, 2.5) };
  }
  function cpuBrain(L) {
    const f = L.f;
    return { side: lerp(.2, .4, f), react: Math.round(lerp(.3, .17, f) / DT), fool: lerp(.36, .22, f), tr: gauss() * lerp(.2, 1.1, f), nx: gauss() * lerp(.32, .09, f), ny: gauss() * lerp(.2, .07, f),
      jump: Math.random() < L.jump, jumpN: Math.round((.12 + Math.random() * .1) / DT) };
  }

  const TIERS = ['Fuga do rebaixamento', 'Meio da tabela', 'Vaga na Sul-Americana', 'Briga pela Libertadores', 'Disputa do título'];
  // Jogo da temporada s (0, 1, 2...) contra o clube r (0 = lanterna, 19 = campeão). Não há última temporada: a dificuldade sobe cada vez mais devagar.
  function level(s, r) {
    const f = 1.3 * (1 - Math.exp(-(s * .36 + r / 19 * .55))), boss = r > 15;
    return { s, r, f, tier: r >> 2, boss, chances: boss ? 6 : 5, need: boss ? (f > 1.05 ? 4 : 3) : f > .75 ? 3 : 2,
      dmin: lerp(17, 21, f), dmax: Math.min(33, lerp(19, 30, f)), ang: Math.min(38, lerp(12, 34, f)), men: Math.min(6, 3 + Math.floor(f * 3.4)),
      jump: lerp(.25, .95, f), jac: f < .3 ? 0 : lerp(.25, .8, f), wind: f < .13 ? 0 : lerp(.5, 1.9, f),
      sp: lerp(5.05, 5.65, f), shuf: lerp(.15, .65, f), read: lerp(.2, .75, f),
      zw: lerp(.125, .085, f), zp: lerp(.045, .028, f), sweep: lerp(1, .68, f), drift: f < .1 ? 0 : lerp(.02, .08, f), preview: Math.max(.1, lerp(.7, .16, f)) };
  }
  function levelSpot(L, k) {
    const t = L.chances > 1 ? k / (L.chances - 1) : 0;
    const D = lerp(L.dmin, L.dmax, clamp(t + (Math.random() - .5) * .3, 0, 1));
    const a = (Math.random() < .5 ? -1 : 1) * L.ang * (.25 + .75 * Math.random());
    return spot(Math.round(D * 10) / 10, Math.round(a));
  }

  // Pontos de um gol, com o detalhamento mostrado ao jogador.
  // Cobrança da máquina: escolhe lado, batida e canto que passem da barreira. f = nível (0 a 1,3)
  function clears(sp, sh, wall) {
    const l = launch(sp, sh), F = wallFrame(sp, wall.off), b = { p: [...l.p], v: [...l.v], a: [...l.a] };
    for (let i = 0; i < 400; i++) { stepBall(b); if ((b.p[0] - F.x) * F.d.x + (b.p[2] - F.z) * F.d.z >= 0) return Math.abs((b.p[0] - F.x) * F.n.x + (b.p[2] - F.z) * F.n.z) > wall.men * .26 + .25 || b.p[1] > 2.3; }
    return true;
  }
  function botShot(sp, wall, a, f, wind) {
    const e = Math.min(1, f), cego = Math.random() < lerp(.4, .15, e); let lat, back, tec, aim, fx, z, t = 0; const pe = a.pe === 'E' ? 1 : -1;
    do {
      const r = Math.random(); tec = r < .68 ? 0 : r < .86 ? 1 : 2; lat = pe * (.7 + Math.random() * 1.5); back = 1.8 + Math.random() * 1.7;
      aim = { x: (Math.random() < .5 ? -1 : 1) * lerp(1.7, 2.75, Math.min(1, f)) + gauss() * .3, y: Math.random() < .35 ? .4 + Math.random() * .5 : 1.2 + Math.random() * .8 };
      fx = effect(lat, back, tec, a.pe, a.tp); z = zoneFor(sp.D, .11 * fx.zm, .04 * fx.zm);
    } while (t++ < 60 && !cego && !clears(sp, { ...aim, c: fx.c, dip: fx.dip, p: z.c + fx.v }, wall));
    const l = launch(sp, { ...aim, c: fx.c, dip: fx.dip, p: z.c + fx.v }); aim.x += gauss() * lerp(.55, .3, e) - (wind || 0) * l.T * l.T / 2 * .6; aim.y = Math.max(.2, aim.y + gauss() * lerp(.4, .25, e));
    const p = clamp(z.c + gauss() * lerp(.08, .055, e), .3, .99), T = lerp(.95, .8, Math.min(1, f)) * fx.sweep, r = Math.pow(p, 1 / 1.35), n = v => +v.toFixed(3);
    const s = { ...aimToShot(aim, fx, p, z, wind), r: n(r), T: n(T), l: n(lat), b: n(back) }; s.rn = runPlan(s.l, s.b, s.r, s.T).n; return s;
  }
  function score(sim, hit, streak) {
    const L = [['Gol', 100]], far = Math.round((sim.spot.D - 16) * 6);
    if (far > 0) L.push([Math.round(sim.spot.D) + ' m de distância', far]);
    if (hit && Math.abs(hit[0]) > 2.75 && hit[1] > 1.6) L.push(['Na gaveta', 100]);
    if (Math.abs(sim.shot.c) >= .5) L.push(['Curva', 50]);
    if (sim.shot.wk) L.push(['De pé ruim', 100]);
    if (sim.shot.tc === 2) L.push(['Trivela', 75]);
    if (sim.shot.q === 0) L.push(['Força perfeita', 75]);
    if (sim.ev.some(e => e.t === 'postin')) L.push(['Na trave e dentro', 75]);
    const sum = L.reduce((a, b) => a + b[1], 0), m = 1 + .25 * Math.min(4, Math.max(0, streak - 1));
    return { lines: L, mult: m, total: Math.round(sum * m) };
  }
  const evHit = sim => { const e = sim.ev.find(e => e.r === 'goal'); return e ? [e.p[0], e.p[1]] : null; };

  return { botShot, forecast, reading, humanDive, reachT, R, GW, GH, DT, RUN, clamp, lerp, gauss, spot, wallFrame, keeperHome, launch, zoneFor, grade, fromStance, effect, TEC, TIPOS, runAt, runPlan, planPos, landT, LAT, NEAR, FAR, aimToShot, jumpY, pose, makeSim, stepBall, applyEvent, step, dive, cpuBrain, TIERS, level, levelSpot, score, evHit };
})();
if (typeof module !== 'undefined') module.exports = Core;
