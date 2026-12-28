{
const $ = id => document.getElementById(id), C = Core;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pickOf = a => a[Math.random() * a.length | 0], hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;

// ---------- Times ----------
const CAMS = [['lisa', 'Lisa'], ['listras', 'Listras'], ['faixas', 'Faixas'], ['metade', 'Metade'], ['diagonal', 'Diagonal'], ['faixa', 'Faixa única'], ['peito', 'Faixas no peito'], ['tri', 'Tricolor']];
const CABS = ['Curto', 'Moicano', 'Black power', 'Careca'];
const CORES = [['c1', 'Camisa'], ['c2', 'Detalhe'], ['c3', '3ª cor'], ['cal', 'Calção'], ['meia', 'Meião'], ['gol', 'Goleiro'], ['cabc', 'Cabelo'], ['bola', 'Bola']];
const PADRAO = { nome: 'Unidos da Falta', sigla: 'UDF', jog: 'Craque', num: 10, cam: 'diagonal', c1: '#f4f1e8', c2: '#e8472a', c3: '#0f3d4a', cal: '#0f3d4a', meia: '#f4f1e8', gol: '#2f9e6a', pele: 2, cab: 0, cabc: '#1c130e', bola: '#e8472a', esc: 0 };
const cl = (v, a, b, d) => { v = Math.round(+v); return v >= a && v <= b ? v : d; };
const limpa = t => { t = t && typeof t === 'object' ? t : {}; const p = PADRAO, o = {}, tx = (v, n, d) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d;
  o.nome = tx(t.nome, 18, p.nome); o.sigla = tx(t.sigla, 3, p.sigla).toUpperCase(); o.jog = tx(t.jog, 16, p.jog); o.num = cl(t.num, 1, 99, 10); o.cam = CAMS.some(c => c[0] === t.cam) ? t.cam : 'lisa';
  for (const [k] of CORES) o[k] = hex(t[k], p[k]); o.clube = cl(t.clube, 0, CLUBES.length - 1, -1); o.gk = typeof t.gk === 'string' ? t.gk.trim().slice(0, 16) : ''; o.pele = cl(t.pele, 0, 5, 2); o.cab = cl(t.cab, 0, 3, 0); o.esc = cl(t.esc, 0, o.clube >= 0 ? 4 : 3, 0); o.pe = t.pe === 'E' ? 'E' : 'D'; o.tp = C.TIPOS[t.tp] ? t.tp : 'c'; return o; };
// Clube i com o jogador k do elenco. O boneco é o mesmo para todos: não tenta retratar ninguém, e dá para mudar no editor.
const doClube = (i, k = 0) => { const c = CLUBES[i], J = JOGADORES[c.sigla] || {}, j = (J.j || [])[k] || ['Craque', 10, 'D']; return limpa({ ...c, esc: 4, clube: i, gk: J.g, jog: j[0], num: j[1], pe: j[2], tp: j[3], pele: 2, cab: 0 }); };
const RIVAIS = CLUBES.map((_, i) => doClube(i));
const dist = (a, b) => [1, 3, 5].reduce((s, i) => s + Math.abs(parseInt(a.substr(i, 2), 16) - parseInt(b.substr(i, 2), 16)), 0);
// Camisas parecidas: o clube rival joga de reserva, lisa, na outra cor dele
const contraste = (a, b) => b.clube >= 0 ? dist(a.c1, b.c1) > 90 ? b : { ...b, cam: 'lisa', c1: Scene.lum(b.c1) < .5 ? '#ffffff' : b.c2, c2: b.c1, c3: b.c1 } : dist(a.c1, b.c1) > 150 ? b : { ...b, c1: dist(a.c1, b.c2) > 150 ? b.c2 : Scene.lum(a.c1) > .5 ? '#14182b' : '#ffffff', c2: b.c1 };
const crest = t => { const id = 'c' + Math.random().toString(36).slice(2), e = escudo(t);
  return `<svg viewBox="-3 0 56 58" aria-hidden="true"><clipPath id="${id}"><path d="${e.base}"/></clipPath><g clip-path="url(#${id})"><path fill="${e.fundo}" d="M0 0h50v60H0z"/>${e.pecas.map(p => `<path fill="${p.c}" d="${p.d}"/>`).join('')}${e.icone ? `<path fill="${e.icone.c}" fill-rule="evenodd" transform="translate(14.200 10) scale(.9)" d="${e.icone.d}"/>` : ''}</g>${e.aro ? `<path d="${e.base}" fill="none" stroke="${e.aro}" stroke-width="6"/>` : ''}<path d="${e.base}" fill="none" stroke="${e.borda}" stroke-width="3"/><text x="25" y="${e.sigla.y}" text-anchor="middle" font-family="Barlow Condensed,Impact,sans-serif" font-weight="800" font-size="${e.sigla.s}" fill="${e.sigla.c}">${esc(t.sigla)}</text></svg>`; };
const star = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1.8 3.2 6.7 7.3 1-5.3 5.1 1.3 7.3L12 18.3l-6.5 3.6 1.3-7.3L1.5 9.5l7.3-1z" fill="${on ? '#f04e23' : '#7f979e'}"/></svg>`;
const stars = n => `<div class="stars" role="img" aria-label="${n} de 3 estrelas">${[1, 2, 3].map(i => star(i <= n)).join('')}</div>`;

// ---------- Memória deste aparelho ----------
let save = {}; try { save = JSON.parse(localStorage.getItem('na-gaveta') || '{}') || {}; } catch (e) {}
let team = limpa(save.team || PADRAO), prog = Array.isArray(save.prog) ? save.prog : [], mute = !!save.mute, elencos = save.el && typeof save.el === 'object' ? save.el : {}, meu = limpa({ ...(save.meu || (team.clube < 0 ? team : PADRAO)), clube: -1 });
// Progresso antigo (30 níveis fixos) vira vitória sobre o mesmo clube; quando o clube se repetia, a segunda conta na temporada 2.
if (save.v !== 2) { const o = prog; prog = []; o.slice(0, 30).forEach((p, i) => { if (p && p.s) { const r = Math.round(i * 19 / 29); prog[prog[r] ? 20 + r : r] = p; } }); }
let copa = save.copa && Array.isArray(save.copa.m) && save.copa.time ? save.copa : null, est = save.est && typeof save.est === 'object' ? save.est : {};
const store = () => { if (team.clube < 0) meu = team; try { localStorage.setItem('na-gaveta', JSON.stringify({ v: 2, team, meu, el: elencos, prog, mute, copa, est })); } catch (e) {} };
// Temporadas: o índice do jogo é temporada * 20 + clube. A próxima abre com 10 vitórias.
const ABRE = 10, venceu = i => !!(prog[i] && prog[i].s), rivais = () => RIVAIS.filter(r => r.clube !== team.clube), vitorias = s => RIVAIS.filter(r => venceu(s * 20 + r.clube)).length, faltam = s => rivais().filter(r => !venceu(s * 20 + r.clube)).length, aberta = s => { for (let k = 0; k < s; k++) if (vitorias(k) < ABRE) return false; return true; };
const atual = () => { let s = 0; while (s < 500 && vitorias(s) >= ABRE) s++; return s; }; let temp = 0;
const proximo = i => { const s = i / 20 | 0, L = rivais(), r = L.find(r => r.clube > i % 20 && !venceu(s * 20 + r.clube)) || L.find(r => !venceu(s * 20 + r.clube)); return r ? s * 20 + r.clube : (s + 1) * 20 + L[0].clube; };
// Elenco: cinco batedores por time, que o jogador pode editar
const chave = t => t.clube < 0 ? 'meu' : CLUBES[t.clube].sigla, elenco = t => { const e = elencos[chave(t)]; return Array.isArray(e) && e.length === 5 ? e.map(j => [String(j[0]).slice(0, 16), +j[1] || 10, j[2] === 'E' ? 'E' : 'D', C.TIPOS[j[3]] ? j[3] : 'c']) : t.clube < 0 ? PROPRIOS : JOGADORES[chave(t)].j; };
const bate = j => ({ jog: j[0], num: j[1], pe: j[2], tp: j[3] }), qual = t => elenco(t).findIndex(j => j[0] === t.jog && j[1] === t.num);
const guarda = (k, t) => { const e = elenco(t).map(j => [...j]); e[Math.max(0, k)] = [t.jog, t.num, t.pe, t.tp]; elencos[chave(t)] = e; };
if (qual(team) < 0) guarda(0, team);
const rotulo = j => `<b>${j[1]}</b> ${esc(j[0])}<small>${C.TIPOS[j[3]]}, ${j[2] === 'E' ? 'canhoto' : 'destro'}</small>`;

// ---------- Som ----------
let ac, crowdG;
function audio() { if (ac || mute) return ac && ac.resume(); try { ac = new (window.AudioContext || webkitAudioContext)(); const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 5; }
  ac.noise = b; const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .5; crowdG = ac.createGain(); crowdG.gain.value = .05; s.connect(f).connect(crowdG).connect(ac.destination); s.start(); } catch (e) { ac = null; } }
function tone(f, t, type = 'sine', v = .3, f2 = f, at = 0) { if (!ac || mute) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f2, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t); }
const swell = (v, t) => { if (!ac || mute) return; const g = crowdG.gain, n = ac.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(v, n + .12); g.exponentialRampToValueAtTime(.05, n + t); };
const SFX = { kick() { tone(150, .16, 'sine', .8, 45); tone(900, .04, 'square', .08, 200); }, apito() { tone(2300, .16, 'square', .05, 2250); tone(2300, .32, 'square', .05, 2200, .2); }, goal() { swell(.55, 3.4); }, save() { swell(.2, 1.6); tone(110, .12, 'triangle', .5, 60); }, wall() { swell(.16, 1.3); tone(95, .14, 'triangle', .6, 50); }, post() { tone(1180, .7, 'triangle', .35, 1100); tone(1770, .5, 'sine', .15, 1700); swell(.3, 1.6); }, out() { swell(.14, 1.4); } };

// ---------- Telas ----------
let view = 'menu', menuA = 0;
const SCR = ['menu', 'levels', 'team', 'online', 'wifi', 'room', 'pick', 'copa', 'conq'], CHEIAS = ['levels', 'copa', 'conq'];
function show(v) {
  view = v; SCR.forEach(s => $(s).hidden = s !== v); $('hud').hidden = v !== 'game'; if (v !== 'end') $('end').hidden = true;
  if (v !== 'game') { U = null; semAviso(); }
  if (v === 'menu') { const n = prog.filter(p => p && p.s).length, k = atual(); $('menuInfo').textContent = n ? `Temporada ${k + 1}: ${vitorias(k)} vitórias. Ao todo, ${n}, com ${pontos()} pontos.`.replace(': 1 vitórias', ': 1 vitória') : 'Ache o ângulo, solte a força na hora e vença o goleiro.'; $('bCopa').textContent = copaViva() ? `Copa: ${FASES[copa.r].toLowerCase()}` : 'Copa'; }
  if (v === 'levels') drawLevels(); if (v === 'copa') drawCopa(); if (v === 'conq') drawConq(); if (v !== 'game') menuScene();
}
function menuScene() { const t = rivais()[0]; stad(3, team, contraste(team, t)); Scene.teams(team, contraste(team, t)); Scene.cut(); }
let stadKey = ''; function stad(i, a, b) { const k = [i, a.c1, a.c2, b.c1, b.c2].join(); if (k !== stadKey) { stadKey = k; Scene.stadium(i, a, b); } }
const pontos = () => prog.reduce((a, p) => a + (p ? p.b : 0), 0).toLocaleString('pt-BR'), NIVEL = f => f < .22 ? 1 : f < .5 ? 2 : f < .75 ? 3 : f < .98 ? 4 : 5;
function drawLevels() {
  const top = atual(), v = vitorias(temp), L = rivais(); $('lvTotal').textContent = pontos() + ' pontos';
  const de = Math.max(0, Math.min(temp - 2, top - 3)), S = []; for (let s = de; s <= Math.min(top, de + 4); s++) S.push(s); if (de) S.unshift(0);
  $('lvTemps').innerHTML = S.map(s => `<button class="chip" data-s="${s}" aria-pressed="${s === temp}">Temporada ${s + 1}</button>`).join('');
  $('lvTime').innerHTML = crest(team) + `<span><b>${esc(team.nome)}</b><small>Trocar de time</small></span>`;
  $('lvInfo').textContent = `${v} ${v === 1 ? 'vitória' : 'vitórias'}. ` + (v < ABRE ? `Com mais ${ABRE - v}, abre a temporada ${temp + 2}.` : faltam(temp) ? `A temporada ${temp + 2} já está aberta.` : 'Você venceu todos!') + ' Jogue na ordem que quiser.';
  $('lvList').innerHTML = C.TIERS.map((t, k) => `<div class="tier t${k}"><h3>${t}</h3><div class="grid">${L.filter(r => r.clube >> 2 === k).map(r => { const i = temp * 20 + r.clube, p = prog[i], l = C.level(temp, r.clube), n = NIVEL(l.f); return `<button class="lv${venceu(i) ? ' won' : ''}" data-i="${i}">${crest(r)}<strong>${esc(r.nome)}</strong><span class="dif" role="img" aria-label="Dificuldade ${n} de 5">${[1, 2, 3, 4, 5].map(q => `<i class="${q <= n ? 'on' : ''}"></i>`).join('')}</span><small>${l.need} gols em ${l.chances}</small>${stars(p ? p.s : 0)}</button>`; }).join('')}</div></div>`).join('');
}
$('lvTemps').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { temp = +b.dataset.s; drawLevels(); } };
$('lvList').onclick = e => { const b = e.target.closest('.lv'); if (b) startLevel(+b.dataset.i); };
document.querySelectorAll('.back').forEach(b => { if (b.id !== 'rmLeave') b.onclick = () => view === 'pick' ? P.back() : show('menu'); });
$('lvTime').onclick = () => escolher({ t: 'Escolha seu time', ok: t => { usar(t); show('levels'); }, back: () => show('levels') });

// ---------- Escolha do time, antes de cada partida ----------
let P = null; const usar = t => { team = limpa(t); store(); }, deClube = i => { if (i < 0) return meu; const t = doClube(i); return limpa({ ...t, ...bate(elenco(t)[0]) }); };
function escolher(o) { P = { back: () => show('menu'), go: 'Continuar', sel: team, ...o }; show('pick'); $('pick').querySelector('.panel').scrollTop = 0; drawPick(); const e = $('pkClubes').querySelector('[aria-pressed=true]'); if (e) e.scrollIntoView({ block: 'center' }); }
function drawPick() {
  const ids = [-1, ...ORDEM].filter(i => i !== P.not); $('pkT').textContent = P.t; $('pkGo').textContent = `${P.go} com ${P.sel.nome}`; $('pkCrest').innerHTML = crest(P.sel);
  chips($('pkClubes'), ids.map(i => { const t = i < 0 ? meu : RIVAIS[i]; return { l: t.nome, h: crest(t) + `<small>${esc(t.nome)}</small>`, c: 'clb' }; }), () => ids.indexOf(P.sel.clube), k => { P.sel = ids[k] === team.clube && !P.dois ? team : deClube(ids[k]); drawPick(); });
  chips($('pkJogs'), elenco(P.sel).map(j => ({ l: `${j[0]}, camisa ${j[1]}, ${C.TIPOS[j[3]]}`, h: rotulo(j), c: 'jg' })), () => qual(P.sel), k => { P.sel = limpa({ ...P.sel, ...bate(elenco(P.sel)[k]) }); drawPick(); });
  clearTimeout(drawPick.t); drawPick.t = setTimeout(() => { if (view === 'pick') Scene.teams(P.sel, contraste(P.sel, RIVAIS[P.sel.clube === 0 ? 1 : 0])); }, 60);
}
$('pkGo').onclick = () => { audio(); P.ok(P.sel); }; $('pkRand').onclick = () => { P.sel = deClube(pickOf(ORDEM.filter(i => i !== P.not && i !== P.sel.clube))); drawPick(); $('pkClubes').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest' }); };

// Editor do time
const ORDEM = CLUBES.map((_, i) => i).sort((a, b) => CLUBES[a].nome.localeCompare(CLUBES[b].nome, 'pt-BR'));
function chips(el, items, get, set) { el.innerHTML = items.map((h, i) => `<button class="chip ${h.c || ''}" data-i="${i}" ${h.st ? `style="${h.st}"` : ''} aria-label="${esc(h.l)}" aria-pressed="${get() === i}">${h.h}</button>`).join(''); el.onclick = e => { const b = e.target.closest('.chip'); if (b) { set(+b.dataset.i); } }; }
// Mudar nome, número, pé ou especialidade edita o batedor escolhido no elenco
function muda(o) { const k = qual(team); team = limpa({ ...team, ...o }); guarda(k, team); store(); drawTeam(false); }
function drawTeam(fields = true) {
  if (fields) { $('tNome').value = team.nome; $('tSigla').value = team.sigla; $('tJog').value = team.jog; $('tNum').value = team.num; $('tCores').innerHTML = CORES.map(([k, l]) => `<label>${l}<input type="color" id="cor-${k}" data-k="${k}" value="${team[k]}"></label>`).join(''); }
  $('crestPrev').innerHTML = crest(team); const up = o => { if (o.pe) return muda(o); team = limpa({ ...team, ...o }); store(); drawTeam(false); };
  chips($('tClube'), [{ l: 'Time próprio', h: 'Time próprio' }, ...ORDEM.map(i => ({ l: CLUBES[i].nome, h: crest(RIVAIS[i]) + `<small>${CLUBES[i].nome}</small>`, c: 'clb' }))], () => team.clube < 0 ? 0 : ORDEM.indexOf(team.clube) + 1, k => { team = k ? doClube(ORDEM[k - 1]) : meu; if (k) team = limpa({ ...team, ...bate(elenco(team)[0]) }); store(); drawTeam(); });
  chips($('tJogs'), elenco(team).map(j => ({ l: `${j[0]}, camisa ${j[1]}, ${C.TIPOS[j[3]]}`, h: rotulo(j), c: 'jg' })), () => qual(team), k => { team = limpa({ ...team, ...bate(elenco(team)[k]) }); store(); drawTeam(); });
  chips($('tTp'), Object.values(C.TIPOS).map(c => ({ l: 'Especialidade: ' + c, h: c })), () => Object.keys(C.TIPOS).indexOf(team.tp), i => muda({ tp: Object.keys(C.TIPOS)[i] }));
  chips($('tCam'), CAMS.map(c => ({ l: c[1], h: c[1] })), () => CAMS.findIndex(c => c[0] === team.cam), i => up({ cam: CAMS[i][0] }));
  chips($('tEsc'), (team.clube >= 0 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]).map(i => ({ l: 'Escudo ' + (i + 1), h: crest({ ...team, esc: i }) })), () => team.esc, i => up({ esc: i }));
  chips($('tPe'), ['Direito', 'Esquerdo'].map(c => ({ l: 'Pé ' + c.toLowerCase(), h: c })), () => team.pe === 'E' ? 1 : 0, i => up({ pe: 'DE'[i] }));
  chips($('tPele'), Scene.SKIN.map((c, i) => ({ l: 'Tom de pele ' + (i + 1), h: '', c: 'sk', st: '--c:' + c })), () => team.pele, i => up({ pele: i }));
  chips($('tCab'), CABS.map(c => ({ l: c, h: c })), () => team.cab, i => up({ cab: i }));
  clearTimeout(drawTeam.t); drawTeam.t = setTimeout(() => { if (view === 'team') Scene.teams(team, contraste(team, rivais()[0])); }, 60);
}
$('team').addEventListener('input', e => { const t = e.target, o = t.dataset.k ? { [t.dataset.k]: t.value } : { nome: $('tNome').value, sigla: $('tSigla').value, jog: $('tJog').value, num: $('tNum').value }; muda(o); });
$('tRand').onclick = () => { const h = () => '#' + [0, 0, 0].map(() => (Math.random() * 13 | 0) * 20 + 10).map(v => v.toString(16).padStart(2, '0')).join(''); const c1 = h(); let c2 = h(); while (dist(c1, c2) < 220) c2 = h(); team = limpa({ ...team, c1, c2, c3: h(), cal: pickOf([c1, c2, '#ffffff', '#0f3d4a']), meia: pickOf([c1, c2, '#ffffff']), bola: c1, cam: pickOf(CAMS)[0], ...(team.clube < 0 ? {} : { nome: meu.nome, sigla: meu.sigla, ...bate(elenco(meu)[0]), clube: -1 }), esc: Math.random() * 4 | 0 }); store(); drawTeam(); };

// ---------- Lance ----------
// U: tudo sobre a cobrança atual. shoot/defend = quem está neste aparelho controla.
let U = null, M = null, holding = 0;
function beginTurn(o) {
  U = { ph: 'aim', wall: { off: 0, men: 4, jac: false }, aim: { x: 0, y: 1.5 }, st: { lat: o.a.pe === 'E' ? 1.3 : -1.3, back: 2.8 }, tec: 0, run: 0, go: null, z: null, zw: .11, zp: .04, sweep: .84, drift: .03, prev: .45, wind: 0, rec: [], rep: null, sim: null, acc: 0, ...o };
  U.k = { x: C.keeperHome(U.spot), sp: 5.4, ...(o.k || {}) }; U.er = { x: C.clamp(C.gauss() * .6, -1.2, 1.2), y: C.gauss() * .35 }; U.aim.x = U.spot.deg >= 0 ? 1.5 : -1.5; U.z = C.zoneFor(U.spot.D, U.zw, U.zp); U.ph0 = Math.random() * 6; U.kx = U.k.x; drags = {}; $('skip').hidden = true; $('grade').className = '';
  holding = 0; stad(U.stad, U.a, U.b); Scene.teams(U.a, U.b); Scene.cut(); semAviso(); $('hud').className = /cpu|copa|treino/.test(U.mode) ? '' : 'multi'; $('tre').hidden = U.mode !== 'treino'; $('treP').hidden = true;
  $('hDist').textContent = U.spot.D.toFixed(1).replace('.', ',') + ' m'; $('hWind').hidden = !U.wind; $('hWindT').textContent = Math.round(Math.abs(U.wind) * 12) + ' km/h'; $('hArrow').style.transform = U.wind < 0 ? 'scaleX(-1)' : '';
  joy(0, 0); tecs(); pose(U.st.lat, U.st.back); gauge(0); hud();
}
function hud() {
  if (!U) return; const sh = U.shoot && U.ph === 'aim', df = U.defend && (U.ph === 'setup' || (U.ph === 'aim' && U.mode !== 'local') || (U.ph === 'fly' && !U.sim.res));
  $('shoot').hidden = !sh; if (sh) mostraBat(); else batedores(false); $('defend').hidden = !df; $('dSet').hidden = U.ph !== 'setup'; $('dPlay').hidden = U.ph === 'setup'; $('dJump').disabled = !U.sim || U.sim.wall.jt != null; $('dDive').disabled = !U.sim || !!U.sim.k.dive; $('defend').className = U.sim && U.sim.k.dive ? 'foi' : '';
  $('hud').classList.toggle('def', !!df); $('hud').classList.toggle('arma', !!df && U.ph === 'setup');
  $('dMen').textContent = U.wall.men + ' na barreira'; $('dJac').setAttribute('aria-pressed', U.wall.jac);
  hint();
}
function hint() {
  if (!U) return; let t = ''; const left = U.dl ? Math.max(0, Math.ceil((U.dl - performance.now()) / 1000)) : 0, s = U.dl ? ` (${left} s)` : '';
  if (U.ph === 'setup') t = U.defend ? `${U.mode === 'local' ? U.b.jog + ', defenda! ' : ''}Arraste a barreira e o goleiro${s}` : `${U.b.jog} está armando a defesa`;
  else if (U.ph === 'aim') t = U.shoot ? (U.mode === 'local' ? `${U.a.jog}, cobre! Depois do chute, ${U.b.jog} toca onde o goleiro pula` : /cpu|copa/.test(U.mode) ? aula() : U.mode === 'online' ? 'Sua cobrança' + s : '') : U.defend ? 'Mexa o goleiro. Quando a bola sair, siga o círculo' : `${U.a.jog} vai cobrar`;
  else if (U.ph === 'wait') t = 'Chute enviado'; else if (U.ph === 'fly' && U.defend && !U.sim.res && !U.sim.k.dive) t = visto.pulo > 2 ? '' : 'Toque no círculo ou deslize para o lado do salto. Laranja: pule já!'; if (U.rep) t = '';
  if ($('hint').textContent !== t) $('hint').textContent = t;
}
let visto = {}; // dicas somem conforme a pessoa aprende cada controle
function aula() { return prog.filter(p => p && p.s).length > 1 ? '' : !visto.pose ? 'Ande com o direcional ou toque no gramado. Quanto mais de lado, mais curva' : !visto.aim ? `Seu pé bom é o ${team.pe === 'E' ? 'esquerdo: fique à direita' : 'direito: fique à esquerda'} da bola. Agora arraste no gol para mirar` : !visto.kick ? 'Segure Chutar para correr e solte na faixa clara' : ''; }
// Avisos. 'info' = faixa pequena no alto, some sozinha ou no primeiro toque; o resto é o resultado do lance, na parte de baixo, longe do gol.
let toT = 0; const semAviso = () => { clearTimeout(toT); $('toast').className = ''; };
function toast(big, chips = [], cls = '') { clearTimeout(toT); $('toast').innerHTML = `<b>${esc(big)}</b><div>${chips.filter(c => c[0]).map(c => `<span class="${c[1] ? 'sum' : ''}">${esc(c[0])}</span>`).join('')}</div>`; $('toast').className = 'on ' + cls; toT = setTimeout(semAviso, cls === 'info' ? 2100 : 2700); }
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if ($('toast').classList.contains('info')) semAviso(); }, true);
function path() { // prévia da trajetória com força ideal, sem contar o vento
  const l = C.launch(U.spot, { x: U.aim.x, y: U.aim.y, c: U.fx.c, dip: U.fx.dip, p: U.z.c + U.fx.v }), n = Math.max(6, Math.round(26 * U.prev)), r = [];
  for (let i = 1; i <= n; i++) { const t = l.T * i / 27; r.push(l.p.map((p, k) => p + l.v[k] * t + l.a[k] * t * t / 2)); } return r;
}
function fire(p, z = U && U.z) {
  if (!U || U.ph !== 'aim' || !U.shoot) return; const s = { ...C.aimToShot(U.aim, U.fx, p, z, U.wind), r: +Math.min(1, U.run).toFixed(3), T: +(U.sweep * U.fx.sweep).toFixed(3), l: +U.st.lat.toFixed(2), b: +U.st.back.toFixed(2) }; visto.kick = 1; s.rn = C.runPlan(s.l, s.b, s.r, s.T).n;
  $('grade').textContent = ['Perfeito!', 'Boa força', 'Fraco', 'Forte demais'][s.q]; $('grade').className = 'on g' + s.q; clearTimeout(fire.t); fire.t = setTimeout(() => $('grade').className = '', 1250); if (!s.q) { tone(1320, .12, 'sine', .2); tone(1760, .25, 'sine', .2, 1760, .09); }
  if (U.mode === 'online') { U.ph = 'wait'; Net.put({ s: { ...s, k: U.key } }); hud(); } else launchSim(s);
}
function launchSim(s) { U.sim = C.makeSim(U.spot, s, U.wall, U.k); if (U.ai) U.sim.ai = U.ai; U.ph = 'fly'; U.acc = 0; U.rec = []; hud(); }
// Replay por trás do gol, em câmera lenta, a partir das posições gravadas
function replay(then) { const u = U; if (!U || !U.sim || U.rec.length < 90) return then(); U.rep = { n: Math.max(-60, 2 - (U.sim.shot.rn || C.RUN)), end: U.sim.resN + 42, then: () => { if (U === u) { U.rep = null; $('skip').hidden = true; then(); } } }; semAviso(); $('skip').hidden = false; Scene.cut(); hint(); }
function repSim(dt) { const r = U.rep; r.n += dt * 120 * (r.n < 0 ? .8 : .5); if (r.n >= r.end) { r.then(); return null; } const n = Math.floor(r.n), a = U.rec[C.clamp(n + (U.sim.shot.rn || C.RUN) - 1, 0, U.rec.length - 1)], b = U.rec[C.clamp(n + (U.sim.shot.rn || C.RUN), 0, U.rec.length - 1)], f = r.n - n; return { ...U.sim, n: r.n, b: { p: a.p.map((v, i) => C.lerp(v, b.p[i], f)), v: [0, 0, 0], in: a.in, held: a.held }, k: { ...U.sim.k, x: a.x }, res: n >= U.sim.resN ? U.sim.res : null }; }
$('skip').onclick = () => U && U.rep && U.rep.then();
function doDive(x, y) {
  if (!U || !U.defend || !U.sim || U.sim.k.dive || U.sim.res) return; if (U.sim.n <= 0) { U.quer = [x, y]; return; } // pediu antes do chute: pula assim que a bola sair
  C.humanDive(U.sim, x, y); visto.pulo = (visto.pulo || 0) + 1; tone(240, .12, 'triangle', .2, 420); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} pub(1); hud();
}
// Botão e teclado: pula para onde o direcional aponta; parado, sobe reto
function dirDive() { if (!U || !U.sim || !U.defend) return; let x = J.x + (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), y = J.y + (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const k = U.sim.k; l < .25 ? doDive(k.x, 1.9) : doDive(k.x + x * 2.8, C.clamp(1.2 - y * 1.25, .25, 2.4)); }
const VG = 3.2; function andaGol(dt, x) { if (!U.defend || !x) return; const k = U.sim ? U.sim.k : U.k; if (U.sim && (U.sim.k.dive || U.sim.res)) return; k.x = C.clamp(k.x + C.clamp(x, -1, 1) * VG * dt, -2.8, 2.8); if (U.sim) U.k.x = k.x; }
// Por que a bola entrou, para a próxima
function porque(s) { const d = s.k.dive, e = s.ev.find(e => e.r === 'goal'); if (!e) return ''; if (!d) return 'O goleiro não pulou'; const dx = e.p[0] - s.k.x; if (Math.abs(dx) > .8 && Math.sign(dx) !== Math.sign(d.x - s.k.x)) return 'Pulou para o lado errado'; if (Math.hypot(d.x - e.p[0], d.y - e.p[1]) > .95) return 'Errou o canto'; const t = (e.n - d.n) * C.DT; return t < C.reachT(s.k.sp, Math.hypot(d.x - s.k.x, d.y - 1.25)) - .03 ? 'Pulou tarde' : t > C.reachT(s.k.sp, Math.hypot(d.x - s.k.x, d.y - 1.25)) + .18 ? 'Pulou cedo' : 'Por pouco!'; }
function doJump() { if (U && U.defend && U.sim && U.sim.wall.jt == null) { U.sim.wall.jt = Math.max(1, U.sim.n + 1); pub(1); hud(); } }
const NOMES = { goal: 'Gol!', save: 'Defendeu!', wall: 'Na barreira!', post: 'Na trave!', out: 'Pra fora!', tempo: 'Tempo esgotado' };
function sounds(sim, n0) { if (n0 <= 0 && sim.n > 0) SFX.kick(); for (const e of sim.ev) if (!e.done && e.n <= sim.n) { e.done = 1; if (e.t === 'postin') SFX.post(); if (e.r === 'post' || e.t === 'postin') Scene.hit(1); if (e.r) SFX[e.r](); Scene.fx(e.r === 'goal' ? 'goal' : e.t === 'postin' ? 'post' : e.r, e.p, [U.a.c1, U.a.c2]); if (e.r === 'goal') Scene.confetti([U.a.c1, U.a.c2, '#ffffff']); } }

const rec = s => { if (U.rec.length < 900) U.rec.push({ p: [...s.b.p], in: s.b.in, held: s.b.held, x: s.k.x }); };
function advance(dt) {
  const s = U.sim; if (!s) return; const n0 = s.n;
  if (U.watch) { // assistindo à simulação de quem defende
    const h = U.watch; U.clock += dt / C.DT; if (!h.f) { if (h.n - U.clock > 40) U.clock = h.n - 14; U.clock = Math.min(U.clock, h.n); } s.wall.jt = h.jt; if (!s.k.dive) s.k.x = h.x; s.k.dive = h.dv;
    let g = 0; while (s.n < U.clock && g++ < 400) { s.n++; if (s.n > 0) C.stepBall(s.b); for (const e of h.ev) if (e.n === s.n) { C.applyEvent(s, e); s.ev.push({ ...e }); } rec(s); }
  } else { U.acc += dt; while (U.acc >= C.DT) { U.acc -= C.DT; if (U.quer && s.n > 0) { const q = U.quer; U.quer = null; doDive(...q); } const had = s.res; C.step(s); rec(s); if (!had && s.res) { pub(1); resolved(s); } } pub(); }
  sounds(s, n0); if (n0 < 0 && s.n >= 0) hud();
}
function resolved(s) { hud(); if (U.mode === 'cpu') cpuDone(s); else if (U.mode === 'copa') copaDone(s); else if (U.mode === 'treino') treinoDone(s); else if (U.mode === 'local') localDone(s); else setTimeout(pub, 250, 1); }
let pubT = 0;
function pub(now) { // quem defende transmite o lance
  if (!U || U.mode !== 'online' || !U.defend || !U.sim) return; const t = performance.now(); if (!now && t - pubT < 45) return; pubT = t; const s = U.sim;
  if (U.sent) return; if (s.res && s.n > s.resN + 15) U.sent = 1;
  Net.put({ h: { k: U.key, n: s.n, x: s.k.x, dv: s.k.dive, jt: s.wall.jt, ev: s.ev.map(({ done, ...e }) => e), res: s.res, f: U.sent ? 1 : 0 } });
}

// ---------- Contra a máquina ----------
const mostra = (ms, then) => { const u = U; setTimeout(() => { if (U === u) u.sim.res === 'goal' ? replay(then) : then(); }, ms); };
function startLevel(i, old) { const L = C.level(i / 20 | 0, i % 20), r = RIVAIS[i % 20]; temp = L.s; M = { mode: 'cpu', i, L, k: 0, goals: 0, pts: 0, streak: 0, log: [], ...old }; show('game'); SFX.apito(); cpuTurn(); if (!old) { toast(r.nome, [[`Temporada ${L.s + 1}`], [`No gol: ${r.gk}`], [`Faça ${L.need} ${L.need > 1 ? 'gols' : 'gol'} em ${L.chances} cobranças`, 1]], 'info'); } }
const doNivel = (L, sp, side) => ({ spot: sp, shoot: true, zw: L.zw, zp: L.zp, sweep: L.sweep, drift: L.drift, shuf: L.shuf, prev: L.preview, wind: L.wind ? Math.round((Math.random() * 2 - 1) * L.wind * 10) / 10 : 0,
  wall: { off: C.gauss() * .15, men: L.men, jac: Math.random() < L.jac }, k: { sp: L.sp, x: C.clamp(C.keeperHome(sp) + side * L.read, -1.5, 1.5) }, ai: C.cpuBrain(L) });
function cpuTurn() {
  M.side = M.side || 0; const L = M.L, r = RIVAIS[M.i % 20], sp = C.levelSpot(L, M.k);
  beginTurn({ mode: 'cpu', a: team, b: contraste(team, r), stad: L.tier, ...doNivel(L, sp, M.side) });
  bug();
}
function bug() {
  if (M.mode === 'cpu') { $('hCrest').innerHTML = crest(team); $('hA').textContent = `${team.sigla} × ${RIVAIS[M.i % 20].sigla}: ${M.goals} de ${M.L.need} gols`; $('hB').innerHTML = `<span class="pips" role="img" aria-label="Restam ${M.L.chances - M.k} de ${M.L.chances} chances">${Array.from({ length: M.L.chances }, (_, i) => `<i class="${i < M.k ? M.log[i] === 'goal' ? 'g' : 'x' : i === M.k ? 'n' : ''}"></i>`).join('')}</span>`; $('hScore').textContent = M.pts; $('board').hidden = true; }
}
function cpuDone(s) {
  const ok = s.res === 'goal'; M.k++; M.side = C.clamp(M.side * .5 + Math.sign(s.shot.x) * .6, -1, 1); // ele aprende o canto que você repete
  M.log.push(s.res); M.streak = ok ? M.streak + 1 : 0;
  if (ok) { const p = C.score(s, C.evHit(s), M.streak); M.goals++; M.pts += p.total; toast('Gol!', [...p.lines.map(l => [`${l[0]} +${l[1]}`]), ...(p.mult > 1 ? [[`Sequência ×${String(p.mult).replace('.', ',')}`]] : []), [`+${p.total}`, 1]], 'goal'); } else toast(NOMES[s.res], s.res === 'save' && U.b.gk ? [[U.b.gk]] : []);
  conta(s, M.streak); bug(); const over = M.k >= M.L.chances || M.goals + M.L.chances - M.k < M.L.need; mostra(ok ? 1900 : 1700, () => over ? cpuEnd() : cpuTurn());
}
function endBox(title, st, rows, btns) { $('eT').textContent = title; $('eStars').innerHTML = st == null ? '' : stars(st); $('eBody').innerHTML = rows; $('eBtns').innerHTML = ''; btns.forEach(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; if (!i) b.className = 'go'; b.onclick = () => { $('end').hidden = true; f(); }; $('eBtns').append(b); }); $('end').hidden = false; $('eBtns').firstChild.focus({ preventScroll: true }); }
const row = (a, b) => `<div class="sumr"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
function cpuEnd() {
  const { L, goals, pts, i } = M, win = goals >= L.need, s = !win ? 0 : goals >= Math.min(L.chances, L.need + 2) ? 3 : goals > L.need ? 2 : 1, o = prog[i] || { s: 0, b: 0 }, rec = win && pts > o.b, S = L.s, v0 = vitorias(S), f0 = faltam(S);
  if (win) { prog[i] = { s: Math.max(o.s, s), b: Math.max(o.b, pts) }; store(); } semAviso(); SFX.apito();
  const list = ['Ver jogos', () => show('levels')], again = [win ? 'Repetir jogo' : 'Tentar de novo', () => startLevel(i)];
  const v = vitorias(S), abriu = v0 < ABRE && v >= ABRE, f1 = faltam(S), fechou = f0 > 0 && !f1;
  endBox(fechou ? `Campeão da temporada ${S + 1}!` : win ? 'Vitória!' : 'Não foi dessa vez', s, row('Gols', `${goals} de ${M.k}`) + (win ? '' : row('Precisava de', L.need)) + row('Pontos', pts + (rec ? ' (recorde)' : '')) + row(`Temporada ${S + 1}`, `${v} ${v === 1 ? 'vitória' : 'vitórias'}` + (f1 ? `, ${f1 === 1 ? 'falta 1 rival' : `faltam ${f1} rivais`}` : '')) + (abriu ? row('Nova fase', `Temporada ${S + 2} aberta`) : ''), win ? [['Próximo jogo', () => startLevel(proximo(i))], again, list] : [again, list]);
}

// ---------- Dois no mesmo aparelho ----------
function startLocal(b) { M = { mode: 'local', k: 0, T: [team, b], sc: [{ p: 0, g: 0 }, { p: 0, g: 0 }], stad: Math.random() * 5 | 0 }; show('game'); SFX.apito(); localTurn(); }
function duelSpot() { return C.spot(Math.round((17 + Math.random() * 12) * 10) / 10, Math.round((Math.random() * 2 - 1) * 32)); }
function localTurn() {
  const a = M.k % 2; if (!a) { M.sp = duelSpot(); M.w = Math.random() < .5 ? 0 : Math.round((Math.random() * 2 - 1) * 12) / 10; }
  beginTurn({ mode: 'local', a: M.T[a], b: M.T[1 - a], stad: M.stad, spot: M.sp, wind: M.w, shoot: true, defend: true, ph: 'setup' }); hud(); localBug();
}
function localBug() { const [x, y] = M.sc; $('hCrest').innerHTML = crest(U.a); $('hA').textContent = `${M.T[0].sigla} × ${M.T[1].sigla}`; $('hB').textContent = `Cobrança ${Math.min(5, (M.k >> 1) + 1)} de 5`; $('hScore').textContent = `${x.g} × ${y.g}`; board([0, 1].map(i => [M.T[i].jog, M.sc[i].p])); }
function board(r) { $('board').hidden = false; $('board').innerHTML = r.map(([n, p]) => `<div><span>${esc(n)}</span><b>${+p}</b></div>`).join(''); }
function localDone(s) {
  const a = M.k % 2, A = M.sc[a], B = M.sc[1 - a]; if (s.res === 'goal') { const p = C.score(s, C.evHit(s), 1); A.g++; A.p += p.total; toast('Gol!', [[porque(s)], [`${M.T[a].jog} +${p.total}`, 1]], 'goal'); } else { const d = s.res === 'save' || s.res === 'wall' ? 100 : 50; B.p += d; toast(NOMES[s.res], [[`${M.T[1 - a].jog} +${d}`, 1]]); }
  localBug(); M.k++; mostra(2000, () => { if (M.k < 10) return localTurn(); const [x, y] = M.sc, w = x.g !== y.g ? (x.g > y.g ? 0 : 1) : x.p !== y.p ? (x.p > y.p ? 0 : 1) : -1; semAviso();
    endBox(w < 0 ? 'Empate!' : `${M.T[w].nome} venceu!`, null, [0, 1].map(i => row(`${M.T[i].nome} (${M.T[i].jog})`, `${M.sc[i].g} gols, ${M.sc[i].p} pts`)).join(''), [['Revanche', () => startLocal(M.T[1])], ['Trocar times', duelo], ['Menu', () => show('menu')]]); });
}

function duelo() { escolher({ t: 'Jogador 1: seu time', ok: t => { usar(t); const back = duelo, r = deClube(pickOf(ORDEM.filter(i => i !== team.clube))); escolher({ t: 'Jogador 2: seu time', dois: 1, not: team.clube, sel: r, go: 'Jogar', back, ok: b => startLocal({ ...contraste(team, b) }) }); } }); }

// ---------- Copa: mata-mata de 16 times, cobrando e defendendo ----------
const FASES = ['Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'], copaViva = () => !!copa && !copa.fora && !copa.camp;
const daCopa = i => i === copa.time.clube ? limpa(copa.time) : RIVAIS[i], meuJogo = () => copa.m[copa.r].find(m => m[0] === copa.time.clube || m[1] === copa.time.clube), rivalCopa = () => { const m = meuJogo(); return m[0] === copa.time.clube ? m[1] : m[0]; };
function novaCopa() { escolher({ t: 'Escolha seu time para a Copa', go: 'Disputar', ok: t => { usar(t); const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, L = mix([team.clube, ...mix(ORDEM.filter(i => i !== team.clube)).slice(0, 15)]); copa = { time: team, r: 0, m: [pares(L)] }; store(); show('copa'); } }); }
const pares = L => L.reduce((a, x, i) => (i % 2 ? a[a.length - 1].push(x, null, null) : a.push([x]), a), []);
// Os outros jogos da fase: cinco cobranças para cada, e segue alternado se empatar
function simula(m) { const f = i => .32 + .2 * Math.max(0, i) / 19; let a = 0, b = 0, k = 0; do { a += Math.random() < f(m[0]) ? 1 : 0; b += Math.random() < f(m[1]) ? 1 : 0; k++; } while (k < 5 || a === b); m[2] = a; m[3] = b; }
function drawCopa() {
  if (!copa) return; const viva = copaViva(), t = est.copas || 0; $('cpTit').textContent = t ? `${t} ${t === 1 ? 'título' : 'títulos'}` : '';
  $('cpMsg').textContent = copa.camp ? 'Você é o campeão da Copa!' : copa.fora ? `Eliminado: ${FASES[copa.r].toLowerCase()}.` : `${FASES[copa.r]} contra ${daCopa(rivalCopa()).nome}. São 5 cobranças para cada time, e você também defende.`;
  $('cpGo').textContent = viva ? 'Jogar' : 'Nova copa'; $('cpNova').hidden = !viva;
  $('cpList').innerHTML = copa.m.map((ms, r) => `<div class="tier t${r + 1}"><h3>${FASES[r]}</h3><div class="jogos">${ms.map(m => { const eu = m[0] === copa.time.clube || m[1] === copa.time.clube, fim = m[2] != null, l = k => `<span class="${fim && m[2 + k] < m[3 - k] ? 'fora' : ''}">${crest(daCopa(m[k]))}<b>${esc(daCopa(m[k]).nome)}</b><i>${fim ? m[2 + k] : ''}</i></span>`; return `<div class="jogo${eu ? ' eu' : ''}">${l(0)}${l(1)}</div>`; }).join('')}</div></div>`).reverse().join('');
}
$('cpGo').onclick = () => { audio(); copaViva() ? startCopa() : novaCopa(); }; $('cpNova').onclick = novaCopa;
function startCopa() {
  usar(copa.time); const r = RIVAIS[rivalCopa()]; M = { mode: 'copa', k: 0, g: [0, 0], log: [[], []], side: 0, streak: 0, L: C.level(Math.min(4, est.copas || 0) * .6 + copa.r * .35, r.clube), r };
  show('game'); SFX.apito(); copaTurn(); toast(r.nome, [[FASES[copa.r]], [`No gol: ${r.gk}`], ['5 cobranças para cada time', 1]], 'info');
}
function copaTurn() {
  const L = M.L, r = contraste(team, M.r); if (M.k % 2 === 0) { M.sp = C.levelSpot(L, M.k >> 1); beginTurn({ mode: 'copa', a: team, b: r, stad: copa.r + 1, ...doNivel(L, M.sp, M.side) }); M.w = U.wind; }
  else { const e = JOGADORES[CLUBES[M.r.clube].sigla].j; beginTurn({ mode: 'copa', a: limpa({ ...r, ...bate(pickOf(e)) }), b: team, stad: copa.r + 1, spot: M.sp, wind: M.w, shoot: false, defend: true, ph: 'setup' }); keeperSp(); }
  copaBug();
}
const pips = (l, n) => `<span class="pips">${Array.from({ length: Math.max(5, l.length + (n ? 1 : 0)) }, (_, i) => `<i class="${i < l.length ? l[i] ? 'g' : 'x' : n && i === l.length ? 'n' : ''}"></i>`).slice(-5).join('')}</span>`;
function copaBug() { $('board').hidden = true; $('hCrest').innerHTML = crest(U.a); $('hA').textContent = `${team.sigla} × ${M.r.sigla}`; const v = M.k % 2; $('hB').innerHTML = `<span class="duas" role="img" aria-label="${M.g[0]} gols seus e ${M.g[1]} do rival">${pips(M.log[0], !v)}${pips(M.log[1], v)}</span>`; $('hScore').textContent = `${M.g[0]} × ${M.g[1]}`; }
// Contra a máquina, na defesa: o cobrador se posiciona, corre e bate
function bot(dt) {
  if (!$('treP').hidden) return;
  const b = U.bot; b.t += dt; const s = b.s, dx = s.l - U.st.lat, dy = s.b - U.st.back, d = Math.hypot(dx, dy);
  if (d > .02 && !b.t0) { const k = Math.min(1, 2.9 * dt / d); U.st = { lat: U.st.lat + dx * k, back: U.st.back + dy * k }; b.t = 0; return; }
  if (b.t < b.espera) return; b.t0 = b.t0 || b.t; const u = Math.min(1, (b.t - b.t0) / s.T); U.run = Math.min(u, s.r); if (u >= s.r) { U.st = { lat: s.l, back: s.b }; U.bot = null; launchSim(s); }
}
function copaDone(s) {
  const v = M.k % 2, ok = s.res === 'goal'; M.k++; M.log[v].push(ok ? 1 : 0); if (ok) M.g[v]++;
  if (!v) { M.streak = ok ? M.streak + 1 : 0; M.side = C.clamp(M.side * .5 + Math.sign(s.shot.x) * .6, -1, 1); } toast(NOMES[s.res], v ? [[ok ? porque(s) : s.res === 'save' || s.res === 'wall' ? 'Bela defesa!' : 'Escapou!']] : s.res === 'save' ? [[M.r.gk]] : [], ok ? 'goal' : '');
  if (!v) conta(s, M.streak); else if (s.res === 'save') marca('def'); copaBug();
  const [a, b] = M.g, ra = Math.max(0, 5 - M.log[0].length), rb = Math.max(0, 5 - M.log[1].length), over = M.k <= 10 ? a > b + rb || b > a + ra : M.k % 2 === 0 && a !== b;
  mostra(1800, () => { if (over) return copaEnd(); copaTurn(); if (M.k === 10) toast('Alternadas!', [['Quem fizer e defender, passa', 1]], 'info'); });
}
function copaEnd() {
  const ms = copa.m[copa.r], m = meuJogo(), eu = m[0] === copa.time.clube ? 0 : 1, win = M.g[0] > M.g[1], F = FASES[copa.r]; m[2 + eu] = M.g[0]; m[3 - eu] = M.g[1]; ms.forEach(x => { if (x !== m) simula(x); });
  if (!win) copa.fora = 1; else if (copa.r === 3) { copa.camp = 1; marca('copas'); } else { copa.r++; copa.m.push(pares(ms.map(x => x[2] > x[3] ? x[0] : x[1]))); } store(); semAviso(); SFX.apito(); if (copa.camp) { SFX.goal(); Scene.fx('taca', [0, 1, 0], [team.c1, team.c2]); Scene.confetti([team.c1, team.c2, '#ffd34d']); }
  endBox(copa.camp ? 'Campeão da Copa!' : win ? 'Classificado!' : 'Eliminado', null, row(F, `${M.g[0]} × ${M.g[1]}`) + row('Rival', M.r.nome) + (win && !copa.camp ? row('Agora', `${FASES[copa.r]}: ${daCopa(rivalCopa()).nome}`) : ''), win && !copa.camp ? [['Próxima fase', startCopa], ['Ver chave', () => show('copa')]] : [['Nova copa', novaCopa], ['Ver chave', () => show('copa')], ['Menu', () => show('menu')]]);
}

// ---------- Treino livre ----------
let T = { d: 0, D: 21, a: 14, m: 3, w: 0, g: 1 }; const GOL = ['Iniciante', 'Bom', 'Craque'];
function startTreino() { M = { mode: 'treino', n: 0, g: 0, d: T.d }; show('game'); treinoTurn(); toast('Treino livre', [['Sem limite de cobranças'], ['Em Ajustar, treine também a defesa', 1]], 'info'); }
function treinoTurn() { const L = C.level([0, 1, 4][T.g], [0, 8, 19][T.g]), st = U && U.mode === 'treino' && U.shoot ? [U.st, U.tec, U.aim] : null; M.L = L;
  if (T.d) { const i = pickOf(ORDEM.filter(i => i !== team.clube)), r = RIVAIS[i]; beginTurn({ mode: 'treino', a: limpa({ ...contraste(team, r), ...bate(pickOf(JOGADORES[CLUBES[i].sigla].j)) }), b: team, stad: 3, spot: C.spot(T.D, T.a), wind: T.w, shoot: false, defend: true, ph: 'setup', wall: { off: 0, men: T.m, jac: false } }); keeperSp(); ready(); U.bot.espera += .5; return treinoBug(); }
  beginTurn({ mode: 'treino', a: team, b: contraste(team, rivais()[T.g * 9]), stad: 3, ...doNivel(L, C.spot(T.D, T.a), 0), wind: T.w, prev: .7, wall: { off: 0, men: T.m, jac: false } }); if (st) { U.tec = st[1]; U.aim = { ...st[2] }; tecs(); pose(st[0].lat, st[0].back); } treinoBug(); }
function treinoBug() { $('board').hidden = true; $('hCrest').innerHTML = crest(team); $('hA').textContent = T.d ? 'Treino de defesa' : 'Treino livre'; $('hB').textContent = M.n ? `${Math.round(M.g / M.n * 100)}% ${T.d ? 'sem gol' : 'de acerto'}` : T.d ? 'Pegue o que puder' : 'Bata à vontade'; $('hScore').textContent = `${M.g}/${M.n}`; }
function treinoDone(s) { M.n++; const ok = s.res === 'goal'; if (ok === !T.d) M.g++; toast(NOMES[s.res], T.d && ok ? [[porque(s)]] : [], ok ? 'goal' : ''); treinoBug(); const u = U; setTimeout(() => { if (U === u) treinoTurn(); }, 1500); }
const TRE = [['d', 'Treinar', 0, 1, 1, v => v ? 'Defesa' : 'Cobrança'], ['D', 'Distância', 17, 33, 1, v => v + ' m'], ['a', 'Posição', -35, 35, 1, v => v ? Math.abs(v) + '° à ' + (v < 0 ? 'esquerda' : 'direita') : 'De frente'], ['m', 'Barreira', 0, 6, 1, v => v ? v + (v > 1 ? ' jogadores' : ' jogador') : 'Sem barreira'], ['w', 'Vento', -2, 2, .5, v => v ? Math.round(Math.abs(v) * 12) + ' km/h para a ' + (v < 0 ? 'esquerda' : 'direita') : 'Sem vento'], ['g', 'Nível da máquina', 0, 2, 1, v => GOL[v]]];
$('treL').innerHTML = TRE.map(([k, l, a, b, st]) => `<label><span>${l}<b id="tr-${k}"></b></span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}"></label>`).join('');
const drawTre = () => TRE.forEach(([k, , , , , f]) => { $('tr-' + k).textContent = f(T[k]); $('treL').querySelector(`[data-k=${k}]`).value = T[k]; });
$('tre').onclick = () => { if (!U || U.ph !== 'aim' || holding || U.run) return; joy(0, 0); batedores(false); drawTre(); $('treP').hidden = !$('treP').hidden; }; $('treL').oninput = e => { T[e.target.dataset.k] = +e.target.value; drawTre(); };
$('treOk').onclick = () => { $('treP').hidden = true; if (U && U.ph === 'aim') { semAviso(); if (M.d !== T.d) { M.d = T.d; M.n = M.g = 0; } treinoTurn(); } };

// ---------- Conquistas ----------
const CONQ = [['gols', 1, 'Primeiro gol', 'Faça um gol de falta'], ['gols', 50, 'Artilheiro', 'Faça 50 gols'], ['gols', 250, 'Lenda da bola parada', 'Faça 250 gols'], ['gav', 10, 'Na gaveta', 'Acerte 10 gols no ângulo'], ['triv', 5, 'Três dedos', 'Faça 5 gols de trivela'], ['ruim', 5, 'Ambidestro', 'Faça 5 gols de pé ruim'], ['longe', 5, 'Pombo sem asa', 'Faça 5 gols de 27 metros ou mais'], ['trave', 3, 'Beijou a trave', 'Faça 3 gols com a bola batendo na trave'], ['seq', 4, 'Pé quente', 'Faça 4 gols seguidos no mesmo jogo'], ['def', 10, 'Paredão', 'Defenda 10 cobranças na Copa'], ['copas', 1, 'Dono da Copa', 'Vença uma Copa'], ['copas', 5, 'Dinastia', 'Vença 5 Copas']];
function marca(k, v) { const a = est[k] || 0, b = v ? Math.max(a, v) : a + 1; est[k] = b; for (const [c, n, t] of CONQ) if (c === k && a < n && b >= n) { $('conqT').textContent = t; $('conqA').className = ''; void $('conqA').offsetWidth; $('conqA').className = 'on'; tone(880, .12, 'triangle', .2, 880, .3); tone(1320, .25, 'triangle', .2, 1320, .42); } store(); }
function conta(s, seq) { if (s.res !== 'goal') return; const h = C.evHit(s); marca('gols'); if (h && Math.abs(h[0]) > 2.75 && h[1] > 1.6) marca('gav'); if (s.shot.tc === 2) marca('triv'); if (s.shot.wk) marca('ruim'); if (s.spot.D >= 27) marca('longe'); if (s.ev.some(e => e.t === 'postin')) marca('trave'); marca('seq', seq); }
function drawConq() { const ok = CONQ.filter(([k, n]) => (est[k] || 0) >= n).length; $('cqN').textContent = `${ok} de ${CONQ.length}`; $('cqList').innerHTML = CONQ.map(([k, n, t, d]) => { const v = Math.min(n, est[k] || 0); return `<div class="cq${v >= n ? ' ok' : ''}"><b>${t}</b><small>${d}</small><span class="bar"><i style="width:${v / n * 100}%"></i></span><em>${v} de ${n}</em></div>`; }).join(''); }

// ---------- Sala online ----------
let code = '', rounds = 3, seen = '';
async function openOnline(m) {
  if (window.NG_SOLTO) { show('online'); $('onBody').hidden = !Wifi.ok; $('onMsg').hidden = Wifi.ok && !m; $('onMsg').textContent = Wifi.ok ? m || '' : 'Este navegador não deixa os aparelhos se ligarem. Abra o jogo no Chrome ou no Safari.'; return; }
  show('online'); $('onBody').hidden = true; $('onMsg').hidden = false; $('onMsg').textContent = 'Conectando…'; const r = await Net.connect().catch(() => null);
  if (view !== 'online') return; if (!r) { $('onMsg').textContent = 'Você não tem acesso às salas deste jogo. Peça ao dono para te convidar pelo e-mail da sua conta do Claude, em Compartilhar, e abra o jogo de novo pelo convite. Ou jogue pela versão sem conta: peça o arquivo na-gaveta.html a ele.'; return; }
  $('onMsg').hidden = true; $('onBody').hidden = false;
  Net.onLobby(l => { $('onList').innerHTML = l.length ? l.map(o => `<div class="pl"><span></span><span><b>${esc(o.c)}</b><small>${esc(o.n)}, ${o.q} na sala</small></span><button data-c="${esc(o.c)}">Entrar</button></div>`).join('') : '<p class="note">Nenhuma sala aberta. Crie uma e passe o código.</p>'; });
}
$('onList').onclick = e => { const b = e.target.closest('[data-c]'); if (b) enter(b.dataset.c); };
const SALA = { semsala: 'Não achei essa sala. Confira o código e se quem criou está com o jogo aberto.', servidor: 'Não consegui falar com o servidor das salas. Confira a internet e tente de novo. No mesmo Wi-Fi, dá para usar o modo Mesmo Wi-Fi.', cheia: 'A sala está cheia, com 10 pessoas.', rede: 'Achei a sala, mas as duas redes não deixaram os aparelhos se ligarem. Tente os dois no mesmo Wi-Fi, ou troque entre Wi-Fi e dados móveis.' };
const novoCod = () => Array.from({ length: 4 }, () => pickOf([...'ABCDEFGHJKLMNPRSTUVXZ'])).join('');
$('onNew').onclick = () => enter(novoCod(), 1);
$('onJoin').onclick = () => { const c = $('onCode').value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(c)) enter(c); else { $('onMsg').hidden = false; $('onMsg').textContent = 'O código tem 4 letras.'; } };
$('onCode').onkeydown = e => { if (e.key === 'Enter') $('onJoin').click(); };
async function enter(c, cria) {
  if (window.NG_SOLTO) return enterLivre(c, cria);
  code = c; seen = ''; show('room'); $('rmCode').textContent = c; $('rmList').innerHTML = ''; $('rmHost').hidden = true; $('rmMsg').textContent = 'Entrando…';
  try { await Net.join(c, team, sync); } catch (e) { if (code === c) { show('online'); $('onMsg').hidden = false; $('onMsg').textContent = 'Não consegui entrar nessa sala. Tente de novo em instantes.'; } }
}
async function enterLivre(c, cria) {
  code = c; seen = ''; const n = ++vezS; show('room'); $('rmCode').textContent = c; $('rmList').innerHTML = ''; $('rmHost').hidden = $('rmWifi').hidden = $('rmLink').hidden = true; $('rmMsg').textContent = cria ? 'Criando a sala…' : 'Procurando a sala…'; let r;
  try { for (let i = 0; !r; i++) try { r = cria ? await Wifi.abreSala(c) : await Wifi.entraSala(c); } catch (e) { if (e.message !== 'ocupada' || i > 3) throw e; c = novoCod(); if (n === vezS) { code = c; $('rmCode').textContent = c; } } }
  catch (e) { if (n === vezS && code) { code = ''; openOnline(SALA[e.message] || SALA.rede); } return; }
  if (n !== vezS || !code) return r.leave(); $('rmLink').href = zap(`Bora bater falta no Na Gaveta? ${site ? 'Abra: ' + site + '#sala-' + c : 'Abra o arquivo do jogo, toque em Sala com amigos e entre com o código ' + c}`); await Net.join(c, team, sync, r);
}
let vezS = 0;
function quit() { code = ''; vezS++; Net.leave(); }

// ---------- Mesmo Wi-Fi ----------
let elo = null, vez = null, conv = 0; // elo: sala que este aparelho criou; vez: convite recebido, esperando a ligação
const naWifi = () => code === 'WIFI', site = /^https?:$/.test(location.protocol) ? location.href.split('#')[0] : '', zap = t => 'https://wa.me/?text=' + encodeURIComponent(t);
const WF = { vazio: 'Não achei o código nessa mensagem. Cole a mensagem inteira.', cortado: 'O código veio incompleto. Copie a mensagem inteira e cole de novo.', velho: 'Essa resposta é de outro convite. Mande um convite novo.', usado: 'Esse convite já foi usado. Mande um novo.', cheia: 'A sala está cheia, com 10 pessoas.', rede: 'Os aparelhos não se acharam. Confira se estão no mesmo Wi-Fi, sem VPN, e tente com um convite novo.' };
async function copia(t, b) { let ok = 1; try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (x) { ok = 0; } a.remove(); } const v = b.dataset.v = b.dataset.v || b.textContent; b.textContent = ok ? 'Copiado' : 'Não copiou'; setTimeout(() => b.textContent = v, 1500); }
function telaWifi(p, m) { show('wifi'); for (const i of ['wfGet', 'wfApp', 'wfAns']) $(i).hidden = i !== p; $('wfMsg').hidden = !m; $('wfMsg').textContent = m || ''; }
function largaVez() { if (vez) { vez.cancela(); vez = null; } }
const abreWifi = m => { largaVez(); $('wfIn').value = ''; telaWifi('wfApp', m); };
$('bWifi').onclick = () => { audio(); if (!window.NG_SOLTO) { $('wfT').textContent = 'Jogar sem conta'; return telaWifi('wfGet'); } if (!Wifi.ok) return telaWifi('', 'Este navegador não deixa os aparelhos se ligarem. Abra o jogo no Chrome.'); escolher({ t: 'Escolha seu time', ok: t => { usar(t); const h = location.hash; abreWifi(); if (/ngc[a-z2-7]{90}/.test(h)) { history.replaceState(null, '', location.href.split('#')[0]); aceita(h); } } }); };
$('wfBack').onclick = () => { if (vez) return abreWifi(); show('menu'); };
$('wfSave').onclick = async () => { const m = t => { $('wfMsg').hidden = !t; $('wfMsg').textContent = t; }, b = $('wfSave'); b.disabled = true; m('Preparando o arquivo…');
  try { const d = window.claude && claude.use ? await Promise.race([claude.use('downloads'), new Promise(r => setTimeout(r, 15000, null))]) : null; if (!d) throw { code: 'fora' }; const r = await fetch('na-gaveta-wifi.txt'); if (!r.ok) throw { code: 'fora' }; await d.save({ filename: 'na-gaveta.html', data: await r.text() }); m('Pronto. Agora mande o arquivo na-gaveta.html para os amigos.'); }
  catch (e) { m(e && e.code === 'declined' ? 'O arquivo não foi baixado.' : e && e.code === 'rate_limited' ? 'Espere um instante e tente de novo.' : 'Sem conta do Claude não dá para baixar por aqui. Peça o arquivo na-gaveta.html a quem te mandou o jogo.'); } b.disabled = false; };
async function entraWifi(r) { code = 'WIFI'; $('rmLink').hidden = true; seen = ''; show('room'); $('rmCode').textContent = 'no Wi-Fi'; $('rmList').innerHTML = ''; $('rmHost').hidden = $('rmWifi').hidden = true; $('rmMsg').textContent = 'Entrando…'; await Net.join('', team, sync, r); }
$('wfNew').onclick = async () => { try { elo = Wifi.criar(); await entraWifi(elo); } catch (e) { quit(); abreWifi(WF.rede); } };
async function aceita(txt) {
  largaVez(); telaWifi('wfApp', 'Lendo o convite…'); let v; try { v = await Wifi.entrar(txt); } catch (e) { telaWifi('wfApp', e.message === 'trocado' ? 'Essa é uma resposta. Quem cola a resposta é quem criou a sala.' : WF[e.message] || WF.rede); return; }
  if (view !== 'wifi') return v.cancela(); vez = v; telaWifi('wfAns'); const t = 'Minha resposta para entrar na sala do Na Gaveta. Copie esta mensagem inteira e cole no jogo:\n\n' + v.cod; $('wfAnsZap').href = zap(t); $('wfAnsCopy').onclick = () => copia(t, $('wfAnsCopy'));
  const r = await v.pronta; if (vez !== v) return r.leave(); vez = null; elo = null; $('wfIn').value = ''; entraWifi(r);
}
$('wfIn').oninput = () => { const v = $('wfIn').value; if (v.trim().length > 20) aceita(v); };
async function convida() { // deixa o próximo convite pronto antes do toque
  const n = ++conv, e = elo; $('rmZap').removeAttribute('href'); $('rmInv').disabled = true; $('rmZap').textContent = 'Preparando…'; let c; try { c = await e.convite(); } catch (x) { if (n === conv) $('rmWmsg').textContent = WF[x.message] || 'Este aparelho não está ligado a nenhuma rede. Conecte no Wi-Fi e crie a sala de novo.'; return; } if (n !== conv) return;
  const t = site ? `Bora bater falta no Na Gaveta? No mesmo Wi-Fi que eu, abra: ${site}#${c}` : 'Bora bater falta? Abra o arquivo do Na Gaveta no mesmo Wi-Fi que eu, toque em Mesmo Wi-Fi e cole esta mensagem inteira:\n\n' + c; $('rmZap').href = zap(t); $('rmZap').textContent = 'Convite no WhatsApp'; $('rmInv').disabled = false; $('rmInv').onclick = () => copia(t, $('rmInv')); }
$('rmAns').oninput = async () => { const v = $('rmAns').value, e = elo; if (v.trim().length < 20 || !e) return; const m = t => { $('rmWmsg').textContent = t; }; m('Ligando…');
  try { const p = e.resposta(v); $('rmAns').value = ''; convida(); await p; m('Entrou! Para chamar mais alguém, mande outro convite.'); } catch (x) { m(x.message === 'trocado' ? 'Esse é um convite. Cole a resposta que o amigo mandou de volta.' : WF[x.message] || WF.rede); } };
$('rmLeave').onclick = () => { const w = naWifi(); quit(); elo = null; w ? abreWifi() : openOnline(); };
$('rmCopy').onclick = () => copia(code, $('rmCopy'));
function drawRoom(st) {
  const P = Net.peers(); $('rmList').innerHTML = P.map((p, i) => { const t = limpa(p.presence.t); return `<div class="pl">${crest(t)}<span><b>${esc(t.jog)}${p.sameTab ? ' (você)' : ''}</b><small>${esc(t.nome)}${i ? '' : ', anfitrião'}</small></span></div>`; }).join('');
  const h = Net.isHost(); $('rmHost').hidden = !h || (naWifi() && P.length < 2); $('rmGo').disabled = P.length < 2; const w = naWifi(); $('rmCopy').hidden = w; $('rmLink').hidden = w || !window.NG_SOLTO; if ($('rmWifi').hidden !== !(w && elo)) { $('rmWifi').hidden = !(w && elo); if (w && elo) { $('rmWmsg').textContent = 'Cada convite serve para uma pessoa.'; $('rmAns').value = ''; convida(); } } $('rmMsg').textContent = P.length < 2 ? w ? 'A partida começa com 2 pessoas ou mais (até 10).' : 'Passe o código para os amigos. A partida começa com 2 pessoas ou mais (até 10).' : h ? 'Quando todos entrarem, comece a partida.' : 'Esperando o anfitrião começar.';
  if (h) chips($('rmRounds'), [3, 5, 8].map(n => ({ l: n + ' cobranças', h: n })), () => [3, 5, 8].indexOf(rounds), i => { rounds = [3, 5, 8][i]; drawRoom(st); });
}
const voltaSala = () => { show('room'); drawRoom(Net.state()); }; $('rmTime').onclick = () => escolher({ t: 'Escolha seu time', go: 'Jogar', back: voltaSala, ok: t => { usar(t); Net.put({ t: team }); voltaSala(); } });
$('rmGo').onclick = () => { audio(); Net.start(rounds); };
const scRows = st => Object.entries(st.sc).map(([id, x]) => ({ id, n: String(x.n).slice(0, 12), p: Net.num(x.p, 0, 1e6), g: Net.num(x.g, 0, 99), s: Net.num(x.s, 0, 99) })).sort((a, b) => b.p - a.p);
function sync(err) {
  if (!code) return; if (err === 'caiu' && naWifi()) { code = ''; elo = null; semAviso(); $('end').hidden = true; return abreWifi('A ligação caiu. Peça um convite novo para voltar.'); } if (err === 'caiu' && window.NG_SOLTO) { code = ''; semAviso(); $('end').hidden = true; return openOnline('A ligação com a sala caiu. Se ela ainda estiver aberta, entre de novo com o código.'); } if (err === 'caiu') { code = ''; show('online'); $('onMsg').hidden = false; $('onBody').hidden = false; $('onMsg').textContent = 'A conexão com a sala caiu.'; return; }
  const st = Net.state(); if (!st || st.ph === 'wait' || st.ph === 'x') { if (view !== 'room' && view !== 'pick') show('room'); if (view === 'room') drawRoom(st); seen = ''; return; }
  if (st.ph === 'end') { if (seen !== 'end' + st.k) { seen = 'end' + st.k; if (view === 'pick') return; if (view !== 'game') { show('room'); drawRoom(st); return; } const r = scRows(st), h = Net.isHost(); semAviso(); SFX.apito();
    endBox(r[0] ? `${r[0].n} venceu!` : 'Fim', null, r.map((x, i) => row(`${i + 1}. ${x.n}`, `${x.p} pts, ${x.g} gols, ${x.s} defesas`)).join(''), [...(h ? [['Jogar de novo', () => { $('end').hidden = true; Net.start(rounds); }]] : []), ['Voltar à sala', () => { show('room'); drawRoom(st); }], ['Sair', () => { quit(); show('menu'); }]]); } else if (view === 'room') drawRoom(st); return; }
  const me = Net.myId(), A = Net.peer(st.sh), B = Net.peer(st.df), k = Net.num(st.k, 0, 1e6); if (view !== 'game') { M = { mode: 'online' }; show('game'); U = null; seen = ''; } $('end').hidden = true;
  if (!U || U.key !== k) { if (!A || !B) return; const a = limpa(A.presence.t);
    beginTurn({ mode: 'online', key: k, a, b: contraste(a, limpa(B.presence.t)), stad: k % 5, spot: C.spot(Net.num(st.D, 16, 35, 20), Net.num(st.deg, -40, 40)), wind: Net.num(st.w, -2, 2), shoot: st.sh === me, defend: st.df === me, ph: 'setup' });
    if (st.sh === me) SFX.apito(); U.dl = st.df === me ? performance.now() + 18000 : 0; seen = ''; hud(); }
  const d = B && B.presence.d; if (!U.defend && d && d.k === k && !U.sim) { U.wall = { off: Net.num(d.o, -3, 3), men: Math.round(Net.num(d.m, 2, 5, 4)), jac: !!d.l }; U.k.x = Net.num(d.x, -3, 3); }
  if (st.ph === 'aim' && U.ph === 'setup') { U.ph = 'aim'; if (U.shoot) U.dl = performance.now() + 22000; else U.dl = 0; hud(); }
  if (!U.shoot && !U.sim && A) { const t = limpa(A.presence.t); if (t.jog !== U.a.jog || t.num !== U.a.num) { U.a = { ...U.a, jog: t.jog, num: t.num, pe: t.pe, tp: t.tp }; Scene.newKicker(U.a); } }
  const po = A && A.presence.q; if (!U.shoot && po && po.k === k && !U.sim) { U.st = { lat: Net.num(po.l, -C.LAT, C.LAT, -.9), back: Net.num(po.b, C.NEAR, C.FAR, 2.6) }; U.run = Net.num(po.r, 0, 1); }
  const s = A && A.presence.s, h = B && B.presence.h;
  if (s && s.k === k && !U.sim) { const sh = { x: Net.num(s.x, -9, 9), y: Net.num(s.y, .1, 9, 1), c: Net.num(s.c, -1, 1), dip: Net.num(s.dip, -1, 1), p: Net.num(s.p, 0, 1.4, .7), w: U.wind, q: Net.num(s.q, 0, 3, 1), r: Net.num(s.r, 0, 1), T: Net.num(s.T, .3, 2, 1), rn: Math.round(Net.num(s.rn, 16, 130, 36)), l: Net.num(s.l, -C.LAT, C.LAT, -.9), b: Net.num(s.b, C.NEAR, C.FAR, 2.6), tc: Net.num(s.tc, 0, 2), wk: s.wk ? 1 : 0 }; U.st = { lat: Net.num(s.l, -C.LAT, C.LAT, -.9), back: Net.num(s.b, C.NEAR, C.FAR, 2.6) };
    if (U.defend) { U.dl = 0; launchSim(sh); } else if (h && h.k === k) { launchSim(sh); U.clock = U.sim.n; } }
  if (!U.defend && U.sim && h && h.k === k) { const v3 = a => [0, 1, 2].map(i => Net.num((a || [])[i], -200, 200)); U.watch = { n: Net.num(h.n, -200, 5000), x: Net.num(h.x, -3, 3), f: h.f, jt: h.jt == null ? null : Net.num(h.jt, 0, 5000), dv: h.dv ? { n: Net.num(h.dv.n, 0, 5000), x: Net.num(h.dv.x, -7, 7), y: Net.num(h.dv.y, .2, 2.5) } : null, ev: (Array.isArray(h.ev) ? h.ev.slice(0, 6) : []).map(e => ({ n: Net.num(e.n, 0, 5000), t: String(e.t), p: v3(e.p), v: v3(e.v), i: e.i, h: e.h, r: NOMES[e.r] && e.r !== 'tempo' ? e.r : null })) }; }
  const r = scRows(st); $('hCrest').innerHTML = crest(U.a); $('hA').textContent = `${U.a.jog} × ${U.b.jog}`; $('hB').textContent = `Sala ${code}`; const mine = r.find(x => x.id === me); $('hScore').textContent = mine ? mine.p : '–'; board(r.slice(0, 8).map(x => [x.n, x.p]));
  if (st.ph === 'res' && st.last && seen !== 'r' + k) { seen = 'r' + k; const l = st.last, g = l.res === 'goal', pa = Net.num(l.a, 0, 9999), pb = Net.num(l.b, 0, 9999); if (g && U.sim) mostra(1500, () => {}); toast(NOMES[l.res] || '', pa ? [...(U.defend && U.sim && g ? [[porque(U.sim)]] : []), [`${U.a.jog} +${pa}`, 1]] : pb ? [[`${U.b.jog} +${pb}`, 1]] : [], g ? 'goal' : ''); }
}
let dT = 0; function pubDef(r) { if (U && U.mode === 'online' && U.defend) { if (r) U.ready = 1; Net.put({ d: { k: U.key, o: U.wall.off, m: U.wall.men, l: U.wall.jac, x: U.k.x, r: U.ready ? 1 : 0 } }); } }
function ready() { if (!U || U.ph !== 'setup' || !U.defend) return; if (/copa|treino/.test(U.mode)) { U.ph = 'aim'; U.bot = { s: C.botShot(U.spot, U.wall, U.a, M.L.f, U.wind), t: 0, espera: .5 + Math.random() * .7 }; } else if (U.mode === 'local') U.ph = 'aim'; else { pubDef(1); U.ph = 'aim'; U.dl = 0; } hud(); }
function keeperSp() { U.k.sp = 7.3 - U.wall.men * .3 - (U.wall.jac ? .3 : 0); }

// ---------- Controles ----------
const cv = $('cv'); let drags = {}; const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const aimTo = (x, y) => { U.aim.x = C.clamp(x, -4.6, 4.6); U.aim.y = C.clamp(y, .13, 3.2); };
cv.addEventListener('pointerdown', e => {
  audio(); let d = null; if (view === 'menu' || view === 'team' || view === 'pick') d = { m: 1, x: e.clientX, a: menuA }; else if (!U) return; else {
    const [x, y] = xy(e), p = Scene.pick(x, y); if (U.rep) return U.rep.then(); if (U.ph === 'fly') { if (U.defend && Math.abs(p.x) < 4.4 && p.y > -.35 && p.y < 3.2) doDive(p.x, p.y); else if (U.defend) { drags[e.pointerId] = { s: 1, x, y }; cv.setPointerCapture(e.pointerId); } return; }
    if (U.defend && (U.ph === 'setup' || (U.ph === 'aim' && U.mode !== 'local'))) { const f = C.wallFrame(U.spot, U.wall.off), a = Scene.onScreen(f.x, 1, f.z), b = Scene.onScreen(U.k.x, 1, .3), w = U.ph === 'setup' && Math.abs(a.x - x) + Math.abs(a.y - y) * .6 < Math.abs(b.x - x) + Math.abs(b.y - y) * .6; d = w ? { w: 1, x: Scene.pick(x, y, f.z).x, o: U.wall.off, z: f.z } : { k: 1, x: p.x, o: U.k.x }; }
    else if (U.shoot && U.ph === 'aim') { const g = Scene.ground(x, y, U.spot) , top = Scene.onScreen(U.spot.x, 2.6, U.spot.z).y; // metade de baixo mexe o cobrador, de cima mira
      if (y > top) { d = { b: 1 }; if (!holding) U.go = onde(g); } else if (e.pointerType === 'mouse') { aimTo(p.x, p.y); d = { a: 1 }; } else d = { r: 1, p, x: U.aim.x, y: U.aim.y }; } }
  if (d) { drags[e.pointerId] = d; cv.setPointerCapture(e.pointerId); }
});
cv.addEventListener('pointermove', e => { const d = drags[e.pointerId]; if (!d) return; if (d.m) { menuA = d.a - (e.clientX - d.x) * .01; return; } if (!U) return; const [x, y] = xy(e); if (d.s) { const dx = x - d.x, dy = y - d.y, l = Math.hypot(dx, dy); if (l > 46) { delete drags[e.pointerId]; if (U.sim) doDive(U.sim.k.x + dx / l * 2.8, C.clamp(1.2 - dy / l * 1.25, .25, 2.4)); } return; } if (U.ph === 'fly') return;
  if (d.b) { if (!holding) U.go = onde(Scene.ground(x, y, U.spot)); }
  else if (d.w) U.wall.off = C.clamp(d.o + Scene.pick(x, y, d.z).x - d.x, -3, 3); else if (d.k) U.k.x = C.clamp(d.o + Scene.pick(x, y).x - d.x, -2.8, 2.8);
  else { const p = Scene.pick(x, y); d.a ? aimTo(p.x, p.y) : aimTo(d.x + p.x - d.p.x, d.y + p.y - d.p.y); learn('aim'); } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { delete drags[e.pointerId]; });
const learn = k => { if (!visto[k]) { visto[k] = 1; hint(); } };

// Onde o cobrador está e como vai bater -> pé, curva e altura. Ele nunca para bem atrás da bola: escolhe um lado.
const MEIO = .5, lado = x => Math.abs(x) < MEIO ? (x < 0 ? -MEIO : MEIO) : x;
const onde = g => ({ lat: lado(C.clamp(g.lat, -C.LAT, C.LAT)), back: C.clamp(g.back, C.NEAR, C.FAR) });
function pose(lat, back) { if (!U) return; U.st = { lat: C.clamp(lat, -C.LAT, C.LAT), back: C.clamp(back, C.NEAR, C.FAR) }; const f = U.fx = C.effect(U.st.lat, U.st.back, U.tec, U.a.pe, U.a.tp), a = Math.abs(f.c);
  U.z = { ...U.z, w: U.zw * f.zm, p: U.zp * f.zm }; const F = `Pé ${f.foot === 'D' ? 'direito' : 'esquerdo'}${f.weak ? ' (ruim)' : ' (bom)'}`, D = (a < .06 ? 'Reta' : (a < .35 ? 'Pouca curva' : a < .72 ? 'Boa curva' : 'Muita curva') + (f.c < 0 ? ' à esquerda' : ' à direita')) + (f.dip > .5 ? ', alta' : f.dip < .02 ? ', rasante' : '');
  if ($('poF').textContent !== F) { $('poF').textContent = F; $('pose').className = f.weak ? 'weak' : ''; } if ($('poT').textContent !== D) $('poT').textContent = D;
  $('poCurve').setAttribute('d', `M0 28Q${(-f.c * 46).toFixed(1)} ${(2 - f.dip * 8).toFixed(1)} 0 -20`); $('poEnd').setAttribute('cy', -23); }
function tecs() { $('tec').innerHTML = C.TEC.map((t, i) => `<button data-t="${i}" aria-pressed="${!!U && U.tec === i}">${t}</button>`).join(''); }
// Troca de batedor no meio da partida, até a hora de correr para a bola
const podeTrocar = () => U && U.shoot && U.ph === 'aim' && !holding;
function batedores(on) { on = on && podeTrocar(); $('batP').hidden = !on; $('bat').setAttribute('aria-expanded', !!on); if (!on) return; joy(0, 0); U.go = null; $('batL').innerHTML = elenco(U.a).map((j, k) => `<button class="chip jg" data-k="${k}" aria-pressed="${k === qual(U.a)}">${rotulo(j)}</button>`).join(''); $('batL').firstChild.focus({ preventScroll: true }); }
function trocar(k) {
  if (!podeTrocar()) return batedores(false); const j = bate(elenco(U.a)[k]), n = { ...U.a, ...j }, lado0 = Math.sign(U.st.lat) || -1; if (n.pe !== U.a.pe) U.st.lat = -lado0 * Math.abs(U.st.lat); U.a = n;
  if (U.mode === 'local') M.T[M.k % 2] = n; if (U.mode !== 'local' || M.k % 2 === 0) { team = limpa({ ...team, ...j }); if (U.mode === 'copa') copa.time = team; store(); } if (U.mode === 'online') Net.put({ t: team });
  Scene.newKicker(n); pose(U.st.lat, U.st.back); batedores(false); mostraBat(); hint(); if (U.mode === 'local') localBug(); tone(520, .08, 'triangle', .15); tone(780, .1, 'triangle', .15, 780, .08);
}
const mostraBat = () => { $('batN').textContent = `${U.a.num} ${U.a.jog}`; $('batT').textContent = C.TIPOS[U.a.tp]; };
$('bat').onclick = () => { audio(); batedores($('batP').hidden); }; $('batX').onclick = () => batedores(false); $('batL').onclick = e => { const b = e.target.closest('[data-k]'); if (b) trocar(+b.dataset.k); };
const setTec = i => { if (U && U.shoot && U.ph === 'aim' && !holding) { U.tec = i; tecs(); pose(U.st.lat, U.st.back); } };
$('tec').onclick = e => { const b = e.target.closest('button'); if (b) { audio(); setTec(+b.dataset.t); } };
// Direcional
const J = { x: 0, y: 0 }; function joy(x, y) { const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } J.x = x; J.y = y; for (const id of ['joy', 'dJoy']) $(id).firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; }
for (const id of ['joy', 'dJoy']) { const j = $(id), mv = e => { const r = j.getBoundingClientRect(); joy((e.clientX - r.left - r.width / 2) / 42, (e.clientY - r.top - r.height / 2) / 42); }; j.onpointerdown = e => { audio(); j.setPointerCapture(e.pointerId); mv(e); }; j.onpointermove = e => { if (j.hasPointerCapture(e.pointerId)) mv(e); }; j.onpointerup = j.onpointercancel = () => joy(0, 0); }
let passo = 0;
function walk(dt, kx, ky) { if (!$('batP').hidden || !$('treP').hidden) return; // anda até 2,9 m/s; perto do eixo da bola ele cruza direto para o outro lado
  if (holding || U.ph !== 'aim' || !U.shoot) return; let x = J.x + kx, y = J.y + ky; const s = U.st; if (Math.hypot(x, y) > .12) U.go = null; else if (U.go) { const dx = U.go.lat - s.lat, dy = U.go.back - s.back, d = Math.hypot(dx, dy); if (d < .05) { U.go = null; return; } const k = Math.min(1, d / (2.9 * dt)); x = dx / d * k; y = dy / d * k; } else return;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } let lat = s.lat + x * 2.9 * dt; if (Math.abs(lat) < MEIO - .001) { if (Math.abs(x) < .3) lat = lado(s.lat); else lat = Math.sign(x) * MEIO; }
  const f0 = s.lat < 0; pose(lat, s.back + y * 2.9 * dt); if (f0 !== (U.st.lat < 0)) tone(U.fx.weak ? 260 : 620, .09, 'triangle', .14); if ((passo += dt * Math.min(1, l)) > .33) { passo = 0; tone(70, .05, 'triangle', .12, 40); } if (Math.abs(U.st.lat - (U.a.pe === 'E' ? 1.3 : -1.3)) > .4) learn('pose');
}

// Medidor de força: a seta acelera até o topo e volta; a faixa boa muda com a distância e se move
const A0 = -135, A1 = 270, pol = (r, d) => { d = (d - 90) * Math.PI / 180; return `${(r * Math.cos(d)).toFixed(2)} ${(r * Math.sin(d)).toFixed(2)}`; };
const arc = (r, a, b) => { a = A0 + A1 * C.clamp(a, 0, 1); b = A0 + A1 * C.clamp(b, 0, 1); return `M${pol(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pol(r, b)}`; };
$('gBase').setAttribute('d', arc(76, 0, 1));
const zoneAt = () => { const t = performance.now() / 1000; return { ...U.z, c: C.clamp(U.z.c + Math.sin(t * 2.7 + U.ph0) * U.drift, .5, .9) }; };
// Uma corrida só: a seta sobe junto com os passos e, se ninguém soltar, ele chega na bola e bate forte demais
const corrida = () => Math.min(1, (performance.now() - holding) / 1000 / (U.sweep * U.fx.sweep)), power = () => Math.pow(corrida(), 1.35);
function gauge(p) { const z = zoneAt(); $('gGood').setAttribute('d', arc(76, z.c - z.w / 2, z.c + z.w / 2)); $('gPerf').setAttribute('d', arc(76, z.c - z.p / 2, z.c + z.p / 2)); $('gNeedle').setAttribute('transform', `rotate(${A0 + A1 * p})`); }
const charge = () => { if (U && U.shoot && U.ph === 'aim' && !holding) { holding = performance.now(); U.go = null; joy(0, 0); $('kick').classList.add('on'); } };
const letGo = () => { holding = 0; $('kick').classList.remove('on'); };
const release = () => { if (!holding) return letGo(); const p = power(), u = corrida(), held = performance.now() - holding, z = zoneAt(); letGo(); if (held < 120) { U.run = 0; return; } U.run = u; gauge(p); fire(p, z); };
$('kick').onpointerdown = e => { e.preventDefault(); audio(); $('kick').setPointerCapture(e.pointerId); charge(); }; $('kick').onpointerup = release; $('kick').onpointercancel = () => { letGo(); if (U) U.run = 0; }; $('kick').oncontextmenu = e => e.preventDefault();
const men = d => { if (U && U.ph === 'setup') { U.wall.men = C.clamp(U.wall.men + d, 2, 5); keeperSp(); hud(); } };
$('dMinus').onclick = () => men(-1); $('dPlus').onclick = () => men(1); $('dJac').onclick = () => { if (U) { U.wall.jac = !U.wall.jac; keeperSp(); hud(); } }; $('dOk').onclick = ready; $('dJump').onpointerdown = e => { e.preventDefault(); doJump(); }; $('dDive').onpointerdown = e => { e.preventDefault(); audio(); dirDive(); };
const keys = {}, MOV = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'];
addEventListener('keydown', e => { if (view !== 'game' || !U || !$('end').hidden || /INPUT/.test(e.target.tagName)) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (MOV.includes(k)) { keys[k] = 1; e.preventDefault(); }
  if ('123'.includes(k)) setTec(+k - 1); if (k === 'b') batedores($('batP').hidden); if (k === 'Escape') batedores(false); if (!$('treP').hidden) { if (k === 'Escape') $('treP').hidden = true; return; } if (!$('batP').hidden) { if (k === ' ' && e.target.tagName !== 'BUTTON') e.preventDefault(); if (k === ' ') return; } if (k === ' ') { e.preventDefault(); audio(); if (e.repeat) return; if (U.rep) U.rep.then(); else if (U.ph === 'fly') dirDive(); else charge(); } if (k === 'Enter' && U.ph === 'setup' && e.target.tagName !== 'BUTTON') ready(); else if (k === 'Enter' && U.ph === 'fly' && U.defend) { e.preventDefault(); doJump(); } });
addEventListener('keyup', e => { delete keys[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (e.key === ' ' && view === 'game') { e.preventDefault(); release(); } }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
function keyMove(dt) { const x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), a = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), b = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
  if (U.shoot && U.ph === 'aim') { if (x || y) { aimTo(U.aim.x + x * dt * 2.6, U.aim.y + y * dt * 1.8); learn('aim'); } walk(dt, a, b); }
  else if (U.defend) { andaGol(dt, x + (U.ph === 'setup' ? 0 : J.x + a)); if (a && U.ph === 'setup') U.wall.off = C.clamp(U.wall.off + a * dt * 2, -3, 3); } }

$('bCpu').onclick = () => { audio(); escolher({ t: 'Escolha seu time', ok: t => { usar(t); temp = atual(); show('levels'); } }); }; $('bOn').onclick = () => { audio(); escolher({ t: 'Escolha seu time', ok: t => { usar(t); openOnline(); } }); }; $('bLocal').onclick = () => { audio(); duelo(); };
$('bCopa').onclick = () => { audio(); copa ? show('copa') : novaCopa(); }; $('bTre').onclick = () => { audio(); escolher({ t: 'Escolha seu time', go: 'Treinar', ok: t => { usar(t); startTreino(); } }); }; $('bConq').onclick = () => show('conq'); $('bTeam').onclick = () => { show('team'); drawTeam(); };
const snd = () => $('bSnd').textContent = mute ? 'Som desligado' : 'Som ligado'; $('bSnd').onclick = () => { mute = !mute; store(); snd(); if (ac) mute ? ac.suspend() : ac.resume(); else audio(); };
$('hQuit').onclick = () => { if (M && M.mode === 'online') { quit(); show('menu'); } else show(M && M.mode === 'cpu' ? 'levels' : M && M.mode === 'copa' ? 'copa' : 'menu'); };

// ---------- Laço ----------
let last = 0; const MENU = { spot: C.spot(21, 16), stance: { lat: -.5, back: 2.4 }, wall: { off: 0, men: 4, jac: false }, k: { x: -.7, sp: 5 }, menu: { a: 0 } };
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000 || .016); last = t;
  if (view === 'game' && U) {
    keyMove(dt); if (U.bot) bot(dt); if (U.shoot && U.ph === 'aim') { const p = holding ? power() : 0; U.run = holding ? corrida() : 0; gauge(p); if (p >= 1) release(); } if (U.shuf && U.ph === 'aim') { const x = U.kx + Math.sin(t / 620 + U.ph0) * U.shuf; U.k.x = x; } advance(dt); if (!U) return;
    if (U.mode === 'online') { if (!U.sim && t - dT > 90) { dT = t; if (U.defend) pubDef(); else if (U.shoot && (U.ph === 'aim' || U.ph === 'wait')) Net.put({ q: { k: U.key, l: +U.st.lat.toFixed(2), b: +U.st.back.toFixed(2), r: +U.run.toFixed(2) } }); } if (U.dl) { hint(); if (performance.now() > U.dl) { U.dl = 0; if (U.defend && U.ph === 'setup') ready(); else if (U.shoot && U.ph === 'aim') { letGo(); U.run = 0; fire(Math.random()); } } } }
    const a = U.shoot && U.ph === 'aim', u = U, rs = U.rep ? repSim(dt) : null; if (U !== u || !U) return; const m = rs || U.sim, ok = m && m.res && m.n >= m.resN;
    Scene.draw({ spot: U.spot, wall: U.wall, k: U.k, sim: m, stance: U.st, run: U.run, go: a ? U.go : null, weak: U.fx && U.fx.weak, aim: a ? U.aim : null, path: a ? path() : null, joy: ok && m.res === 'goal', res: ok ? m.res : null, replay: !!rs, def: U.defend && (U.ph !== 'aim' || U.mode !== 'local'), read: U.defend && U.sim && !U.sim.k.dive && !rs ? C.reading(U.sim, U.er) : null }, dt);
  } else if (!CHEIAS.includes(view)) { MENU.menu.a = menuA + (view === 'team' || view === 'pick' ? Math.PI - .35 + Math.sin(t / 2600) * .5 : Math.PI - .42); Scene.draw(MENU, dt); }
}
new ResizeObserver(() => Scene.resize()).observe(cv); addEventListener('resize', () => Scene.resize());
function boot(d) {
  try { Scene.init(cv); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<div class="scr mid"><div class="panel"><h2>Sem 3D</h2><p>Este navegador não conseguiu abrir o campo em 3D. Tente em outro navegador ou ative a aceleração gráfica.</p></div></div>'); return; }
  snd(); show('menu'); requestAnimationFrame(frame); Promise.race([Promise.all([document.fonts.load('800 20px "Barlow Condensed"'), document.fonts.load('italic 800 20px "Barlow Condensed"')]), new Promise(r => setTimeout(r, 2500))]).then(() => { if (view !== 'game') { stadKey = ''; menuScene(); } }).catch(() => {});
  const c = d && d.cpu; if (c && c.i >= 0 && Number.isInteger(c.i) && aberta(c.i / 20 | 0) && c.i % 20 !== team.clube && c.k < C.level(c.i / 20 | 0, c.i % 20).chances) startLevel(c.i, c);
}
const hot = window.claude && claude.hot; if (hot && hot.snapshot) hot.snapshot(() => M && M.mode === 'cpu' && view === 'game' && $('end').hidden ? { cpu: { i: M.i, k: M.k, goals: M.goals, pts: M.pts, streak: M.streak, log: M.log, side: M.side } } : {});
if (hot && hot.ready) hot.ready(boot); else boot({});
if (window.NG_SOLTO) { $('onConta').hidden = $('onAb').hidden = true; $('onLivre').hidden = false; $('bWifi').textContent = 'Mesmo Wi-Fi';
  const s = location.hash.match(/^#sala-([A-Za-z]{4})$/); if (s) { history.replaceState(null, '', location.href.split('#')[0]); escolher({ t: 'Escolha seu time', ok: t => { usar(t); enter(s[1].toUpperCase()); } }); } else if (/ngc[a-z2-7]{90}/.test(location.hash)) $('bWifi').click(); }
window.__g = { get U() { return U; }, get M() { return M; }, get view() { return view; }, fire, pose, replay, ready, doDive, dirDive, Net, get copa() { return copa; }, get est() { return est; } };
}
