// Partidas sem conta do Claude, só na versão em arquivo ou site.
// Sala pela internet (abreSala, entraSala): um servidor público do PeerJS só apresenta os aparelhos pelo código da sala.
// Mesmo Wi-Fi, sem servidor: os aparelhos se ligam direto (WebRTC só com endereços da rede local).
// Um convite e uma resposta em texto fazem o papel do servidor. Quem cria a sala repassa tudo entre os convidados.
// Wifi.criar() e a ligação de Wifi.entrar() imitam a sala de claude.use('room'): peers, onPeers, presence, leave.
const Wifi = (() => {
  const ok = typeof RTCPeerConnection === 'function', AB = 'abcdefghijklmnopqrstuvwxyz234567', MAX = 10, enc = new TextEncoder(), dec = new TextDecoder();
  // ---------- Código ----------
  const b32 = u => { let s = '', v = 0, n = 0; for (const b of u) { v = v << 8 | b; n += 8; while (n >= 5) { n -= 5; s += AB[v >> n & 31]; } v &= 255; } return n ? s + AB[v << 5 - n & 31] : s; };
  const un32 = s => { const o = []; let v = 0, n = 0; for (const c of s) { v = v << 5 | AB.indexOf(c); n += 5; if (n >= 8) { n -= 8; o.push(v >> n & 255); } v &= 255; } return o; };
  const soma = u => u.reduce((a, b) => (a * 31 + b) & 65535, 7), pega = (sdp, k) => ((sdp.match(new RegExp('a=' + k + ':(.*)')) || [])[1] || '').trim();
  function empacota(tipo, id, sdp) { // só o que muda de um aparelho para outro
    const o = [id >> 8, id & 255]; for (const k of ['ice-ufrag', 'ice-pwd']) { const b = enc.encode(pega(sdp, k)); o.push(b.length, ...b); }
    o.push(...pega(sdp, 'fingerprint').split(' ')[1].split(':').map(x => parseInt(x, 16))); const vistos = new Set(), L = [];
    for (const l of sdp.match(/a=candidate:.*/g) || []) { const [, , pr, , ip, porta, , t] = l.trim().split(' '); if (pr.toLowerCase() !== 'udp' || t !== 'host' || vistos.has(ip + porta)) continue; vistos.add(ip + porta); const P = [porta >> 8, porta & 255];
      if (/^[\d.]+$/.test(ip)) L.unshift([4, ...P, ...ip.split('.').map(Number)]); else if (/^[0-9a-f-]{36}\.local$/i.test(ip)) L.push([1, ...P, ...ip.slice(0, 36).replace(/-/g, '').match(/../g).map(x => parseInt(x, 16))]); } // IPv6 fica de fora: na mesma rede o IPv4 basta
    if (!L.length) throw Error('rede'); o.push(...L.slice(0, 4).flat()); const c = soma(o); return 'ng' + tipo + b32([...o, c >> 8, c & 255]);
  }
  function abre(txt, tipo) { // acha o código no meio da mensagem colada
    const m = String(txt).toLowerCase().replace(/[\s\u200b-\u200f\u2060]+/g, ' ').match(new RegExp('ng([cr])([a-z2-7]{90,400})')); if (!m) throw Error('vazio'); if (m[1] !== tipo) throw Error('trocado');
    const u = un32(m[2]), c = u.splice(-2); if (soma(u) !== (c[0] << 8 | c[1])) throw Error('cortado'); let i = 2; const str = () => { const n = u[i++], s = dec.decode(new Uint8Array(u.slice(i, i + n))); i += n; if (!/^[\w+/-]+$/.test(s)) throw Error('cortado'); return s; }, hx = a => a.map(x => x.toString(16).padStart(2, '0')).join('');
    const uf = str(), pw = str(), fp = u.slice(i, i += 32).map(x => x.toString(16).padStart(2, '0').toUpperCase()).join(':'), C = [];
    while (i < u.length) { const t = u[i++], porta = u[i] << 8 | u[i + 1]; i += 2; let ip; if (t === 4) { ip = u.slice(i, i += 4).join('.'); } else { const h = hx(u.slice(i, i += 16)); ip = [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-') + '.local'; } C.push(`a=candidate:${C.length + 1} 1 udp ${2113937151 - C.length * 256} ${ip} ${porta} typ host`); }
    return { id: u[0] << 8 | u[1], sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=ice-ufrag:' + uf, 'a=ice-pwd:' + pw, 'a=fingerprint:sha-256 ' + fp, 'a=setup:' + (tipo === 'c' ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ...C, ''].join('\r\n') };
  }
  const colhe = pc => new Promise(r => { const f = () => { clearTimeout(t); r(pc.localDescription.sdp); }, t = setTimeout(f, 4000); if (pc.iceGatheringState === 'complete') return f(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && f());
    pc.addEventListener('icecandidate', e => { if (e.candidate && / udp .* typ host/i.test(e.candidate.candidate)) setTimeout(f, 500); }); }); // achou um endereço: espera só mais um pouco pelos outros
  // ---------- Presença ----------
  const limpo = o => { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) if (/^[a-z]{1,8}$/.test(k)) r[k] = o[k]; return r; };
  const junta = (a, o) => { const r = { ...a }; for (const k in o) o[k] === null ? delete r[k] : r[k] = o[k]; return r; };
  function base(id) {
    const s = { id, P: new Map([[id, {}]]), hs: [], q: 0, fim: 0 };
    s.avisa = () => { if (!s.q && !s.fim) { s.q = 1; setTimeout(() => { s.q = 0; if (!s.fim) s.hs.forEach(h => h[0]({ peers: s.peers() })); }, 0); } };
    s.peers = () => [...s.P].map(([p, v]) => ({ peer: p, presence: v, sameTab: p === id, kind: 'viewer' }));
    s.acaba = () => { if (!s.fim) { s.fim = 1; s.hs.forEach(h => h[1] && h[1]()); } }; return s;
  }
  const sala = (s, envia, leave) => { let pend = null; return { peers: s.peers, onPeers(h, e) { s.hs.push([h, e]); s.avisa(); return () => { s.hs = s.hs.filter(x => x[0] !== h); }; }, leave,
    async presence(o) { o = limpo(JSON.parse(JSON.stringify(o))); s.P.set(s.id, junta(s.P.get(s.id), o)); s.avisa(); if (pend) { Object.assign(pend, o); return; } pend = o; setTimeout(() => { const v = pend; pend = null; if (!s.fim) envia(v); }, 30); } }; };
  const manda = (dc, m) => { if (dc && dc.readyState === 'open') try { dc.send(JSON.stringify(m)); } catch (e) {} }, le = e => { try { return typeof e.data === 'string' && e.data.length < 3e4 ? JSON.parse(e.data) : null; } catch (x) { return null; } };
  const cai = (pc, dc, f) => { let t; dc.onclose = f; pc.onconnectionstatechange = () => { const e = pc.connectionState; clearTimeout(t); if (e === 'failed' || e === 'closed') f(); else if (e === 'disconnected') t = setTimeout(f, 15000); }; }; // oscilação curta do Wi-Fi não derruba ninguém
  const aoFechar = f => addEventListener('pagehide', f, { once: true });
  function criar() {
    const s = base('p0'), D = new Map(), esp = new Map(); let n = 0, atual = null; const todos = (m, menos) => D.forEach((c, id) => id !== menos && manda(c.dc, m));
    const r = sala(s, v => todos({ p: s.id, v }), async () => { s.fim = 1; todos({ fim: 1 }); setTimeout(() => { D.forEach(c => c.pc.close()); esp.forEach(c => c.pc.close()); }, 150); });
    aoFechar(() => { todos({ fim: 1 }); D.forEach(c => c.pc.close()); });
    r.convite = async () => { // um convite por pessoa; o mesmo vale até alguém usar
      if (atual) return atual.cod; if (D.size + 1 >= MAX) throw Error('cheia'); const pc = new RTCPeerConnection({ iceServers: [] }), dc = pc.createDataChannel('g'), id = crypto.getRandomValues(new Uint16Array(1))[0], c = { pc, dc, id }; atual = c;
      try { await pc.setLocalDescription(await pc.createOffer()); c.cod = empacota('c', id, await colhe(pc)); } catch (e) { atual = null; pc.close(); throw e; } esp.set(id, c); return c.cod; };
    r.resposta = async txt => { const a = abre(txt, 'r'), c = esp.get(a.id); if (!c) throw Error('velho'); if (c.usado) throw Error('usado'); c.usado = 1; if (atual === c) atual = null;
      esp.delete(a.id); await liga(c, a.sdp); };
    const liga = async (c, sdp) => { await c.pc.setRemoteDescription({ type: 'answer', sdp }); await new Promise((res, rej) => { const t = setTimeout(() => { c.pc.close(); rej(Error('rede')); }, 20000);
        const abriu = () => { clearTimeout(t); r.recebe(c); res(); };
        if (c.dc.readyState === 'open') abriu(); else c.dc.onopen = abriu; }); };
    r.recebe = c => { if (D.size + 1 >= MAX) { manda(c.dc, { cheia: 1 }); return setTimeout(() => c.pc.close(), 500); } const id = 'p' + ++n; s.P.set(id, {}); D.set(id, c); manda(c.dc, { eu: id, todos: [...s.P] }); todos({ p: id, v: {} }, id); s.avisa();
          cai(c.pc, c.dc, () => { if (!D.delete(id)) return; s.P.delete(id); c.pc.close(); todos({ p: id, sai: 1 }); s.avisa(); });
          c.dc.onmessage = e => { const m = le(e); if (!m) return; if (m.fim) return c.pc.close(), c.dc.onclose && c.dc.onclose(); if (!m.v || !D.has(id)) return; const v = limpo(m.v); s.P.set(id, junta(s.P.get(id), v)); todos({ p: id, v }, id); s.avisa(); }; };
    return r;
  }
  // Lado do convidado: espera o canal e a primeira mensagem do anfitrião
  function recebe(pc, veio, cheia) {
    const g = { vivo: 1 }; g.pronta = veio.then(dc => new Promise(res => { let s, R; aoFechar(() => { manda(dc, { fim: 1 }); pc.close(); }); const fecha = () => { g.vivo = 0; if (s) s.acaba(); pc.close(); };
      cai(pc, dc, fecha); dc.onmessage = e => { const m = le(e); if (!m) return; if (m.fim) return fecha(); if (m.cheia && cheia) return cheia();
        if (m.eu && !s) { s = base(m.eu); for (const [p, v] of m.todos) if (p !== s.id) s.P.set(p, limpo(v)); R = sala(s, v => manda(dc, { v }), async () => { s.fim = 1; g.vivo = 0; manda(dc, { fim: 1 }); setTimeout(() => pc.close(), 150); }); return res(R); }
        if (!s || m.p === s.id || typeof m.p !== 'string') return; if (m.sai) s.P.delete(m.p); else if (m.v) s.P.set(m.p, junta(s.P.get(m.p) || {}, limpo(m.v))); s.avisa(); }; })); return g;
  }
  async function entrar(txt) { // devolve a resposta e uma promessa da sala pronta
    const o = abre(txt, 'c'), pc = new RTCPeerConnection({ iceServers: [] }); let canal; const veio = new Promise(r => canal = r); pc.ondatachannel = e => canal(e.channel);
    // Sem os endereços do anfitrião por enquanto: tentar antes de ele colar a resposta só faria a ligação vencer.
    const linhas = o.sdp.split('\r\n'), cand = linhas.filter(l => l.startsWith('a=candidate')); const g = recebe(pc, veio);
    try { await pc.setRemoteDescription({ type: 'offer', sdp: linhas.filter(l => !l.startsWith('a=candidate')).join('\r\n') }); await pc.setLocalDescription(await pc.createAnswer()); const cod = empacota('r', o.id, await colhe(pc));
      const bate = setInterval(() => { if (pc.connectionState === 'connected' || !g.vivo) return clearInterval(bate); cand.forEach(l => pc.addIceCandidate({ candidate: l.slice(2), sdpMid: '0', sdpMLineIndex: 0 }).catch(() => {})); }, 2500);
      return { cod, pronta: g.pronta, cancela() { g.vivo = 0; pc.close(); } };
    } catch (e) { pc.close(); throw e; }
  }
  // ---------- Sala pela internet ----------
  const nome = c => 'na-gaveta-falta-' + c.toLowerCase(), acaso = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => (x % 36).toString(36)).join('');
  const abrePeer = id => new Promise((certo, erro) => { const p = new Peer(id, { debug: 0, ...window.NG_SERV }), t = setTimeout(() => { p.destroy(); erro(Error('servidor')); }, 15000);
    p.once('open', () => { clearTimeout(t); certo(p); }); p.on('error', e => { if (!p.open && !p.jaAbriu) { clearTimeout(t); p.destroy(); erro(Error(e.type === 'unavailable-id' ? 'ocupada' : 'servidor')); } }); p.once('open', () => p.jaAbriu = 1); });
  async function abreSala(c) {
    const p = await abrePeer(nome(c)), r = criar(), sai = r.leave; let fim = 0, t;
    p.on('connection', k => k.on('open', () => r.recebe({ pc: k.peerConnection, dc: k.dataChannel })));
    const volta = () => { clearTimeout(t); if (!fim && !p.destroyed && p.disconnected) { p.reconnect(); t = setTimeout(volta, 5000); } }; p.on('disconnected', () => { clearTimeout(t); t = setTimeout(volta, 2000); }); // quem já está na sala continua; isto mantém a porta aberta para os próximos
    const olha = () => { if (!document.hidden) volta(); }; document.addEventListener('visibilitychange', olha); const fecha = () => { fim = 1; clearTimeout(t); document.removeEventListener('visibilitychange', olha); setTimeout(() => p.destroy(), 200); };
    aoFechar(() => p.destroy()); r.leave = async () => { await sai(); fecha(); }; return r;
  }
  async function entraSala(c) {
    const p = await abrePeer('na-gaveta-' + acaso()); let t; try { return await new Promise((res, rej) => { t = setTimeout(() => rej(Error('rede')), 25000);
      p.on('error', e => rej(Error(e.type === 'peer-unavailable' ? 'semsala' : e.type === 'network' || e.type === 'server-error' ? 'servidor' : 'rede'))); const k = p.connect(nome(c), { serialization: 'raw', reliable: true });
      k.on('open', () => recebe(k.peerConnection, Promise.resolve(k.dataChannel), () => rej(Error('cheia'))).pronta.then(r => { const sai = r.leave; r.leave = async () => { await sai(); setTimeout(() => p.destroy(), 200); }; r.onPeers(() => {}, () => p.destroy()); p.disconnect(); res(r); })); }); } catch (x) { p.destroy(); throw x; } finally { clearTimeout(t); }
  }
  return { ok, criar, entrar, abreSala, entraSala };
})();
