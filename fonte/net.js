// Salas ao vivo. Tudo viaja por presença (qualquer pessoa conectada pode publicar a sua).
// Quem chegou primeiro na sala (menor j) é o anfitrião e conduz a partida em `g`.
// Quem defende simula o lance em `h`; os demais assistem a essa mesma simulação.
const Net = (() => {
  let room = null, R = null, me = {}, S = null, since = 0, gone = {}, timer = 0, lastG = null, cb = () => {}, lobbyCb = () => {};
  const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Core.clamp(v, a, b) : d;
  async function connect() { // null = esta pessoa não consegue entrar em salas
    if (room) return room; if (!window.claude || !claude.use) return null;
    room = await Promise.race([claude.use('room'), new Promise(r => setTimeout(r, 20000, null))]);
    if (!room) return null; const r = room; let caiu = 0; r.onPeers(() => lobbyCb(open()), () => { caiu = 1; room = null; lobbyCb([]); });
    if (r.connected) for (let i = 0; i < 40 && !caiu && !r.connected(); i++) await new Promise(z => setTimeout(z, 250)); // quem abriu por link público nunca conecta
    if (caiu || r.connected && !r.connected()) { room = null; return null; } return room;
  }
  const open = () => { const m = {}; if (room) for (const p of room.peers()) { const o = p.presence.open; if (o && /^[A-Z]{4}$/.test(o.c) && !p.sameTab) (m[o.c] = m[o.c] || { c: o.c, n: String(o.n).slice(0, 12), q: 0 }).q++; } return Object.values(m); };
  const peers = () => R ? R.peers().filter(p => p.kind === 'viewer' && p.presence.j > 0).sort((a, b) => a.presence.j - b.presence.j || (a.peer < b.peer ? -1 : 1)) : [];
  const peer = id => peers().find(p => p.peer === id), myId = () => { const p = R && R.peers().find(p => p.sameTab); return p ? p.peer : ''; };
  const host = () => peers()[0], isHost = () => { const h = host(); return !!h && h.sameTab; };
  const state = () => { const h = host(), g = h && h.presence.g; if (g && typeof g === 'object' && g.sc) lastG = g; return lastG; };
  const put = o => { Object.assign(me, o); return R ? R.presence(o).catch(() => {}) : 0; };
  async function join(code, team, fn, link) { // link: sala já ligada pelo Wi-Fi
    await leave(); R = link || await room.join('falta-' + code.toLowerCase()); cb = fn; me = {}; S = null; lastG = null; gone = {}; const mine = R;
    R.onPeers(() => { if (R === mine) { state(); cb(); } }, () => { if (R === mine) { R = null; clearInterval(timer); cb('caiu'); } });
    await new Promise(r => setTimeout(r, 1500)); if (R !== mine) return;
    put({ j: 1 + Math.max(0, ...peers().map(p => num(p.presence.j, 0, 1e6))), t: team });
    if (!link) room.presence({ open: { c: code, n: team.jog } }).catch(() => {}); timer = setInterval(tick, 250); cb();
  }
  async function leave() { clearInterval(timer); if (room) room.presence({ open: null }).catch(() => {}); const r = R; R = null; S = null; if (r) await r.leave().catch(() => {}); }
  const now = () => performance.now();
  const set = o => { S = { ...S, ...o }; since = now(); put({ g: S }); cb(); };
  function start(rounds) { S = { ph: 'x', k: S ? S.k : 0, rounds, sc: {} }; next(); }
  function next() {
    const on = peers().slice(0, 10), sc = {}; for (const id in S.sc) sc[id] = { ...S.sc[id] };
    const base = Math.min(...on.filter(p => sc[p.peer]).map(p => sc[p.peer].k), S.rounds);
    for (const p of on) sc[p.peer] = sc[p.peer] || { n: String((p.presence.t || {}).jog || 'Jogador').slice(0, 12), p: 0, g: 0, s: 0, k: Object.keys(S.sc).length ? base : 0, d: 0 };
    if (on.length < 2) return set({ ph: 'wait', sc, why: 1 });
    const left = on.filter(p => sc[p.peer].k < S.rounds); if (!left.length) return set({ ph: 'end', sc });
    const sh = left.reduce((a, b) => sc[b.peer].k < sc[a.peer].k ? b : a).peer;
    const df = on.filter(p => p.peer !== sh).reduce((a, b) => sc[b.peer].d < sc[a.peer].d ? b : a).peer;
    set({ ph: 'setup', k: S.k + 1, sh, df, sc, D: Math.round((17 + Math.random() * 12) * 10) / 10, deg: Math.round((Math.random() * 2 - 1) * 32), w: Math.random() < .5 ? 0 : Math.round((Math.random() * 2 - 1) * 12) / 10, last: null });
  }
  function tick() {
    if (!R || !isHost()) return;
    if (!S) { const g = state(); if (g) { S = JSON.parse(JSON.stringify(g)); since = now(); put({ g: S }); } return; }
    if (S.ph === 'wait' || S.ph === 'end') return;
    const t = (now() - since) / 1000, a = peer(S.sh), b = peer(S.df), A = a && a.presence, B = b && b.presence;
    if (S.ph === 'res') return t > (S.last && S.last.res === 'goal' ? 5.6 : 3.4) ? next() : 0;
    if (!a || !b) { gone.t = gone.t || now(); return now() - gone.t > 4000 ? (gone.t = 0, next()) : 0; } gone.t = 0;
    const done = (res, add) => { const sc = JSON.parse(JSON.stringify(S.sc)), x = sc[S.sh], y = sc[S.df]; if (x) { x.k++; x.p += add.a || 0; x.g += res === 'goal' ? 1 : 0; } if (y) { y.d++; y.p += add.b || 0; y.s += add.b ? 1 : 0; } set({ ph: 'res', sc, last: { res, a: add.a || 0, b: add.b || 0 } }); };
    if (S.ph === 'setup' && ((B.d && B.d.k === S.k && B.d.r) || t > 24)) return set({ ph: 'aim' });
    if (S.ph === 'aim') { if (A.s && A.s.k === S.k) return set({ ph: 'fly' }); if (t > 28) return done('tempo', {}); }
    if (S.ph === 'fly') {
      const h = B.h; if (h && h.k === S.k && h.f && ['goal', 'save', 'wall', 'post', 'out'].includes(h.res)) {
        const sim = { spot: Core.spot(S.D, S.deg), shot: { c: num(A.s && A.s.c, -1, 1), q: num(A.s && A.s.q, 0, 3, 1), tc: num(A.s && A.s.tc, 0, 2), wk: A.s && A.s.wk ? 1 : 0 }, ev: Array.isArray(h.ev) ? h.ev : [] };
        if (h.res === 'goal') { let hit = null; try { hit = Core.evHit(sim); } catch (e) {} return done('goal', { a: Core.score(sim, hit, 1).total }); }
        return done(h.res, { b: h.res === 'save' || h.res === 'wall' ? 100 : 50 }); }
      if (t > 14) return done('out', {});
    }
  }
  return { connect, join, leave, start, put, peers, peer, myId, isHost, state, num, get in() { return !!R; }, onLobby(f) { lobbyCb = f; f(open()); } };
})();
