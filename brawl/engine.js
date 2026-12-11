// DOODLE BRAWL! — battle engine (pure simulation) + army helpers + bot brains
'use strict';

// ---------- seeded random ----------
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rPick = (r, a) => a[Math.floor(r() * a.length)];
let UID = 1;
const newUid = () => 'u' + (UID++) + Math.floor(Math.random() * 1e6).toString(36);

// ---------- army helpers ----------
// army entry: { uid, id, lvl, row: 'front'|'back', slot }
const preferredRow = id => (UNITS[id].cls === 'melee' ? 'front' : 'back');
function freeSlot(army, row) {
  const max = row === 'front' ? RULES.maxFront : RULES.maxBack;
  for (let s = 0; s < max; s++) if (!army.some(u => u.row === row && u.slot === s)) return s;
  return -1;
}
function armyCap(player, round) { return Math.min(RULES.maxFront + RULES.maxBack, RULES.slotsAt(round) + (player.cmd === 'meatball' ? 1 : 0)); }
function placeNew(army, id) {
  let row = preferredRow(id), slot = freeSlot(army, row);
  if (slot < 0) { row = row === 'front' ? 'back' : 'front'; slot = freeSlot(army, row); }
  if (slot < 0) return null;
  const u = { uid: newUid(), id, lvl: 1, row, slot };
  army.push(u);
  return u;
}
function rollShop(round, size, r = Math.random) {
  const maxTier = RULES.tierAt(round);
  const pool = Object.keys(UNITS).filter(id => UNITS[id].tier <= maxTier);
  const w = pool.map(id => [1, 0.8, 0.55][UNITS[id].tier - 1]);
  const out = [];
  for (let i = 0; i < size; i++) {
    let x = r() * w.reduce((a, b) => a + b, 0), pickId = pool[0];
    for (let k = 0; k < pool.length; k++) { x -= w[k]; if (x <= 0) { pickId = pool[k]; break; } }
    out.push(pickId);
  }
  return out;
}
const cloneArmy = a => a.map(u => ({ ...u }));

// ---------- battle ----------
// side = { army, cmd, tactic, name }
function makeBattle(sideA, sideB, round, seed = Math.floor(Math.random() * 1e9)) {
  const B = { t: 0, round, units: [], events: [], over: false, winner: null, r: rng(seed), flags: [{}, {}], cmds: [sideA.cmd, sideB.cmd] };
  [sideA, sideB].forEach((S, side) => {
    const tactics = [S.tactic].filter(Boolean);
    if (S.cmd === 'fizz') tactics.push(rPick(B.r, TACTICS).id);
    B.flags[side].tactics = tactics;
    const famCount = {};
    for (const a of S.army) { const f = UNITS[a.id] && UNITS[a.id].fam; if (f) famCount[f] = (famCount[f] || 0) + 1; }
    const list = [];
    for (const a of S.army) { const n = squadSize(a.id); for (let m = 0; m < n; m++) list.push(spawnUnit(B, side, a.id, a.lvl, a.row, a.slot, S.cmd, n, m)); }
    if (tactics.includes('decoy')) {
      let slot = freeSlot(S.army, 'front');
      const d = spawnUnit(B, side, 'decoy', 1, 'front', slot < 0 ? 1.5 : slot, S.cmd);
      d.maxHp = d.hp = (40 + 15 * round) * RULES.hpScale * RULES.statScale; list.push(d);
    }
    for (const u of list) {
      const f = u.def.fam, n = famCount[f] || 0;
      if (f === 'dino' && n >= 2) { u.maxHp *= n >= 3 ? 1.4 : 1.2; }
      if (f === 'robo' && n >= 2) u.atk *= n >= 3 ? 1.4 : 1.2;
      if (f === 'flock' && n >= 2) u.spd *= n >= 3 ? 1.3 : 1.15;
      if (f === 'spooky' && n >= 2) u.dodge += n >= 3 ? 0.25 : 0.15;
      if (S.cmd === 'unicorn' && u.n >= 10) u.maxHp *= 1.25;
      if (S.cmd === 'bigboss' && u.n === 3) { u.maxHp *= 1.2; u.atk *= 1.2; }
      if (S.cmd === 'disco') u.regen += 0.015;
      if ((famCount.goo || 0) >= 2) u.regen += famCount.goo >= 3 ? 0.045 : 0.025;   // goo heals the whole team
      if (S.cmd === 'pickles' && u.row === 'front') u.maxHp *= 1.2;
      if (S.cmd === 'kaboom') u.spd *= 1.15;
      if (S.cmd === 'muscles') u.atk *= 1.15;
      if (tactics.includes('rally')) u.atk *= 1.3;
      if (tactics.includes('juice')) u.spd *= 1.35;
      if (tactics.includes('picnic')) u.regen += 0.03;
      u.hp = u.maxHp;
      if (tactics.includes('shield') && u.row === 'front') u.shield = u.maxHp * 0.5;
    }
  });
  // Sir Snooze: enemies start asleep
  B.units.forEach(u => { if (B.cmds[1 - u.side] === 'snooze') u.sleepT = 2; });
  // Lady Lightning
  [0, 1].forEach(side => {
    if (B.cmds[side] !== 'lightning') return;
    const foes = B.units.filter(u => u.side !== side);
    for (let k = 0; k < 6 && foes.length; k++) { const t = foes.splice(Math.floor(B.r() * foes.length), 1)[0]; B.events.push({ type: 'bolt', to: t, t: 0 }); hurt(B, null, t, (10 + 4 * round) * RULES.statScale * 0.45, { kind: 'bolt' }); }
  });
  // Pencil Strike
  [0, 1].forEach(side => {
    if (!B.flags[side].tactics.includes('strike')) return;
    const squads = [...new Set(B.units.filter(u => u.side !== side).map(u => u.squad))];
    for (let k = 0; k < 3 && squads.length; k++) {
      const sq = squads.splice(Math.floor(B.r() * squads.length), 1)[0], mem = B.units.filter(u => u.squad === sq);
      mem.forEach(t => hurt(B, null, t, (18 + 6 * round) * 1.5 * RULES.statScale / mem.length, { kind: 'strike' }));
    }
  });
  return B;
}
// n = squad size, m = member index; a squad's stats are shared between its members
function spawnUnit(B, side, id, lvl, row, slot, cmd, n = 1, m = 0) {
  const def = ALL_UNITS[id], lm = RULES.levelMul[lvl] || 1;
  const p3 = lvl >= 3 || (lvl >= 2 && cmd === 'sparkle');
  const k = RULES.statScale * (RULES.squadPower[def.tier] || 1) / n;
  const u = { id, def, side, lvl, row, slot, p3, cls: def.cls, n, m, squad: `${side}:${row}:${slot}`,
    maxHp: def.hp * lm * RULES.hpScale * k, hp: def.hp * lm * RULES.hpScale * k, atk: def.atk * lm * k, spd: def.spd,
    cd: 0.25 + B.r() * (1 / Math.max(0.5, def.spd || 1)), alive: true, shield: 0, regen: 0, slowT: 0, stunT: 0, sleepT: 0, curseT: 0, dodge: 0, hits: 0, charged: false, uid: 'b' + B.units.length };
  if (id === 'flappy' && p3) u.dodge = 0.3;
  if (id === 'boo') u.dodge = p3 ? 0.45 : 0.25;
  if (id === 'chomp') u.regen = p3 ? 0.06 : 0.03;
  B.units.push(u);
  return u;
}
const enemiesOf = (B, u) => B.units.filter(x => x.alive && x.side !== u.side);
const alliesOf = (B, u) => B.units.filter(x => x.alive && x.side === u.side);
function pickTarget(B, u) {
  const foes = enemiesOf(B, u); if (!foes.length) return null;
  const front = foes.filter(f => f.row === 'front'), back = foes.filter(f => f.row === 'back');
  let group;
  if (u.cls === 'flyer') group = back.length ? back : front;
  else { const taunt = front.filter(f => f.def.taunt); group = taunt.length ? taunt : front.length ? front : back; }
  let best = null, bd = 1e9;
  for (const f of group) { const d = Math.abs(f.slot - u.slot) + B.r() * 0.5; if (d < bd) { bd = d; best = f; } }
  return best;
}
const beats = (a, b) => (a === 'melee' && b === 'ranged') || (a === 'ranged' && b === 'flyer') || (a === 'flyer' && b === 'melee');
// deal damage; att can be null (tactic damage)
function hurt(B, att, t, amount, o = {}) {
  if (!t.alive) return 0;
  if (att && t.dodge && B.r() < t.dodge) { B.events.push({ type: 'miss', to: t, t: B.t }); return 0; }
  let d = amount;
  if (att && beats(att.cls, t.cls)) d *= RULES.counter;
  if (t.id === 'tinyrex' && t.p3) d *= 0.75;
  if (t.id === 'sticky' && t.p3) d *= 0.8;
  if (att) {
    if (att.curseT > 0) d *= 0.75;                                                 // Mummy curse
    if (att.id === 'drillbot' && t.def.taunt) d *= att.p3 ? 2 : 1.5;               // Drill Bot vs tanks
    if (B.cmds[att.side] === 'grumpy' && att.hp < att.maxHp * 0.5) d *= 1.25;      // Grumpy Gus
  }
  d = Math.max(1, d);
  const pierce = att && att.id === 'drillbot';
  const s = pierce ? 0 : Math.min(t.shield, d); t.shield -= s; t.hp -= d - s;
  if (att && t.id === 'sticky' && att.alive) att.slowT = 1.5;                      // stuck in goo
  if (att && att.id === 'fangs' && att.alive) att.hp = Math.min(att.maxHp, att.hp + d * (att.p3 ? 1 : 0.5));   // vampire bite
  B.events.push({ type: 'hit', from: att, to: t, amt: Math.round(d), kind: o.kind || (att && att.id), crit: att && beats(att.cls, t.cls), t: B.t });
  if (att && t.id === 'spikey' && !o.reflect && att.alive) hurt(B, t, att, d * (t.p3 ? 0.4 : 0.2), { reflect: true, kind: 'spikes' });
  if (t.hp <= 0) die(B, t);
  return d;
}
function heal(B, u, t, amount) {
  if (!t.alive || t.hp >= t.maxHp) return;
  const h = Math.min(amount, t.maxHp - t.hp); t.hp += h;
  B.events.push({ type: 'heal', from: u, to: t, amt: Math.round(h), t: B.t });
}
function die(B, u) {
  u.alive = false; u.hp = 0;
  B.events.push({ type: 'die', to: u, t: B.t });
  if (B.cmds[u.side] === 'confetti' && u.squad && !B.units.some(x => x.alive && x.squad === u.squad) && u.id !== 'gloop') {
    B.units.forEach(x => { if (x.alive && x.side === u.side) x.atk *= 1.1; });
    B.events.push({ type: 'confetti', side: u.side, t: B.t });
  }
  const f = B.flags[u.side];
  if (B.cmds[u.side] === 'bounce' && !f.bounced && u.id !== 'decoy') {   // Baron Von Bounce
    f.bounced = true; u.alive = true; u.hp = u.maxHp * 0.5;
    B.events.push({ type: 'revive', to: u, t: B.t });
    return;
  }
  if (u.id === 'gloop') {
    const n = u.p3 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const j = spawnUnit(B, u.side, 'gloopjr', u.lvl, u.row, u.slot, B.cmds[u.side], u.n, 0);
      j.squad = u.squad; j.jr = k; j.parentM = u.m;
      j.cd = 0.6; B.events.push({ type: 'spawn', to: j, t: B.t });
    }
  }
}
function act(B, u) {
  if (u.def.healer) {
    const hurtAllies = alliesOf(B, u).filter(a => a.hp < a.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    if (hurtAllies.length) { hurtAllies.slice(0, u.p3 ? 2 : 1).forEach(a => heal(B, u, a, u.atk * 1.7)); return; }
  }
  const t = pickTarget(B, u); if (!t) return;
  u.hits++;
  B.events.push({ type: 'attack', from: u, to: t, t: B.t });
  const foes = () => enemiesOf(B, u);
  switch (u.id) {
    case 'mecha': {
      const hit = u.p3 ? foes() : foes().filter(f => f.row === t.row);
      B.events.push({ type: 'laser', from: u, to: t, row: u.p3 ? 'all' : t.row, t: B.t });
      hit.forEach(f => hurt(B, u, f, u.atk * 0.5, { kind: 'laser' }));
      return;
    }
    case 'zaptron': {
      hurt(B, u, t, u.atk);
      const others = foes().filter(f => f !== t).sort((a, b) => Math.abs(a.slot - t.slot) - Math.abs(b.slot - t.slot)).slice(0, u.p3 ? 3 : 1);
      others.forEach(f => { B.events.push({ type: 'zap', from: t, to: f, t: B.t }); hurt(B, u, f, u.atk * 0.4, { kind: 'zap' }); });
      return;
    }
    case 'snot': {
      const hit = u.p3 ? foes().filter(f => f.row === t.row) : [t];
      hit.forEach(f => { hurt(B, u, f, u.p3 && f !== t ? u.atk * 0.7 : u.atk, { kind: 'snot' }); f.slowT = 2; });
      return;
    }
    case 'turkey': {
      if (!u.charged) { u.charged = true; hurt(B, u, t, u.atk * 3, { kind: 'charge' }); if (u.p3) t.stunT = 1.5; return; }
      break;
    }
    case 'cluck': {
      hurt(B, u, t, u.atk);
      if (u.hits % (u.p3 ? 2 : 3) === 0) {
        const back = foes().filter(f => f.row === 'back'), tg = back.length ? back : foes();
        B.events.push({ type: 'eggs', from: u, t: B.t, side: 1 - u.side });
        tg.forEach(f => hurt(B, u, f, u.atk * 0.4, { kind: 'egg' }));
      }
      return;
    }
    case 'ptero': {   // swoop: hits 2 (3) back-row enemies
      const row = foes().filter(f => f.row === t.row && f !== t).sort((a, b) => Math.abs(a.slot - t.slot) - Math.abs(b.slot - t.slot)).slice(0, u.p3 ? 2 : 1);
      hurt(B, u, t, u.atk); row.forEach(f => hurt(B, u, f, u.atk * 0.6, { kind: 'swoop' }));
      return;
    }
    case 'goose': {   // HONK!
      hurt(B, u, t, u.atk);
      if (u.hits % 4 === 0) {
        const hit = u.p3 ? foes().filter(f => f.row === 'front') : [t];
        hit.forEach(f => { f.stunT = Math.max(f.stunT, 1); });
        B.events.push({ type: 'honk', from: u, t: B.t });
      }
      return;
    }
    case 'mummy': {   // curse
      hurt(B, u, t, u.atk);
      (u.p3 ? foes().filter(f => f.row === t.row) : [t]).forEach(f => { f.curseT = 3; });
      return;
    }
    case 'beepbot': {
      hurt(B, u, t, u.atk);
      if (u.p3 && t.alive) hurt(B, u, t, u.atk, { kind: 'beepbot' });
      return;
    }
  }
  hurt(B, u, t, u.atk);
}
function step(B, dt) {
  if (B.over) return;
  B.t += dt;
  [0, 1].forEach(side => {   // Granny Thunder
    if (B.cmds[side] === 'granny' && !B.flags[side].granny && B.t >= 10) {
      B.flags[side].granny = true;
      B.units.filter(u => u.alive && u.side === side).forEach(u => heal(B, u, u, u.maxHp * 0.25));
      B.events.push({ type: 'granny', side, t: B.t });
    }
  });
  for (const u of B.units.slice()) {
    if (!u.alive) continue;
    if (u.regen && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * u.regen * dt);
    u.slowT = Math.max(0, u.slowT - dt);
    if (u.curseT > 0) u.curseT -= dt;
    if (u.stunT > 0) { u.stunT -= dt; continue; }
    if (u.sleepT > 0) { u.sleepT -= dt; continue; }
    if (!u.spd) continue;
    u.cd -= dt * (u.slowT > 0 ? 0.65 : 1);
    if (u.cd <= 0) { u.cd += 1 / u.spd; act(B, u); }
  }
  const alive = [0, 1].map(s => B.units.some(u => u.alive && u.side === s));
  if (!alive[0] || !alive[1] || B.t >= RULES.battleTime) {
    B.over = true;
    const pct = s => { const us = B.units.filter(u => u.side === s); return us.reduce((a, u) => a + Math.max(0, u.hp), 0) / Math.max(1, us.reduce((a, u) => a + u.maxHp, 0)); };
    B.hpPct = [pct(0), pct(1)];
    if (alive[0] && !alive[1]) B.winner = 0;
    else if (alive[1] && !alive[0]) B.winner = 1;
    else if (!alive[0] && !alive[1]) B.winner = -1;
    else B.winner = Math.abs(B.hpPct[0] - B.hpPct[1]) < 0.001 ? -1 : B.hpPct[0] > B.hpPct[1] ? 0 : 1;
    B.timeout = alive[0] && alive[1];
  }
}
function simulate(sideA, sideB, round, seed) {
  const B = makeBattle(sideA, sideB, round, seed);
  while (!B.over) step(B, 0.05);
  return B;
}

// ---------- bot brains ----------
// A player-like object: { army, cmd, tactic, shop, rerolls, actions, ... }
function botActions(bot, round) {
  const opts = [];
  const cap = armyCap(bot, round);
  if (bot.army.length < cap) bot.shop.forEach((id, i) => { if (id) opts.push({ t: 'recruit', i }); });
  bot.army.forEach(u => { if (u.lvl < 3) opts.push({ t: 'upgrade', uid: u.uid }); });
  if (!bot.tactic && bot.tacticOffer) bot.tacticOffer.forEach(id => opts.push({ t: 'tactic', id }));
  return opts;
}
function applyAction(p, a) {
  if (a.t === 'recruit') { const id = p.shop[a.i]; if (!id) return false; if (!placeNew(p.army, id)) return false; p.shop[a.i] = null; return true; }
  if (a.t === 'upgrade') { const u = p.army.find(x => x.uid === a.uid); if (!u || u.lvl >= 3) return false; u.lvl++; return true; }
  if (a.t === 'tactic') { p.tactic = a.id; return true; }
  return false;
}
// rough power of an army (used by the Normal bot)
function powerScore(p) {
  let s = 0; const fam = {};
  for (const u of p.army) { const d = UNITS[u.id], m = RULES.levelMul[u.lvl]; s += Math.sqrt(d.hp * m * d.atk * m * d.spd) * (1 + d.tier * 0.15) * (u.lvl >= 3 ? 1.15 : 1); fam[d.fam] = (fam[d.fam] || 0) + 1; }
  for (const f in fam) if (fam[f] >= 2) s *= fam[f] >= 3 ? 1.12 : 1.06;
  if (p.tactic) s *= 1.08;
  return s;
}
// bot takes its turn: mutates bot (army/tactic/shop); opp = what the bot knows about the opponent (last army)
function botBuild(bot, round, level, opp) {
  const actions = bot.actions;
  const freeUp = () => bot.cmd === 'noodle' && !bot.usedFreeUp;
  if (level === 'easy') {
    for (let k = 0; k < actions; k++) {
      const o = botActions(bot, round); if (!o.length) break;
      const rec = o.filter(x => x.t === 'recruit');
      applyAction(bot, rec.length && Math.random() < 0.7 ? rPick(Math.random, rec) : rPick(Math.random, o));
    }
    return;
  }
  if (level === 'normal') {
    let k = 0;
    while (k < actions) {
      const o = botActions(bot, round); if (!o.length) break;
      let best = null, bs = -1;
      for (const a of o) {
        const c = { ...bot, army: cloneArmy(bot.army), shop: bot.shop.slice() };
        applyAction(c, a);
        const sc = powerScore(c) * (0.85 + Math.random() * 0.3);
        if (sc > bs) { bs = sc; best = a; }
      }
      applyAction(bot, best);
      if (best.t === 'upgrade' && freeUp()) bot.usedFreeUp = true; else k++;
    }
    return;
  }
  // hard: start from the Normal plan, try many random plans, simulate each against the opponent's last army, keep the best
  const foe = opp && opp.army.length ? opp : { army: botGuessArmy(round), cmd: null, tactic: null };
  let best = null, bestScore = -1e9;
  for (let plan = 0; plan < 30; plan++) {
    let c = { ...bot, army: cloneArmy(bot.army), shop: bot.shop.slice(), tactic: bot.tactic, usedFreeUp: bot.usedFreeUp };
    if (plan < 3) { botBuild(c, round, 'normal', opp); }   // greedy plans as a baseline
    else {
    let k = 0, guard = 0;
    while (k < actions && guard++ < 10) {
      const o = botActions(c, round); if (!o.length) break;
      const rec = o.filter(x => x.t === 'recruit');
      const a = plan === 0 ? (rec[0] || o[0]) : rec.length && Math.random() < 0.55 ? rPick(Math.random, rec) : rPick(Math.random, o);
      if (!applyAction(c, a)) continue;
      if (a.t === 'upgrade' && c.cmd === 'noodle' && !c.usedFreeUp) c.usedFreeUp = true; else k++;
    }
    }
    let score = 0;
    for (let s = 0; s < 2; s++) {
      const B = simulate({ army: c.army, cmd: c.cmd, tactic: c.tactic }, { army: foe.army, cmd: foe.cmd, tactic: null }, round, 1000 + plan * 7 + s);
      score += (B.winner === 0 ? 100 : B.winner === -1 ? 30 : 0) + (B.hpPct[0] - B.hpPct[1]) * 60;
    }
    score += powerScore(c) * 0.6;
    if (score > bestScore) { bestScore = score; best = c; }
  }
  if (best) { bot.army = best.army; bot.shop = best.shop; bot.tactic = best.tactic; bot.usedFreeUp = best.usedFreeUp; }
}
// round 1 guess for the hard bot: a typical starting army
function botGuessArmy(round) {
  const a = [];
  ['tinyrex', 'beepbot', 'flappy'].slice(0, Math.min(3, RULES.slotsAt(round))).forEach(id => placeNew(a, id));
  return a;
}
