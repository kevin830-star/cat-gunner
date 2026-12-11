// DOODLE BRAWL! — screens, build phase, battle playback, saving
'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const pickR = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('show'), 1700); }
let SPEED_TEST = 1;   // tests can speed things up

// ---------- sound ----------
SFX.setMuted(() => false);
const sfx = n => SFX.play(n);
SFX.add('pop', 40, ({ tone }) => { tone(500, 0.08, { type: 'sine', to: 900, vol: 0.12 }); });
SFX.add('pencil', 0, ({ noise }) => noise(0.18, { freq: 3000, to: 6000, type: 'highpass', vol: 0.12 }));
SFX.add('up', 0, ({ arp }) => arp([660, 880, 1100, 1320], 0.06, { type: 'triangle', vol: 0.12, dur: 0.15 }));
SFX.add('thud', 40, ({ tone, noise }) => { tone(160, 0.12, { type: 'sine', to: 60, vol: 0.3 }); noise(0.08, { freq: 900, vol: 0.2 }); });
SFX.add('pew', 50, ({ tone }) => tone(1200, 0.1, { type: 'square', to: 500, vol: 0.05 }));
SFX.add('zap', 60, ({ noise, tone }) => { noise(0.15, { freq: 5000, type: 'highpass', vol: 0.18 }); tone(90, 0.15, { type: 'sawtooth', vol: 0.1 }); });
SFX.add('splat', 60, ({ noise, tone }) => { noise(0.2, { freq: 600, to: 200, vol: 0.25 }); tone(300, 0.15, { type: 'sine', to: 120, vol: 0.1 }); });
SFX.add('laser', 0, ({ tone }) => tone(1800, 0.4, { type: 'sawtooth', to: 300, vol: 0.08 }));
SFX.add('boom', 0, ({ noise, tone }) => { noise(0.5, { freq: 800, to: 80, vol: 0.4 }); tone(90, 0.4, { type: 'sine', to: 35, vol: 0.4 }); });
SFX.add('heal', 80, ({ tone }) => { tone(880, 0.1, { type: 'sine', vol: 0.06 }); tone(1320, 0.14, { type: 'sine', vol: 0.06, delay: 0.08 }); });
SFX.add('ko', 0, ({ tone }) => tone(600, 0.35, { type: 'triangle', to: 120, vol: 0.12 }));
SFX.add('boing', 0, ({ tone }) => tone(200, 0.4, { type: 'sine', to: 800, vol: 0.15 }));
SFX.add('heart', 0, ({ tone }) => { tone(440, 0.2, { type: 'triangle', to: 220, vol: 0.15 }); tone(330, 0.4, { type: 'triangle', to: 110, vol: 0.15, delay: 0.2 }); });
SFX.add('fanfare', 0, ({ arp }) => arp([523, 659, 784, 1047, 784, 1047, 1319], 0.1, { type: 'square', vol: 0.07, dur: 0.18 }));
SFX.add('flip', 0, ({ noise }) => noise(0.12, { freq: 2000, to: 800, type: 'bandpass', vol: 0.2 }));
document.addEventListener('pointerdown', () => SFX.init(), { capture: true });

// ---------- state ----------
const SAVE_KEY = 'doodleBrawl';
let G = null;          // the whole game
let screen = null;
let builder = 0;       // index of the player building right now
let sel = null;        // selected army unit uid
const COLORS = ['#ff4a4a', '#3fa0ff'];
const save = () => { try { if (G && !G.over) localStorage.setItem(SAVE_KEY, JSON.stringify(G)); else localStorage.removeItem(SAVE_KEY); } catch (e) { /* private mode */ } };
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } };
const cmdOf = p => COMMANDERS.find(c => c.id === p.cmd);
const isBot = i => G.mode === 'bot' && i === 1;

function go(name) {
  screen = name;
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
  (RENDER[name] || (() => {}))();
  window.scrollTo(0, 0);
}
function modal(html) { $('#mbox').innerHTML = html; $('#modal').classList.add('show'); }
function closeModal() { $('#modal').classList.remove('show'); }
const RENDER = {};

// ---------- little canvases with critters ----------
function paintCanvases(root, t) {
  for (const c of root.querySelectorAll('canvas[data-unit]')) {
    const w = c.clientWidth, h = c.clientHeight; if (!w) continue;
    const d = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const ctx = c.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    const tier = (ALL_UNITS[c.dataset.unit] || {}).tier || 1, crowd = c.dataset.crowd === '1';
    if (crowd) {   // a squad: three overlapping critters
      const sz = Math.min(w * 0.48, h * 0.62);
      [[-0.24, 0.0], [0.24, 0.0], [0, 0.12]].forEach(([dx, dy], k) => Doodle.draw(ctx, c.dataset.unit, w / 2 + dx * w, h - 4 - (0.12 - dy) * h, sz, t, { seed: +(c.dataset.seed || 1) + k, flip: c.dataset.flip === '1' }));
    } else Doodle.draw(ctx, c.dataset.unit, w / 2, h - 4, Math.min(w * 0.7, h * (0.62 + tier * 0.06)), t, { seed: +(c.dataset.seed || 1), flip: c.dataset.flip === '1' });
  }
}

// ---------- title ----------
RENDER.title = () => { $('#btnContinue').style.display = loadSave() ? '' : 'none'; };
function drawTitle(t) {
  const c = $('#titleCv'); const w = c.clientWidth, h = c.clientHeight; if (!w) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const ctx = c.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
  const ids = ['tinyrex', 'beepbot', 'blobby', 'flappy'];
  ids.forEach((id, i) => Doodle.draw(ctx, id, w * (0.14 + i * 0.24), h - 8 - Math.abs(Math.sin(t * 3 + i)) * 10, h * 0.62, t, { seed: i + 1, flip: i >= 2 }));
  Doodle.burst(ctx, w * 0.5, h * 0.32, 34, 'VS', t);
}

// ---------- setup ----------
function setupModal(mode) {
  const lvls = [['easy', 'Easy 😊'], ['normal', 'Normal 😎'], ['hard', 'Hard 😈']];
  modal(`<h2>${mode === 'bot' ? '🤖 vs Bot' : '🧑‍🤝‍🧑 vs Friend'}</h2>
    <input id="n1" maxlength="10" placeholder="Player 1 name" value="${esc(localStorage.getItem('brawlName1') || '')}">
    ${mode === 'friend' ? `<input id="n2" maxlength="10" placeholder="Player 2 name" value="${esc(localStorage.getItem('brawlName2') || '')}">` : `
      <p>How tough is the bot?</p><div class="lvls">${lvls.map(([k, n], i) => `<button class="btn ${i === 1 ? 'on' : ''}" data-act="lvl" data-v="${k}">${n}</button>`).join('')}</div>`}
    <p class="hint">Each of you gets a random commander with a special power!</p>
    <div class="row"><button class="btn ghost" data-act="close">Back</button><button class="btn red" data-act="newGame" data-mode="${mode}">Deal commanders! 🃏</button></div>`);
}
let botLevel = 'normal';
function newGame(mode) {
  const n1 = ($('#n1') && $('#n1').value.trim()) || 'Player 1';
  const n2 = mode === 'bot' ? `Bot (${botLevel})` : ($('#n2') && $('#n2').value.trim()) || 'Player 2';
  try { localStorage.setItem('brawlName1', n1 === 'Player 1' ? '' : n1); if (mode === 'friend') localStorage.setItem('brawlName2', n2 === 'Player 2' ? '' : n2); } catch (e) { /* ignore */ }
  const cmds = shuffle(COMMANDERS.map(c => c.id));
  G = { mode, level: botLevel, round: 0, lastLoser: -1, over: false,
    players: [n1, n2].map((name, i) => ({ name, cmd: cmds[i], lives: RULES.lives, army: [], last: null, stats: { dmg: 0, wins: 0, mvp: {} } })) };
  closeModal();
  go('deal');
}
RENDER.deal = () => {
  sfx('flip'); setTimeout(() => sfx('flip'), 350);
  $('#dealCards').innerHTML = G.players.map((p, i) => { const c = cmdOf(p); return `<div class="ccard p${i + 1}" style="animation-delay:${i * 0.35}s"><div class="cf">${c.face}</div>
    <div><small style="color:${COLORS[i]}">${esc(p.name)}'s commander</small><b>${c.name}</b>${c.text}</div></div>`; }).join('')
    + `<p class="hint">Commanders are random every game, so every brawl is different!</p>`;
};

// ---------- rounds ----------
function startRound() {
  G.round++;
  const r = G.round;
  G.players.forEach((p, i) => {
    p.shop = rollShop(r, p.cmd === 'lucky' ? 5 : RULES.shopSize);
    p.rerolls = RULES.freeRerolls + (p.cmd === 'lucky' ? 1 : 0);
    p.actions = RULES.actions + (G.lastLoser === i ? RULES.comebackBonus : 0) + (p.cmd === 'gizmo' && r % 3 === 0 ? 1 : 0);
    p.tactic = null; p.tacticOffer = shuffle(TACTICS.map(t => t.id)).slice(0, 2);
    p.usedFreeUp = false; p.usedFreeRec = false; p.built = false; p.scouted = false; p.spent = 0;
    if (isBot(i) && p.cmd === 'waffles') p.actions++;   // the bot uses Chef Waffles' free recruit as an extra action
  });
  // in friend mode, who builds first swaps every round
  G.order = G.mode === 'bot' ? [0, 1] : r % 2 ? [0, 1] : [1, 0];
  G.phase = 'build';
  if (G.mode === 'bot') { const b = G.players[1]; botBuild(b, r, G.level, G.players[0].last); b.built = true; }
  save();
  nextBuilder();
}
function nextBuilder() {
  const i = G.order.find(k => !G.players[k].built);
  if (i == null) { startBattle(); return; }
  builder = i; sel = null;
  if (G.mode === 'friend') {
    $('#passTitle').innerHTML = `<span style="color:${COLORS[i]}">${esc(G.players[i].name)}</span>, it's your turn!`;
    $('#passText').textContent = `${G.players[1 - i].name}: no peeking! Hand over the device.`;
    go('pass');
  } else go('build');
}

// ---------- build screen ----------
function topline(i, withActs) {
  const chip = k => { const p = G.players[k]; return `<div class="pchip p${k + 1}"><b style="color:${COLORS[k]}">${esc(p.name)}</b> <span>${cmdOf(p).face}</span> <span class="hearts">${'❤️'.repeat(p.lives)}${'🖤'.repeat(RULES.lives - p.lives)}</span></div>`; };
  const p = G.players[i];
  return `${chip(0)}<div class="rnd">ROUND ${G.round}</div>${chip(1)}
    ${withActs ? `<div class="cmdline">${cmdOf(p).face} <b>${cmdOf(p).name}:</b> ${cmdOf(p).text}</div>
      <div style="width:100%;display:flex;align-items:center;gap:8px;margin-top:4px"><b>Actions:</b><span class="acts">${Array.from({ length: Math.max(p.actions, 0) + p.spent }, (_, k) => `<span class="${k < p.spent ? 'used' : ''}">✏️</span>`).join('')}</span>
      ${G.lastLoser === i ? '<small>(+1 comeback!)</small>' : ''}${p.tactic ? `<small>🃏 ${TACTICS.find(t => t.id === p.tactic).name}</small>` : ''}</div>` : ''}`;
}
RENDER.build = () => {
  const p = G.players[builder];
  p.spent = p.spent || 0;
  $('#buildTop').innerHTML = topline(builder, true);
  const cap = armyCap(p, G.round);
  // shop
  $('#shop').className = 'shop' + (p.shop.length === 5 ? ' five' : '');
  $('#shop').innerHTML = p.shop.map((id, k) => id ? `<div class="scard" data-act="shopInfo" data-i="${k}"><span class="tier">${'★'.repeat(UNITS[id].tier)}</span><span class="fi">${FAMILIES[UNITS[id].fam].icon}</span>
      <canvas data-unit="${id}" data-seed="${k + 3}" data-crowd="1"></canvas><span class="sq">×${squadSize(id)}</span><b>${UNITS[id].name}</b>${UNITS[id].role}</div>` : '<div class="scard sold"><canvas></canvas><b>&nbsp;</b>&nbsp;</div>').join('');
  $('#btnReroll').textContent = `🔄 Reroll (${p.rerolls} free)`;
  $('#btnReroll').disabled = p.rerolls <= 0;
  // army
  $('#slotInfo').textContent = `${p.army.length} / ${cap} squads · ${p.army.reduce((a, u) => a + squadSize(u.id), 0)} brawlers`;
  const slotHtml = (row, s) => {
    const u = p.army.find(x => x.row === row && x.slot === s);
    if (u) return `<div class="slot full ${sel === u.uid ? 'sel' : ''}" data-act="slot" data-row="${row}" data-slot="${s}"><canvas data-unit="${u.id}" data-seed="${s + (row === 'front' ? 10 : 20)}" data-crowd="1"></canvas>
      <span class="sq">×${squadSize(u.id)}</span><div class="stars">${'⭐'.repeat(u.lvl)}</div>${UNITS[u.id].name}</div>`;
    return `<div class="slot empty ${sel ? 'target' : ''}" data-act="slot" data-row="${row}" data-slot="${s}"></div>`;
  };
  $('#rowBack').innerHTML = '<div></div>' + [0, 1, 2].map(s => slotHtml('back', s)).join('');
  $('#rowFront').innerHTML = [0, 1, 2, 3].map(s => slotHtml('front', s)).join('');
  // selected unit
  const su = p.army.find(x => x.uid === sel);
  if (su) {
    const d = UNITS[su.id], free = p.cmd === 'noodle' && !p.usedFreeUp;
    const p3 = su.lvl >= 3 || (su.lvl >= 2 && p.cmd === 'sparkle');
    $('#selInfo').innerHTML = `<div class="selbox"><b>${d.name} ×${squadSize(su.id)}</b> ${'⭐'.repeat(su.lvl)} · ${FAMILIES[d.fam].icon} ${d.role}<br>${d.ab} <i style="color:${p3 ? '#1a8a1a' : '#888'}">${d.ab3}${p3 ? ' (ON!)' : ''}</i>
      <div class="row"><button class="btn tiny" data-act="upgrade" ${su.lvl >= 3 || (p.actions <= 0 && !free) ? 'disabled' : ''}>⬆️ Upgrade squad ${su.lvl >= 3 ? '(max)' : free ? '(FREE!)' : '(1 ✏️)'}</button>
      <button class="btn tiny ghost" data-act="dismiss">🗑️ Dismiss</button><button class="btn tiny ghost" data-act="unsel">Done</button></div>
      <small>Tip: tap an empty slot or another critter to move or swap.</small></div>`;
  } else $('#selInfo').innerHTML = '';
  // family bonuses
  const fc = {}; p.army.forEach(u => { fc[UNITS[u.id].fam] = (fc[UNITS[u.id].fam] || 0) + 1; });
  $('#famInfo').innerHTML = Object.entries(FAMILIES).filter(([k]) => fc[k]).map(([k, f]) => `<span class="${fc[k] >= 2 ? 'on' : ''}">${f.icon} ${f.name} ×${fc[k]}${fc[k] >= 2 ? ' ✔ ' : ' · '}<small>${f.text}</small></span>`).join('')
    || '<span>Tip: 2+ critters from the same family give a bonus!</span>';
  $('#btnTactic').textContent = p.tactic ? '🃏 Tactic ✔' : '🃏 Tactic (1 ✏️)';
  $('#btnTactic').disabled = !!p.tactic || p.actions <= 0;
  $('#btnScout').textContent = p.scouted ? '🔍 Scouted ✔' : p.cmd === 'mystery' ? '🔍 Scout (free!)' : '🔍 Scout (1 ✏️)';
  $('#btnScout').disabled = p.actions <= 0 && !p.scouted && p.cmd !== 'mystery';
};
function spend(p, n = 1) { p.actions -= n; p.spent = (p.spent || 0) + n; sfx('pencil'); }
function shopInfo(k) {
  const p = G.players[builder], id = p.shop[k]; if (!id) return;
  const d = UNITS[id], cap = armyCap(p, G.round), full = p.army.length >= cap, freeRec = p.cmd === 'waffles' && !p.usedFreeRec;
  const n = squadSize(id), per = RULES.statScale * (RULES.squadPower[d.tier] || 1) / n;
  modal(`<canvas class="big" data-unit="${id}" data-seed="${k + 3}" data-crowd="1"></canvas><h2>${d.name} ×${n}</h2>
    <p>${FAMILIES[d.fam].icon} ${FAMILIES[d.fam].name} · ${d.role} · Tier ${'★'.repeat(d.tier)}<br><b>Comes as a squad of ${n}</b> ${n === 10 ? '(small & weak, but lots of them!)' : n === 5 ? '(medium-sized squad)' : '(big & strong!)'}</p>
    <div class="stats"><span>Each: ❤️ ${Math.round(d.hp * RULES.hpScale * per)}</span><span>⚔️ ${Math.round(d.atk * per)}</span><span>⚡ ${d.spd}/s</span><span>${{ melee: '🥊 Melee', ranged: '🏹 Ranged', flyer: '🪽 Flyer' }[d.cls]}</span></div>
    <div class="stats"><span>Whole squad: ❤️ ${Math.round(d.hp * RULES.hpScale * per * n)} · ⚔️ ${Math.round(d.atk * per * n)}</span></div>
    <p>${d.ab}<br><i>${d.ab3}</i></p>
    <p class="hint">${{ melee: 'Melee beats Ranged', ranged: 'Ranged beats Flyers', flyer: 'Flyers beat Melee' }[d.cls]} (×1.4 damage)</p>
    <div class="row"><button class="btn ghost" data-act="close">Back</button>
    <button class="btn red" data-act="recruit" data-i="${k}" ${(p.actions <= 0 && !freeRec) || full ? 'disabled' : ''}>${full ? 'Army full!' : freeRec ? `Recruit ${n}! (FREE!)` : p.actions <= 0 ? 'No actions left' : `Recruit ${n}! (1 ✏️)`}</button></div>`);
}
function slotTap(row, slot) {
  const p = G.players[builder];
  const here = p.army.find(x => x.row === row && x.slot === slot);
  const s = p.army.find(x => x.uid === sel);
  if (s && here && here !== s) { [s.row, s.slot, here.row, here.slot] = [here.row, here.slot, s.row, s.slot]; sel = null; sfx('pop'); }
  else if (s && !here) { s.row = row; s.slot = slot; sel = null; sfx('pop'); }
  else if (here) { sel = sel === here.uid ? null : here.uid; sfx('pop'); }
  save(); RENDER.build();
}
function tacticModal() {
  const p = G.players[builder];
  modal(`<h2>🃏 Pick a tactic</h2><p class="hint">It works for the next battle only.</p>
    <div class="tcards">${p.tacticOffer.map(id => { const t = TACTICS.find(x => x.id === id); return `<div class="tcard" data-act="pickTactic" data-id="${id}"><b>${t.icon} ${t.name}</b><br>${t.text}</div>`; }).join('')}</div>
    <div class="row"><button class="btn ghost" data-act="close">Never mind</button></div>`);
}
function miniArmy(army) {
  return `<div class="mini-army">${['front', 'back'].flatMap(row => army.filter(u => u.row === row).map(u => `<div><canvas data-unit="${u.id}" data-seed="${u.slot + 2}" data-flip="1" data-crowd="1"></canvas>${UNITS[u.id].name} ×${squadSize(u.id)} ${'⭐'.repeat(u.lvl)}<br><small>${row}</small></div>`)).join('') || '<p>Nobody yet!</p>'}</div>`;
}
function scoutModal() {
  const p = G.players[builder], o = G.players[1 - builder];
  if (!p.scouted) { if (p.cmd !== 'mystery') spend(p); p.scouted = true; save(); RENDER.build(); }
  const army = o.built ? o.army : (o.last ? o.last.army : []);
  modal(`<h2>🔍 Spy report</h2><p>${esc(o.name)}'s commander: <b>${cmdOf(o).face} ${cmdOf(o).name}</b><br><small>${cmdOf(o).text}</small></p>
    ${o.built ? '<p>Their army for this round:</p>' : `<p>${esc(o.name)} hasn't built yet this round. This is their army from last round:</p>`}
    ${miniArmy(army)}<div class="row"><button class="btn" data-act="close">Got it!</button></div>`);
}
function readyUp() {
  const p = G.players[builder];
  if (!p.army.length) { toast('Recruit at least one critter!'); return; }
  if (p.actions > 0 && !readyUp.confirm) {
    readyUp.confirm = true;
    modal(`<h2>Wait!</h2><p>You still have ${p.actions} action${p.actions > 1 ? 's' : ''} left. Ready anyway?</p>
      <div class="row"><button class="btn ghost" data-act="close">Keep building</button><button class="btn green" data-act="ready">Ready!</button></div>`);
    return;
  }
  readyUp.confirm = false; closeModal();
  p.built = true; p.spent = 0; sel = null;
  save();
  nextBuilder();
}

// ---------- battle ----------
let BT = null;   // battle playback state
function startBattle() {
  const A = G.players[0], Bp = G.players[1];
  const B = makeBattle({ army: A.army, cmd: A.cmd, tactic: A.tactic }, { army: Bp.army, cmd: Bp.cmd, tactic: Bp.tactic }, G.round);
  layoutRows(B);
  BT = { B, ev: 0, fx: [], speed: BT ? BT.speed : 1, intro: 2.2, done: false, anim: {} };
  go('battle');
  $('#battleTop').innerHTML = topline(0, false);
  $('#battleCap').innerHTML = `<div class="caption">${ROUND_CAPTIONS[(G.round - 1) % ROUND_CAPTIONS.length]}</div>`;
  $('#battleLog').textContent = [A, Bp].map((p, i) => p.tactic ? `${p.name} plays ${TACTICS.find(t => t.id === p.tactic).name}!` : '').filter(Boolean).join(' · ')
    || 'Ready… set… BRAWL!';
  $('#btnSpeed').textContent = `⏩ ${BT.speed}×`;
  sfx('boom');
}
// each row is centred vertically, in slot order
// each row's squads are centred vertically (in slot order); squad members stand in a little cluster
const SLOT_GAP = 0.22;
function layoutRows(B) {
  B.slotY = {};
  for (const side of [0, 1]) for (const row of ['front', 'back']) {
    const slots = [...new Set(B.units.filter(u => u.side === side && u.row === row).map(u => u.slot))].sort((a, b) => a - b);
    const gap = slots.length >= 4 ? 0.185 : SLOT_GAP;
    slots.forEach((sl, i) => { B.slotY[`${side}:${row}:${sl}`] = 0.63 + (i - (slots.length - 1) / 2) * gap; });
  }
}
const sizeK = n => (n >= 10 ? 0.42 : n >= 5 ? 0.55 : n >= 3 ? 0.72 : 0.9);
function memberOffset(n, m) {
  const cols = n >= 10 ? 5 : n >= 5 ? 3 : n >= 3 ? 2 : 1, rows = Math.ceil(n / cols);
  const r = Math.floor(m / cols), c = m % cols, inRow = r === rows - 1 ? n - r * cols : cols;
  const cw = n >= 10 ? 0.038 : n >= 5 ? 0.055 : 0.075, ch = n >= 10 ? 0.085 : n >= 5 ? 0.085 : 0.09;
  return { dx: (c - (inRow - 1) / 2) * cw, dy: (r - (rows - 1) / 2) * ch };
}
function slotCenter(u, W, H) {
  const left = u.side === 0;
  const colX = u.row === 'front' ? (left ? 0.36 : 0.64) : (left ? 0.13 : 0.87);
  const y = BT.B.slotY[u.squad] != null ? BT.B.slotY[u.squad] : 0.6;
  return { x: W * colX, y: H * y };
}
function unitPos(u, W, H) {
  const c = slotCenter(u, W, H);
  const o = memberOffset(u.n || 1, u.parentM != null ? u.parentM : u.m || 0);
  const jr = u.jr != null ? { dx: (u.jr - 1) * 0.025, dy: 0.02 } : { dx: 0, dy: 0 };
  return { x: c.x + (o.dx + jr.dx) * W * (u.side === 0 ? 1 : -1), y: c.y + (o.dy + jr.dy) * H };
}
function battleFrame(t, dt) {
  const c = $('#battleCv'); const W = c.clientWidth, H = c.clientHeight; if (!W || !BT) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  const ctx = c.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0);
  const B = BT.B;
  // advance the simulation
  if (BT.intro > 0) BT.intro -= dt * SPEED_TEST;
  else if (!B.over) { let left = dt * BT.speed * SPEED_TEST; while (left > 0 && !B.over) { const s = Math.min(0.05, left); step(B, s); left -= s; } }
  // turn new events into effects
  for (; BT.ev < B.events.length; BT.ev++) onEvent(B.events[BT.ev], W, H);
  // paper background with a middle line
  ctx.fillStyle = '#fffdf5'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#d6e6f7'; ctx.lineWidth = 1; for (let y = 24; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  Doodle.line(ctx, [[W / 2, H * 0.14], [W / 2, H * 0.98]], 7, 2.5);
  ctx.globalAlpha = 0.12; ctx.fillStyle = COLORS[0]; ctx.fillRect(0, 0, W / 2, H); ctx.fillStyle = COLORS[1]; ctx.fillRect(W / 2, 0, W / 2, H); ctx.globalAlpha = 1;
  // units
  const size = Math.min(W * 0.2, H * 0.21);
  const order = B.units.map(u => ({ u, p: unitPos(u, W, H) })).sort((a, b) => a.p.y - b.p.y);
  for (const { u, p } of order) {
    const a = BT.anim[u.uid] || (BT.anim[u.uid] = { lunge: 0, hurt: 0, deadT: 0, spawn: 0 });
    a.lunge = Math.max(0, a.lunge - dt * 4 * BT.speed); a.hurt = Math.max(0, a.hurt - dt * 4);
    if (!u.alive) { a.deadT += dt; if (a.deadT > 1.2) continue; }
    const tierK = sizeK(u.n || 1) * (1 + (u.lvl - 1) * 0.06) * (u.jr != null ? 0.6 : 1);
    Doodle.draw(ctx, u.id, p.x, p.y, size * tierK, t, { seed: +u.uid.slice(1) + 1, flip: u.side === 1, lunge: Math.sin(a.lunge * Math.PI), hurt: a.hurt > 0.5, dead: !u.alive,
      alpha: u.alive ? (u.sleepT > 0 ? 0.6 : 1) : Math.max(0, 1 - a.deadT), attack: a.lunge > 0 });
    if (u.stunT > 0) { ctx.font = '11px sans-serif'; ctx.fillText('💫', p.x - 6, p.y - size * tierK); }
  }
  // one HP bar per squad, with how many brawlers are still standing
  const squads = {};
  for (const u of B.units) { const q = squads[u.squad] || (squads[u.squad] = { hp: 0, max: 0, shield: 0, alive: 0, u, sleep: false }); q.hp += Math.max(0, u.hp); q.max += u.maxHp; q.shield += u.shield; if (u.alive) q.alive++; if (u.alive && u.sleepT > 0) q.sleep = true; }
  for (const key in squads) {
    const q = squads[key]; if (!q.alive) continue;
    const c = slotCenter(q.u, W, H), bw = Math.min(W * 0.17, 80), bx = c.x - bw / 2, by = c.y - H * 0.1 - 4;
    const f = q.hp / q.max;
    ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, bw, 9);
    ctx.fillStyle = f > 0.5 ? '#6fd46a' : f > 0.25 ? '#ffd23a' : '#ff4a4a'; ctx.fillRect(bx, by, bw * f, 9);
    if (q.shield > 0) { ctx.fillStyle = '#8fd0ff'; ctx.fillRect(bx, by - 4, bw * Math.min(1, q.shield / q.max), 3); }
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, 9);
    ctx.font = '12px Bangers, "Comic Sans MS", cursive'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff';
    ctx.strokeText(`×${q.alive}`, c.x, by + 8.5); ctx.fillStyle = '#1a1a1a'; ctx.fillText(`×${q.alive}`, c.x, by + 8.5); ctx.textAlign = 'left';
    if (q.u.lvl > 1 && q.u.def.tier) for (let k = 0; k < q.u.lvl; k++) Doodle.star(ctx, bx + 5 + k * 10, by - 7, 4.5);
    if (q.sleep) { ctx.fillStyle = '#3fa0ff'; ctx.font = '13px Bangers, cursive'; ctx.fillText('Zzz', bx + bw - 22, by - 3); }
  }
  // effects
  for (let i = BT.fx.length - 1; i >= 0; i--) {
    const f = BT.fx[i]; f.life -= dt * (f.real ? 1 : BT.speed);
    if (f.life <= 0) { BT.fx.splice(i, 1); continue; }
    const k = 1 - f.life / f.max;
    if (f.type === 'shot') {
      const x = f.x0 + (f.x1 - f.x0) * k, y = f.y0 + (f.y1 - f.y0) * k - Math.sin(k * Math.PI) * f.arc;
      ctx.font = `${f.size}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.icon, x, y);
    } else if (f.type === 'beam') {
      ctx.globalAlpha = f.life / f.max; ctx.strokeStyle = f.color; ctx.lineWidth = f.w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0); if (f.zig) { for (let s = 1; s <= 5; s++) ctx.lineTo(f.x0 + (f.x1 - f.x0) * s / 5 + rand(-6, 6), f.y0 + (f.y1 - f.y0) * s / 5 + rand(-6, 6)); } else ctx.lineTo(f.x1, f.y1); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.type === 'num') {
      ctx.globalAlpha = Math.min(1, f.life * 2); ctx.font = `${f.size}px Bangers, "Comic Sans MS", cursive`; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = '#1a1a1a'; ctx.strokeText(f.text, f.x, f.y - k * 30); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - k * 30); ctx.globalAlpha = 1;
    } else if (f.type === 'burst') {
      ctx.globalAlpha = Math.min(1, f.life * 3); Doodle.burst(ctx, f.x, f.y, f.r * (0.7 + Math.min(1, k * 4) * 0.3), f.word, t, f.color); ctx.globalAlpha = 1;
    }
  }
  // intro: big VS
  if (BT.intro > 0) {
    const k = BT.intro / 2.2;
    ctx.fillStyle = `rgba(255,253,245,${Math.min(0.85, k)})`; ctx.fillRect(0, 0, W, H);
    Doodle.burst(ctx, W / 2, H / 2, Math.min(W, H) * 0.25 * (1 + (1 - k) * 0.2), 'VS!', t, '#ffe14a');
    ctx.font = `${Math.round(W * 0.06)}px Bangers, cursive`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1a1a1a';
    [0, 1].forEach(i => { const x = i ? W * 0.8 : W * 0.2; ctx.strokeText(G.players[i].name, x, H * 0.18); ctx.fillStyle = COLORS[i]; ctx.fillText(G.players[i].name, x, H * 0.18); });
  }
  if (B.over && !BT.done) { BT.done = true; setTimeout(roundOver, 900); }
}
const SHOT = { beepbot: ['🔸', 14, 6], zaptron: ['⚡', 18, 4], snot: ['🟢', 18, 24], blobby: ['💚', 14, 10], cluck: ['🥚', 16, 30] };
function onEvent(e, W, H) {
  const pos = u => { const p = unitPos(u, W, H); return { x: p.x, y: p.y - Math.min(W * 0.2, H * 0.21) * 0.5 }; };
  const fx = o => BT.fx.push(o);
  if (e.type === 'attack') {
    const a = BT.anim[e.from.uid] || (BT.anim[e.from.uid] = { lunge: 0, hurt: 0, deadT: 0 });
    a.lunge = 1;
    const sh = SHOT[e.from.id];
    if (sh && e.from.cls === 'ranged') { const p0 = pos(e.from), p1 = pos(e.to); fx({ type: 'shot', icon: sh[0], size: sh[1], arc: sh[2], x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, life: 0.25, max: 0.25 }); sfx(e.from.id === 'snot' ? 'splat' : 'pew'); }
  } else if (e.type === 'hit') {
    const p = pos(e.to), a = BT.anim[e.to.uid] || (BT.anim[e.to.uid] = { lunge: 0, hurt: 0, deadT: 0 });
    a.hurt = 1;
    const crowd = BT.B.units.length > 30;
    if (!crowd || Math.random() < 0.3) fx({ type: 'num', text: '-' + e.amt, x: p.x + rand(-10, 10), y: p.y, size: e.crit ? 20 : 15, color: e.crit ? '#ff8a00' : '#ff4a4a', life: 0.7, max: 0.7 });
    if ((e.crit && Math.random() < (crowd ? 0.06 : 0.3)) || Math.random() < (crowd ? 0.025 : 0.1) || ((e.kind === 'charge' || e.kind === 'strike') && Math.random() < 0.3)) {
      fx({ type: 'burst', x: p.x + rand(-14, 14), y: p.y - 20, r: e.kind === 'charge' || e.kind === 'strike' ? 34 : 26, word: e.kind === 'zap' ? 'ZAP!' : e.kind === 'snot' ? 'SPLAT!' : e.kind === 'egg' ? 'CRACK!' : e.kind === 'laser' ? 'BZZT!' : e.kind === 'spikes' ? 'OUCH!' : e.kind === 'strike' ? 'SCRIBBLE!' : pickR(SFX_WORDS), life: 0.55, max: 0.55 });
      sfx('thud');
    }
  } else if (e.type === 'heal') {
    const p = pos(e.to); if (BT.B.units.length <= 30 || Math.random() < 0.3) fx({ type: 'num', text: '+' + e.amt, x: p.x, y: p.y, size: 15, color: '#3fbf3f', life: 0.7, max: 0.7 }); sfx('heal');
  } else if (e.type === 'die') {
    const p = pos(e.to);
    if (e.to.n <= 3 || Math.random() < 0.25) fx({ type: 'burst', x: p.x, y: p.y - 10, r: e.to.n >= 10 ? 22 : 32, word: e.to.n >= 10 ? 'POOF!' : 'K.O.!', life: 0.7, max: 0.7, color: '#ffb3b3' });
    sfx('ko');
  } else if (e.type === 'revive') {
    const p = pos(e.to); fx({ type: 'burst', x: p.x, y: p.y - 10, r: 36, word: 'BOING!', life: 0.9, max: 0.9, color: '#c9f2c0' }); sfx('boing');
    const a = BT.anim[e.to.uid]; if (a) a.deadT = 0;
  } else if (e.type === 'zap') {
    const p0 = pos(e.from), p1 = pos(e.to); fx({ type: 'beam', zig: true, color: '#ffd000', w: 3, x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, life: 0.25, max: 0.25 }); sfx('zap');
  } else if (e.type === 'laser') {
    const p0 = pos(e.from), x1 = e.from.side === 0 ? W : 0;
    const ys = e.row === 'all' ? [H * 0.35, H * 0.55, H * 0.75] : [slotCenter(e.to, W, H).y - H * 0.03];
    ys.forEach(y => fx({ type: 'beam', color: '#ff3d3d', w: 6, x0: p0.x, y0: p0.y, x1, y1: y, life: 0.35, max: 0.35 })); sfx('laser');
  } else if (e.type === 'eggs') {
    const side = e.side, x = side === 0 ? W * 0.13 : W * 0.87;
    for (let k = 0; k < 3; k++) fx({ type: 'shot', icon: '🥚', size: 18, arc: 0, x0: x + rand(-20, 20), y0: H * 0.05, x1: x + rand(-20, 20), y1: H * (0.35 + k * 0.22), life: 0.35, max: 0.35 });
    sfx('boom');
  } else if (e.type === 'miss') {
    const p = pos(e.to); fx({ type: 'num', text: 'MISS!', x: p.x, y: p.y, size: 18, color: '#3fa0ff', life: 0.7, max: 0.7 });
  } else if (e.type === 'spawn') {
    const p = pos(e.to); if (Math.random() < 0.4) fx({ type: 'burst', x: p.x, y: p.y, r: 20, word: 'BLOOP!', life: 0.5, max: 0.5, color: '#d8ff7a' });
  } else if (e.type === 'bolt') {
    const p = pos(e.to); fx({ type: 'beam', zig: true, color: '#ffd000', w: 4, x0: p.x + rand(-10, 10), y0: 0, x1: p.x, y1: p.y, life: 0.4, max: 0.4, real: true }); sfx('zap');
  } else if (e.type === 'honk') {
    const p = pos(e.from); fx({ type: 'burst', x: p.x, y: p.y - 26, r: 26, word: 'HONK!', life: 0.6, max: 0.6, color: '#ffffff' }); sfx('boing');
  } else if (e.type === 'confetti') {
    fx({ type: 'burst', x: e.side === 0 ? W * 0.25 : W * 0.75, y: H * 0.2, r: 38, word: 'PARTY!', life: 1, max: 1, color: '#ffc9f0' }); sfx('fanfare');
  } else if (e.type === 'granny') {
    fx({ type: 'burst', x: e.side === 0 ? W * 0.25 : W * 0.75, y: H * 0.15, r: 44, word: 'GRANNY POWER!', life: 1.2, max: 1.2, color: '#c9f2c0' }); sfx('heal');
  }
}
function skipBattle() {
  if (!BT || BT.done) return;
  BT.intro = 0;
  while (!BT.B.over) step(BT.B, 0.05);
  BT.ev = BT.B.events.length;   // don't replay all effects
}

// ---------- round over ----------
function roundOver() {
  const B = BT.B, w = B.winner;
  // stats: damage per player and per unit (for MVP)
  for (const e of B.events) if (e.type === 'hit' && e.from) {
    const p = G.players[e.from.side]; p.stats.dmg += e.amt;
    p.stats.mvp[e.from.id] = (p.stats.mvp[e.from.id] || 0) + e.amt;
  }
  G.players.forEach(p => { p.last = { army: cloneArmy(p.army), cmd: p.cmd }; });
  G.phase = 'result';
  let html;
  if (w === -1) {
    G.lastLoser = -1;
    html = `<h2>IT'S A TIE!</h2><p>Both armies are exhausted. Nobody loses a heart this time.</p>`;
    sfx('boing');
  } else {
    const W = G.players[w], L = G.players[1 - w];
    L.lives -= 1;                   // always exactly one heart
    W.stats.wins++;
    G.lastLoser = 1 - w;
    const how = B.timeout ? `Time's up! ${esc(W.name)} had more HP left (${Math.round(B.hpPct[w] * 100)}% vs ${Math.round(B.hpPct[1 - w] * 100)}%).` : `${esc(W.name)}'s army is still standing!`;
    html = `<h2 style="color:${COLORS[w]}">${pickR(['KA-BLAM!', 'KER-POW!', 'BOOM-SHAKA!', 'WHAMMO!'])}</h2>
      <p><b style="color:${COLORS[w]}">${esc(W.name)}</b> wins round ${G.round}!<br><small>${how}</small></p>
      <p>${esc(L.name)} loses a heart:</p><div class="hearts">${'❤️'.repeat(L.lives)}<span class="heartbreak">💔</span>${'🖤'.repeat(RULES.lives - L.lives - 1)}</div>
      ${L.lives > 0 ? `<p class="hint">${esc(L.name)} gets +1 bonus action next round to fight back!</p>` : ''}`;
    sfx(L.lives > 0 ? 'heart' : 'fanfare');
  }
  const loser = G.players.findIndex(p => p.lives <= 0);
  if (loser >= 0) { G.over = true; save(); modal(`<div class="result">${html}<div class="row"><button class="btn red big" data-act="gameOver">The End? ➜</button></div></div>`); return; }
  save();
  modal(`<div class="result">${html}<div class="row"><button class="btn big" data-act="nextRound">Next round ➜</button></div></div>`);
}
function gameOver() {
  const wi = G.players.findIndex(p => p.lives > 0), W = G.players[wi], L = G.players[1 - wi];
  const mvp = p => { const e = Object.entries(p.stats.mvp).sort((a, b) => b[1] - a[1])[0]; return e ? `${UNITS[e[0]] ? UNITS[e[0]].name : e[0]} (${e[1]} damage)` : '—'; };
  sfx('fanfare');
  const human = G.mode === 'bot' && wi === 1 ? 'The bot wins this time… try a new strategy!' : `${esc(W.name)} is the BRAWL CHAMPION!`;
  modal(`<div class="result"><div class="caption">THE END…</div><h2 style="color:${COLORS[wi]}">${esc(W.name)} WINS!</h2>
    <p style="font-size:60px;margin:0">🏆${cmdOf(W).face}</p><p>${human}</p>
    <p>Rounds: <b>${G.round}</b><br>${G.players.map((p, i) => `<span style="color:${COLORS[i]}">${esc(p.name)}</span>: ${p.stats.wins} wins, ${p.stats.dmg} damage, MVP: ${mvp(p)}`).join('<br>')}</p>
    <p class="hint">…or is it?! (dun dun DUNNN)</p>
    <div class="row"><button class="btn ghost" data-act="menu">Menu</button><button class="btn red" data-act="rematch">Rematch! 🔁</button></div></div>`);
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
}

// ---------- main loop ----------
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000), t = now / 1000; lastT = now;
  if (screen === 'title') drawTitle(t);
  if (screen === 'battle') battleFrame(t, dt);
  else paintCanvases(document.querySelector(`#s-${screen}`) || document, t);
  if ($('#modal.show')) paintCanvases($('#modal'), t);
  requestAnimationFrame(loop);
}

// ---------- clicks ----------
document.addEventListener('click', e => {
  const tEl = e.target.closest('[data-act]');
  if (!tEl) { if (e.target.id === 'modal' && !$('#mbox .result')) closeModal(); return; }
  if (tEl.disabled) return;
  const d = tEl.dataset, p = G && G.players[builder];
  switch (d.act) {
    case 'close': closeModal(); readyUp.confirm = false; break;
    case 'howto':
      modal(`<h2>📖 How to play</h2><ol class="howto">
        <li>Both players have <b>3 hearts ❤️</b>. Lose a battle → lose <b>1 heart</b>. Lose all 3 → you lose!</li>
        <li>Each round you get <b>3 actions ✏️</b>: <b>recruit</b> a squad from the shop, <b>upgrade</b> a squad (⭐ → ⭐⭐ → ⭐⭐⭐ unlocks a super power), play a <b>tactic</b> card, or <b>scout</b> the enemy.</li>
        <li>Every brawler has its own HP: when one runs out, only that one falls and the rest of its squad keeps fighting. The bar above a squad shows the whole squad's HP.</li>
        <li>Brawlers come in <b>squads</b>: small, weak ones come in groups of <b>10</b>, bigger ones in <b>5</b>, and the biggest, strongest ones in <b>3</b>. Watch out: lasers, eggs and splats hit lots of small brawlers at once!</li>
        <li>Rerolling the shop is free once per round. Moving critters around is always free.</li>
        <li>The <b>front row</b> gets hit first. Put tough critters in front and shooters & healers in back. <b>Flyers</b> fly over and hit the back row!</li>
        <li><b>Melee beats Ranged, Ranged beats Flyers, Flyers beat Melee.</b></li>
        <li>2 or 3 squads from the same <b>family</b> (🦖🤖🟢🐔👻) give a bonus.</li>
        <li>Your army can grow by one squad every round (up to 7 squads).</li>
        <li>Lost the last round? You get <b>+1 bonus action</b> to come back!</li>
        <li>Every game you get a <b>random commander</b> with a special power.</li></ol>
        <div class="row"><button class="btn" data-act="close">Got it!</button></div>`);
      break;
    case 'setupBot': setupModal('bot'); break;
    case 'setupFriend': setupModal('friend'); break;
    case 'lvl': botLevel = d.v; $$('.lvls .btn').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); break;
    case 'newGame': newGame(d.mode); break;
    case 'continue': { const s = loadSave(); if (!s) return; G = s; if (G.phase === 'result' || !G.order) startRound(); else if (G.players.every(x => x.built)) startBattle(); else nextBuilder(); break; }
    case 'startGame': startRound(); break;
    case 'passGo': go('build'); break;
    case 'shopInfo': shopInfo(+d.i); break;
    case 'recruit': {
      const k = +d.i, id = p.shop[k], freeRec = p.cmd === 'waffles' && !p.usedFreeRec;
      if (!id || (p.actions <= 0 && !freeRec) || p.army.length >= armyCap(p, G.round)) return;
      const u = placeNew(p.army, id); if (!u) { toast('No room!'); return; }
      p.shop[k] = null; if (freeRec) p.usedFreeRec = true; else spend(p); sfx('pop'); closeModal(); toast(`${squadSize(id)} ${UNITS[id].name}s join your army!`); save(); RENDER.build();
      break;
    }
    case 'reroll': if (p.rerolls > 0) { p.rerolls--; p.shop = rollShop(G.round, p.shop.length); sfx('flip'); save(); RENDER.build(); } break;
    case 'slot': slotTap(d.row, +d.slot); break;
    case 'unsel': sel = null; RENDER.build(); break;
    case 'upgrade': {
      const u = p.army.find(x => x.uid === sel); if (!u || u.lvl >= 3) return;
      const free = p.cmd === 'noodle' && !p.usedFreeUp;
      if (!free && p.actions <= 0) return;
      u.lvl++; if (free) p.usedFreeUp = true; else spend(p);
      sfx('up'); toast(`${UNITS[u.id].name} squad is now ${'⭐'.repeat(u.lvl)}!`); save(); RENDER.build();
      break;
    }
    case 'dismiss': p.army = p.army.filter(x => x.uid !== sel); sel = null; sfx('ko'); save(); RENDER.build(); break;
    case 'tactic': tacticModal(); break;
    case 'pickTactic': if (!p.tactic && p.actions > 0) { p.tactic = d.id; spend(p); sfx('flip'); closeModal(); save(); RENDER.build(); } break;
    case 'scout': scoutModal(); break;
    case 'ready': readyUp(); break;
    case 'speed': BT.speed = BT.speed >= 3 ? 1 : BT.speed + 1; tEl.textContent = `⏩ ${BT.speed}×`; break;
    case 'skip': skipBattle(); break;
    case 'nextRound': closeModal(); startRound(); break;
    case 'gameOver': gameOver(); break;
    case 'rematch': { const m = G.mode, names = G.players.map(x => x.name); closeModal(); const cmds = shuffle(COMMANDERS.map(c => c.id));
      G = { mode: m, level: G.level, round: 0, lastLoser: -1, over: false, players: names.map((name, i) => ({ name, cmd: cmds[i], lives: RULES.lives, army: [], last: null, stats: { dmg: 0, wins: 0, mvp: {} } })) };
      go('deal'); break; }
    case 'menu': closeModal(); G = null; go('title'); break;
  }
});

go('title');
requestAnimationFrame(loop);
// for automated tests
window.__brawl = { get G() { return G; }, get BT() { return BT; }, set speed(v) { SPEED_TEST = v; }, go, startRound, skipBattle };
