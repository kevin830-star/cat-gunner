// 口算火箭：练习 12×12 以内的乘法和除法，提高计算速度和准确度
'use strict';

// ================= 小工具 =================
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let SPEED = 1;   // 测试时调快
const sleep = ms => new Promise(r => setTimeout(r, ms * SPEED));
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('show'), 1800); }

// ================= 设定 =================
const FAST = 3;            // 3 秒内答对 = 秒答
const STAGE_Q = 20;        // 每关 20 题
const SPRINT_SEC = 60;     // 冲刺 60 秒
const SMART_Q = 20;        // 智能练习 20 题
const ALL = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const PLANETS = [
  { id: 'p1', name: '启程星', tables: [2, 5, 10], color: '#4cc96a', tip: '×2 ×5 ×10' },
  { id: 'p2', name: '三四星', tables: [3, 4], color: '#3fa9f5', tip: '×3 ×4' },
  { id: 'p3', name: '六七星', tables: [6, 7], color: '#a45cf0', tip: '×6 ×7' },
  { id: 'p4', name: '八九星', tables: [8, 9], color: '#ff7a2f', tip: '×8 ×9' },
  { id: 'p5', name: '巨人星', tables: [11, 12], color: '#e8453c', tip: '×11 ×12' },
  { id: 'p6', name: '终极星', tables: ALL, color: '#ffb000', tip: '全部混合' },
];
const KINDS = [
  { k: 'mul', name: '乘法', icon: '✖️' },
  { k: 'div', name: '除法', icon: '➗' },
  { k: 'mix', name: '混合挑战', icon: '⚡' },
];
const SKINS = [
  { id: 'classic', name: '经典红', price: 0, body: '#ff5a5a', fin: '#ffffff', win: '#7fd3ff', stripe: '#ffffff' },
  { id: 'ocean', name: '海洋蓝', price: 100, body: '#3fa9f5', fin: '#1d5fa8', win: '#e0f6ff', stripe: '#ffe066' },
  { id: 'panda', name: '熊猫号', price: 200, body: '#ffffff', fin: '#222222', win: '#9fd8ff', stripe: '#222222', ears: '#222222' },
  { id: 'melon', name: '西瓜号', price: 300, body: '#5cc95a', fin: '#2e7d32', win: '#ff6b8a', stripe: '#2e7d32', seeds: true },
  { id: 'cat', name: '猫咪号', price: 500, body: '#ffb35c', fin: '#e07a2a', win: '#fff3c4', stripe: '#e07a2a', ears: '#ffb35c' },
  { id: 'rainbow', name: '彩虹号', price: 800, body: '#ffffff', fin: '#b07cff', win: '#ffd0f0', rainbow: true },
  { id: 'gold', name: '黄金号', price: 1200, body: '#ffc531', fin: '#e09a00', win: '#fff7c0', stripe: '#fff3a0', shine: true },
  { id: 'galaxy', name: '星河号', price: 2000, body: '#2a1f5c', fin: '#8b6bff', win: '#c9b6ff', stripe: '#ffe066', stars: true },
];
const AVATARS = ['🐱', '🐶', '🐰', '🦊', '🐼', '🐯', '🦁', '🐨', '🐸', '🐧', '🦄', '🐲'];

// ================= 音效、语音 =================
let P = null;
SFX.setMuted(() => !P || !P.sound);
const sfx = n => SFX.play(n);
SFX.add('key', 30, ({ tone }) => tone(700, 0.04, { type: 'sine', vol: 0.06 }));
SFX.add('good', 0, ({ tone }) => { tone(880, 0.08, { type: 'triangle', vol: 0.12 }); tone(1320, 0.12, { type: 'triangle', vol: 0.12, delay: 0.06 }); });
SFX.add('fast', 0, ({ tone, noise }) => { tone(1320, 0.08, { type: 'square', vol: 0.07 }); tone(1760, 0.14, { type: 'square', vol: 0.07, delay: 0.06 }); noise(0.25, { freq: 1500, to: 5000, type: 'bandpass', vol: 0.12 }); });
SFX.add('bad', 0, ({ tone }) => { tone(260, 0.16, { to: 180, vol: 0.1 }); tone(180, 0.25, { to: 120, vol: 0.1, delay: 0.14 }); });
SFX.add('combo', 0, ({ arp }) => arp([784, 988, 1175, 1568], 0.05, { type: 'triangle', vol: 0.1, dur: 0.12 }));
SFX.add('go', 0, ({ tone, noise }) => { noise(1, { freq: 300, to: 3000, type: 'bandpass', vol: 0.25 }); tone(110, 0.9, { type: 'sawtooth', to: 330, vol: 0.1 }); });
SFX.add('done', 0, ({ arp }) => arp([523, 659, 784, 1047, 1319], 0.09, { type: 'triangle', vol: 0.14, dur: 0.2 }));
SFX.add('star', 0, ({ tone }) => { tone(1047, 0.12, { type: 'triangle', vol: 0.14 }); tone(1568, 0.25, { type: 'triangle', vol: 0.12, delay: 0.08 }); });
SFX.add('tick', 0, ({ tone }) => tone(1200, 0.03, { type: 'square', vol: 0.04 }));
document.addEventListener('pointerdown', () => SFX.init(), { capture: true });
let zhVoice = null;
const pickVoice = () => { if (!window.speechSynthesis) return; const v = speechSynthesis.getVoices(); zhVoice = v.find(x => /zh[-_]CN/i.test(x.lang)) || v.find(x => /^zh/i.test(x.lang)) || null; };
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(t) {
  if (!P || !P.voice || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; u.rate = 1; if (zhVoice) u.voice = zhVoice; speechSynthesis.speak(u); } catch (e) { /* 不支持 */ }
}

// ================= 存档 =================
const KEY = 'mathRocket';
let store = (() => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.profiles)) return d; } catch (e) { /* 坏存档 */ } return { profiles: [] }; })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 隐私模式 */ } };
function newProfile(name, avatar) {
  const p = { id: 'm' + Date.now().toString(36) + randInt(0, 9999), name, avatar, coins: 0, stars: {}, facts: {}, best: 0,
    skin: 'classic', owned: ['classic'], sound: true, voice: true, total: { q: 0, right: 0, fast: 0 } };
  store.profiles.push(p); save(); return p;
}

// ================= 题目 =================
// 乘法表只记 78 组（a ≤ b），7×8 和 8×7 算同一组
const factKey = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`;
const factB = () => (Math.random() < 0.06 ? 1 : randInt(2, 12));   // 偶尔出 ×1
function makeQ(op, a, b) {
  const p = a * b;
  if (op === 'mul') { if (Math.random() < 0.5) [a, b] = [b, a]; return { text: `${a} × ${b} = ?`, ans: a * b, key: factKey(a, b), say: `${a}乘${b}等于${p}`, fact: `${a} × ${b} = ${p}` }; }
  if (op === 'div') return { text: `${p} ÷ ${a} = ?`, ans: b, key: factKey(a, b), say: `${p}除以${a}等于${b}`, fact: `${p} ÷ ${a} = ${b}` };
  return { text: `${a} × ? = ${p}`, ans: b, key: factKey(a, b), say: `${a}乘${b}等于${p}`, fact: `${a} × ${b} = ${p}` };   // 求另一个因数
}
const opFor = kind => (kind === 'mix' ? pick(['mul', 'div', 'miss']) : kind);
const genStageQ = (stage) => makeQ(opFor(stage.kind), pick(stage.tables), factB());

// 掌握程度：0 没练过、1 还要加油、2 会了、3 秒答（连续 3 次答对且平均 3 秒内）
function mastery(key, prof = P) {
  const f = prof.facts[key];
  if (!f || !f.n) return 0;
  const avg = f.r ? f.t / f.r : 99;
  if (f.streak >= 3 && avg <= FAST) return 3;
  if (f.r / f.n >= 0.8 && f.streak >= 1) return 2;
  return 1;
}
const allKeys = () => { const k = []; for (let a = 1; a <= 12; a++) for (let b = a; b <= 12; b++) k.push(factKey(a, b)); return k; };
// 智能练习：挑还没掌握的题，越不熟越容易被抽到
function genSmartQ() {
  const keys = allKeys().filter(k => !k.startsWith('1x'));
  const w = keys.map(k => [3, 6, 2, 0.4][mastery(k)] + (P.facts[k] && Date.now() - P.facts[k].last > 86400000 ? 1 : 0));
  let r = Math.random() * w.reduce((a, b) => a + b, 0), key = keys[0];
  for (let i = 0; i < keys.length; i++) { r -= w[i]; if (r <= 0) { key = keys[i]; break; } }
  let [a, b] = key.split('x').map(Number);
  if (Math.random() < 0.5) [a, b] = [b, a];
  return makeQ(pick(['mul', 'mul', 'div', 'miss']), a, b);
}
const weakCount = () => allKeys().filter(k => !k.startsWith('1x') && mastery(k) === 1).length;

// ================= 界面 =================
let screen = null;
const RENDER = {};
function go(name) {
  if (name !== 'profiles' && !P) name = 'profiles';
  screen = name;
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
  (RENDER[name] || (() => {}))();
  window.scrollTo(0, 0);
}
function modal(html) { $('#mbox').innerHTML = html; $('#modal').classList.add('show'); }
function closeModal() { $('#modal').classList.remove('show'); }
const starsOf = (prof = P) => Object.values(prof.stars).reduce((a, b) => a + b, 0);
const stageId = (p, k) => `${p.id}-${k}`;
const stageList = () => PLANETS.flatMap(p => KINDS.map(k => ({ id: stageId(p, k.k), planet: p, kind: k.k, kindName: k.name, tables: p.tables })));
const stageOpen = (i, prof = P) => i === 0 || (prof.stars[stageList()[i - 1].id] || 0) > 0;

RENDER.profiles = () => {
  $('#profileList').innerHTML = store.profiles.map((p, i) => `<div class="pcard" data-act="pick" data-id="${p.id}" style="animation-delay:${i * 0.05}s">
    <span class="av">${p.avatar}</span><div>${esc(p.name)}<small>⭐ ${starsOf(p)} · 🪙 ${p.coins} · 冲刺最高 ${p.best} 分</small></div></div>`).join('')
    + `<div class="pcard add" data-act="newPlayer">＋ 新玩家</div>`;
};
let npAvatar = AVATARS[0];
function newPlayerModal() {
  // 如果「宠物学院」里已经有玩家，可以一键用同样的名字
  let others = [];
  try { others = (JSON.parse(localStorage.getItem('petAcademy')) || { profiles: [] }).profiles.filter(o => !store.profiles.some(p => p.name === o.name)); } catch (e) { /* 没有 */ }
  modal(`<h2>新玩家</h2>
    ${others.length ? `<p>快速创建：</p><div class="chips">${others.map(o => `<button class="chip txt" data-act="quickPlayer" data-name="${esc(o.name)}" data-av="${o.avatar}">${o.avatar} ${esc(o.name)}</button>`).join('')}</div><p>或者</p>` : ''}
    <input id="npName" maxlength="8" placeholder="输入名字">
    <div class="chips">${AVATARS.map(a => `<button class="chip ${a === npAvatar ? 'on' : ''}" data-act="npAv" data-v="${a}">${a}</button>`).join('')}</div>
    <div class="row center"><button class="btn ghost" data-act="close">取消</button><button class="btn" data-act="createPlayer">创建</button></div>`);
}

RENDER.home = () => {
  const mastered = allKeys().filter(k => mastery(k) === 3).length, all = allKeys().length;
  $('#hud').innerHTML = `<span class="av">${P.avatar}</span><span class="nm">${esc(P.name)}</span><span class="pill">⭐ ${starsOf()}</span><span class="pill">🪙 ${P.coins}</span>`;
  $('#heroStats').innerHTML = `<span>⚡ 秒答 ${mastered} / ${all}</span><span>答对 ${P.total.right} 题</span><span>正确率 ${P.total.q ? Math.round(P.total.right / P.total.q * 100) : 0}%</span>`;
  const list = stageList(), next = list.findIndex((s, i) => stageOpen(i) && !P.stars[s.id]);
  $('#mPlanets').textContent = next >= 0 ? `下一关：${list[next].planet.name} · ${list[next].kindName}` : '全部通关！可以刷 3 星';
  $('#mSprint').textContent = `最高 ${P.best} 分`;
  const weak = weakCount();
  $('#mSmart').textContent = weak ? `${weak} 组要加油` : '专练不熟的题';
  $('#mGrid').textContent = `秒答 ${mastered} / ${all}`;
  $('#mHangar').textContent = `${P.owned.length} / ${SKINS.length} 艘`;
  $('#btnSound').textContent = P.sound ? '🔊 音效' : '🔇 音效';
  $('#btnVoice').textContent = P.voice ? '🗣️ 读题' : '🤐 读题';
};

RENDER.planets = () => {
  const list = stageList();
  $('#starTotal').textContent = `⭐ ${starsOf()} / ${list.length * 3}`;
  $('#planetList').innerHTML = PLANETS.map((p, pi) => {
    const btns = KINDS.map((k, ki) => {
      const i = pi * 3 + ki, s = list[i], st = P.stars[s.id] || 0, open = stageOpen(i);
      return `<button class="stage ${open ? (st ? '' : 'next') : 'lock'}" data-act="stage" data-i="${i}">${open ? k.icon : '🔒'} ${k.name}<small>${st ? '⭐'.repeat(st) + '☆'.repeat(3 - st) : open ? '开始！' : '　'}</small></button>`;
    }).join('');
    const locked = !stageOpen(pi * 3);
    return `<div class="planet ${locked ? 'locked' : ''}" style="animation-delay:${pi * 0.05}s"><div class="orb" style="background:${p.color}">${pi === 5 ? '★' : p.tables.join('·')}</div>
      <div class="pin"><b>${p.name}</b><small>${p.tip}</small><div class="stages">${btns}</div></div></div>`;
  }).join('');
};

RENDER.mastery = () => {
  let h = '<div class="mgrid"><div class="h">×</div>';
  for (let b = 1; b <= 12; b++) h += `<div class="h">${b}</div>`;
  for (let a = 1; a <= 12; a++) {
    h += `<div class="h">${a}</div>`;
    for (let b = 1; b <= 12; b++) h += `<div class="c m${mastery(factKey(a, b))}" data-act="cell" data-a="${a}" data-b="${b}">${a * b}</div>`;
  }
  $('#gridWrap').innerHTML = h + '</div>';
  const c = [0, 0, 0, 0]; for (const k of allKeys()) c[mastery(k)]++;
  $('#gridHint').innerHTML = `一共 78 组（7×8 和 8×7 算一组）：⚡ 秒答 ${c[3]} · 会了 ${c[2]} · 还要加油 ${c[1]} · 没练过 ${c[0]}<br>点格子可以看这组题的记录`;
};

RENDER.hangar = () => {
  $('#coinPill').textContent = `🪙 ${P.coins}`;
  $('#skinList').innerHTML = SKINS.map((s, i) => {
    const own = P.owned.includes(s.id), on = P.skin === s.id;
    return `<div class="skin ${on ? 'on' : ''}" style="animation-delay:${i * 0.04}s"><canvas class="rocket-cv" data-skin="${s.id}"></canvas><b>${s.name}</b>
      ${on ? '<span class="pill">使用中</span>' : own ? `<button class="btn small" data-act="useSkin" data-id="${s.id}">使用</button>` : `<button class="btn small" data-act="buySkin" data-id="${s.id}" ${P.coins >= s.price ? '' : 'disabled'}>🪙 ${s.price}</button>`}</div>`;
  }).join('');
};

// ================= 火箭和星空（画布） =================
const DPR = () => Math.min(2, window.devicePixelRatio || 1);
function fit(c) {
  const w = c.clientWidth, h = c.clientHeight; if (!w) return null;
  const d = DPR(); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const ctx = c.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); return { ctx, w, h };
}
// 画一艘火箭：x, y 是中心，size 是长度，朝右
function drawRocket(ctx, skinId, x, y, size, t, flame = 1, tilt = 0) {
  const S = SKINS.find(s => s.id === skinId) || SKINS[0], k = size / 100;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(k, k);
  ctx.lineWidth = 4; ctx.strokeStyle = '#1b1446'; ctx.lineJoin = 'round';
  // 火焰
  const fl = 26 + flame * 22 + Math.sin(t * 40) * 5;
  for (const [c, w, l] of [['#ff5a2a', 16, 1], ['#ffb000', 11, 0.75], ['#fff3a0', 6, 0.5]]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-40, -w); ctx.quadraticCurveTo(-40 - fl * l * 0.6, -w * 0.6, -40 - fl * l, 0); ctx.quadraticCurveTo(-40 - fl * l * 0.6, w * 0.6, -40, w); ctx.closePath(); ctx.fill();
  }
  // 尾翼
  ctx.fillStyle = S.fin;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-24, s * 14); ctx.lineTo(-44, s * 34); ctx.lineTo(-40, s * 12); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // 机身
  const body = () => { ctx.beginPath(); ctx.moveTo(-42, -18); ctx.lineTo(20, -18); ctx.quadraticCurveTo(52, -16, 58, 0); ctx.quadraticCurveTo(52, 16, 20, 18); ctx.lineTo(-42, 18); ctx.closePath(); };
  if (S.ears) { ctx.fillStyle = S.ears; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(10, s * 16); ctx.lineTo(20, s * 30); ctx.lineTo(28, s * 16); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
  body(); ctx.fillStyle = S.body; ctx.fill();
  ctx.save(); body(); ctx.clip();
  if (S.rainbow) ['#ff6b6b', '#ffb347', '#ffe066', '#7ee07a', '#5aa8ff', '#b07cff'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-45, -18 + i * 6, 110, 6); });
  if (S.stripe) { ctx.fillStyle = S.stripe; ctx.fillRect(-30, -18, 8, 36); ctx.fillRect(-14, -18, 4, 36); }
  if (S.seeds) { ctx.fillStyle = '#1b1446'; for (const [sx, sy] of [[-20, -8], [-6, 8], [-28, 6], [4, -10]]) { ctx.beginPath(); ctx.ellipse(sx, sy, 2, 3, 0.5, 0, 7); ctx.fill(); } }
  if (S.stars) { ctx.fillStyle = '#ffe066'; for (const [sx, sy] of [[-30, -8], [-12, 10], [-2, -12], [-36, 10]]) { ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, 7); ctx.fill(); } }
  if (S.shine) { ctx.fillStyle = 'rgba(255,255,255,.55)'; const sx = ((t * 80) % 160) - 60; ctx.beginPath(); ctx.moveTo(sx, -20); ctx.lineTo(sx + 14, -20); ctx.lineTo(sx - 6, 20); ctx.lineTo(sx - 20, 20); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-40, -14, 60, 5);
  ctx.restore();
  body(); ctx.stroke();
  // 窗户
  ctx.fillStyle = S.win; ctx.beginPath(); ctx.arc(18, 0, 10, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(15, -3, 3, 0, 7); ctx.fill();
  if (S.ears) { ctx.fillStyle = '#1b1446'; ctx.beginPath(); ctx.arc(15, -1, 1.8, 0, 7); ctx.arc(21, -1, 1.8, 0, 7); ctx.fill(); }
  ctx.restore();
}
// 背景星空
const STARS = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), z: rand(0.2, 1) }));
let warp = 0;   // 答对时加速
function drawSpace(t, dt) {
  const f = fit($('#space')); if (!f) return;
  const { ctx, w, h } = f; ctx.clearRect(0, 0, w, h);
  for (const s of STARS) {
    s.x -= (0.004 + warp * 0.05) * s.z * dt * 6;
    if (s.x < 0) { s.x = 1; s.y = Math.random(); }
    ctx.globalAlpha = 0.35 + s.z * 0.5;
    ctx.fillStyle = '#fff';
    const len = 1 + warp * 40 * s.z;
    ctx.fillRect(s.x * w, s.y * h, len, s.z * 2);
  }
  ctx.globalAlpha = 1;
}
// 答题画面：火箭往右飞向星球，进度越多星球越近
const FX = { parts: [], shake: 0, boost: 0 };
function drawFlight(t, dt) {
  const f = fit($('#flight')); if (!f || !S) return;
  const { ctx, w, h } = f;
  ctx.save();
  if (FX.shake > 0) { ctx.translate(rand(-1, 1) * FX.shake * 10, rand(-1, 1) * FX.shake * 6); FX.shake = Math.max(0, FX.shake - dt * 2); }
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1f6a'); g.addColorStop(1, '#120d33');
  ctx.fillStyle = g; ctx.fillRect(-20, -20, w + 40, h + 40);
  for (const s of STARS) { ctx.fillStyle = `rgba(255,255,255,${0.3 + s.z * 0.6})`; ctx.fillRect(((s.x * 1.7 + t * 0.02 * s.z) % 1) * w, s.y * h, 1 + FX.boost * 30 * s.z, 1.5 * s.z); }
  // 星球（关卡）或计时器（冲刺）
  const prog = S.mode === 'sprint' ? 1 - S.left / SPRINT_SEC : S.done / S.total;
  const pr = h * (0.18 + prog * 0.5), px = w * (1.08 - prog * 0.2), py = h * 0.5;
  const col = S.planet ? S.planet.color : '#ffb000';
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.arc(px + pr * 0.25, py + pr * 0.2, pr * 0.85, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py, pr * 1.5, pr * 0.35, -0.3, 0, 7); ctx.stroke();
  // 火箭
  const rx = w * 0.26 + FX.boost * 30, ry = h * 0.5 + Math.sin(t * 2.5) * 6;
  drawRocket(ctx, P.skin, rx, ry, Math.min(110, h * 0.55), t, 0.4 + FX.boost * 1.6 + S.combo * 0.04, Math.sin(t * 2.5) * 0.04);
  if (S.combo >= 5) { ctx.font = `900 ${h * 0.12}px sans-serif`; ctx.fillStyle = '#ffcf3a'; ctx.fillText(`🔥×${S.combo}`, 10, h * 0.18); }
  FX.boost = Math.max(0, FX.boost - dt * 1.2);
  for (let i = FX.parts.length - 1; i >= 0; i--) {
    const q = FX.parts[i]; q.life -= dt; if (q.life <= 0) { FX.parts.splice(i, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 200 * dt;
    ctx.globalAlpha = Math.min(1, q.life * 2);
    if (q.txt) { ctx.font = `900 ${q.size}px sans-serif`; ctx.fillStyle = q.color; ctx.fillText(q.txt, q.x, q.y); }
    else { ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function burstAt(xr, yr, colors, n = 14, txt = null) {
  const c = $('#flight'), w = c.clientWidth, h = c.clientHeight;
  for (let i = 0; i < n; i++) FX.parts.push({ x: w * xr, y: h * yr, vx: rand(-160, 160), vy: rand(-200, 40), life: rand(0.4, 0.8), size: rand(2, 5), color: pick(colors) });
  if (txt) FX.parts.push({ x: w * xr - 20, y: h * yr - 10, vx: 0, vy: -60, life: 0.9, size: 22, color: '#ffe066', txt });
}
// 其他画布上的火箭（标题、主页、机库）
function drawRocketCanvases(t) {
  for (const c of $$(`#s-${screen} canvas.rocket-cv`)) {
    const f = fit(c); if (!f) continue;
    f.ctx.clearRect(0, 0, f.w, f.h);
    drawRocket(f.ctx, c.dataset.skin || (P ? P.skin : 'classic'), f.w * 0.5, f.h * 0.5 + Math.sin(t * 2) * 5, Math.min(f.w * 0.6, f.h * 0.95), t, 0.6, -0.15 + Math.sin(t * 2) * 0.04);
  }
}
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; const t = now / 1000;
  warp = Math.max(0, warp - dt * 1.5);
  drawSpace(t, dt);
  if (screen === 'play') drawFlight(t, dt); else drawRocketCanvases(t);
  requestAnimationFrame(loop);
}

// ================= 答题流程 =================
let S = null;   // 当前这一局
function startSession(mode, stage = null) {
  S = { mode, stage, planet: stage ? stage.planet : null, total: mode === 'sprint' ? 0 : mode === 'smart' ? SMART_Q : STAGE_Q, done: 0, right: 0, fast: 0,
    combo: 0, maxCombo: 0, times: [], coins: 0, score: 0, input: '', q: null, qStart: 0, left: SPRINT_SEC, requeue: [], wrong: [], lock: true, over: false };
  go('play');
  $('#pad').classList.add('off');
  $('#qText').innerHTML = mode === 'sprint' ? '60 秒冲刺！' : mode === 'smart' ? '智能练习' : `${stage.planet.name} · ${stage.kindName}`;
  $('#ansBox').textContent = ''; $('#feed').innerHTML = '准备……';
  updateTop();
  sfx('go'); warp = 1.5;
  setTimeout(() => { if (!S || S.over) return; S.lock = false; $('#pad').classList.remove('off'); S.t0 = performance.now(); nextQ(); tick(); }, 1100 * SPEED);
}
function nextQ() {
  // 答错的题过 3 题再出一次
  let q = null;
  const due = S.requeue.findIndex(r => r.wait <= 0);
  if (due >= 0) q = S.requeue.splice(due, 1)[0].q;
  S.requeue.forEach(r => r.wait--);
  if (!q) q = S.mode === 'smart' ? genSmartQ() : S.mode === 'sprint' ? makeQ(pick(['mul', 'mul', 'div', 'miss']), pick(ALL), factB()) : genStageQ(S.stage);
  if (S.q && q.text === S.q.text) q = S.mode === 'smart' ? genSmartQ() : S.mode === 'sprint' ? makeQ('mul', pick(ALL), factB()) : genStageQ(S.stage);
  S.q = q; S.input = ''; S.qStart = performance.now();
  $('#qText').innerHTML = esc(q.text).replace('?', '<span class="q">?</span>');
  $('#ansBox').textContent = '';
  $('#qcard').classList.remove('right', 'wrong');
  if (window.__rocket && __rocket.auto != null) setTimeout(autoAnswer, 20);
}
function autoAnswer() {
  if (!S || S.over || S.lock) return;
  const ok = __rocket.auto === 'right' || Math.random() < __rocket.auto;
  if (Math.random() >= (__rocket.autoFast == null ? 1 : __rocket.autoFast)) S.qStart -= (FAST + 1) * 1000;
  S.input = String(ok ? S.q.ans : S.q.ans + 1); submit();
}
function tick() {
  if (!S || S.over) return;
  const used = (performance.now() - S.qStart) / 1000;
  const bar = $('#qTimer');
  bar.style.width = clamp(100 - used / FAST * 100, 0, 100) + '%';
  bar.className = used > FAST ? 'slow' : '';
  if (used > FAST) bar.style.width = '100%';
  if (S.mode === 'sprint' && !S.lock) {
    const left = SPRINT_SEC - (performance.now() - S.t0) / 1000;
    if (Math.ceil(left) !== Math.ceil(S.left) && left < 5.5 && left > 0) sfx('tick');
    S.left = left;
    updateTop();
    if (left <= 0) { finish(); return; }
  }
  requestAnimationFrame(tick);
}
function updateTop() {
  if (S.mode === 'sprint') { $('#progBar').style.width = clamp((1 - S.left / SPRINT_SEC) * 100, 0, 100) + '%'; $('#progText').textContent = `⏱️ ${Math.max(0, Math.ceil(S.left))} 秒 · ${S.score} 分`; }
  else { $('#progBar').style.width = S.done / S.total * 100 + '%'; $('#progText').textContent = `${S.done} / ${S.total} 题 · 秒答 ${S.fast}`; }
  const cp = $('#comboPill'); cp.textContent = `🔥 ${S.combo}`; cp.classList.toggle('hot', S.combo >= 5);
}
function press(k) {
  if (!S || S.lock || S.over) return;
  sfx('key');
  if (k === 'del') S.input = S.input.slice(0, -1);
  else if (k === 'ok') { if (S.input) submit(); return; }
  else if (S.input.length < 3) S.input += k;
  $('#ansBox').textContent = S.input;
  // 位数够了自动提交，节省时间
  if (S.input.length >= String(S.q.ans).length) submit();
}
async function submit() {
  if (!S || S.lock) return;
  S.lock = true;
  const used = (performance.now() - S.qStart) / 1000, q = S.q, ok = +S.input === q.ans, fast = ok && used <= FAST;
  $('#ansBox').textContent = S.input;
  // 记录每一组乘法的掌握情况
  const f = P.facts[q.key] || (P.facts[q.key] = { n: 0, r: 0, t: 0, streak: 0, last: 0 });
  f.n++; f.last = Date.now(); P.total.q++;
  if (ok) {
    f.r++; f.t += Math.min(used, 15); f.streak = fast ? f.streak + 1 : Math.max(1, Math.min(f.streak, 2));
    S.right++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); S.times.push(used); P.total.right++;
    S.coins += fast ? 2 : 1;
    if (fast) { S.fast++; P.total.fast++; }
    S.score += (fast ? 15 : 10) * (1 + Math.min(4, Math.floor(S.combo / 5)) * 0.5);
    S.score = Math.round(S.score);
    $('#qcard').classList.add('right');
    $('#feed').innerHTML = fast ? `<span class="fast">⚡ 秒答！${used.toFixed(1)} 秒</span>` : `<span class="ok">✅ 答对了 · ${used.toFixed(1)} 秒</span>`;
    sfx(fast ? 'fast' : 'good'); FX.boost = fast ? 1 : 0.6; warp = fast ? 1 : 0.5;
    burstAt(0.3, 0.5, fast ? ['#ffe066', '#ff7a2f', '#fff'] : ['#7ee07a', '#fff'], fast ? 18 : 10, fast ? '+2🪙' : '+1🪙');
    if (S.combo > 0 && S.combo % 5 === 0) { sfx('combo'); toast(`🔥 连对 ${S.combo} 题！`); }
    S.done++;
    updateTop();
    await sleep(fast ? 280 : 380);
  } else {
    f.streak = 0;
    S.combo = 0; S.wrong.push(q);
    S.requeue.push({ q, wait: 3 });
    $('#qcard').classList.add('wrong');
    $('#feed').innerHTML = `<span class="no">❌</span> <span class="fact">${esc(q.fact)}</span>`;
    sfx('bad'); FX.shake = 1; speak(q.say);
    burstAt(0.3, 0.5, ['#ff5a5a', '#888'], 8);
    if (S.mode !== 'sprint') S.done++;
    updateTop();
    await sleep(1700);
  }
  save();
  if (S.over) return;
  if (S.mode !== 'sprint' && S.done >= S.total) { finish(); return; }
  $('#feed').innerHTML = '';
  S.lock = false;
  nextQ();
}
function finish() {
  if (!S || S.over) return;
  S.over = true; S.lock = true;
  $('#pad').classList.add('off');
  const n = S.mode === 'sprint' ? S.right + S.wrong.length : S.total;
  const acc = n ? S.right / n : 0;
  const avg = S.times.length ? S.times.reduce((a, b) => a + b, 0) / S.times.length : 0;
  let stars = 0, bonus = 0, extra = '';
  if (S.mode === 'stage') {
    stars = acc >= 0.95 && avg <= FAST ? 3 : acc >= 0.85 && avg <= 5 ? 2 : acc >= 0.6 ? 1 : 0;
    const old = P.stars[S.stage.id] || 0;
    if (stars > old) { bonus = (stars - old) * 20; P.stars[S.stage.id] = stars; }
    if (stars && !old) extra = '<p>🔓 下一关已解锁！</p>';
  } else if (S.mode === 'sprint') {
    if (S.score > P.best) { extra = `<p class="newbest">🏆 新纪录！（以前 ${P.best} 分）</p>`; P.best = S.score; bonus = 30; }
  } else bonus = 10;
  P.coins += S.coins + bonus;
  save();
  sfx('done'); setTimeout(() => sfx('star'), 500);
  speak(S.mode === 'sprint' ? `时间到！${S.score}分` : stars ? '过关啦！' : '完成啦！');
  // 答错的题去重，列出来复习
  const seen = new Set(), review = S.wrong.filter(q => !seen.has(q.fact) && seen.add(q.fact)).map(q => q.fact);
  const title = S.mode === 'sprint' ? '⏱️ 时间到！' : S.mode === 'smart' ? '🧠 练习完成！' : stars ? '🎉 过关啦！' : '😺 差一点点';
  modal(`<h2>${title}</h2>
    ${S.mode === 'stage' ? `<div class="stars">${[0, 1, 2].map(k => `<span class="${k < stars ? '' : 'off'}" style="animation-delay:${0.2 + k * 0.25}s">⭐</span>`).join('')}</div>` : ''}
    ${S.mode === 'sprint' ? `<div class="stars" style="font-size:40px">${S.score} 分</div>` : ''}
    ${extra}
    <div class="rstats"><div>${Math.round(acc * 100)}%<small>正确率</small></div><div>${avg ? avg.toFixed(1) : '-'}秒<small>平均用时</small></div><div>${S.fast}<small>⚡ 秒答</small></div>
      <div>${S.right}<small>答对</small></div><div>${S.maxCombo}<small>最多连对</small></div><div>+${S.coins + bonus}<small>🪙 金币</small></div></div>
    ${S.mode === 'stage' ? '<p class="hint" style="color:#666">3 星：正确率 95% 以上，平均 3 秒内 · 2 星：85% 以上，平均 5 秒内 · 1 星：60% 以上</p>' : ''}
    ${review.length ? `<div class="review">要多练的题：<br>${review.map(f => `<b>${esc(f)}</b>`).join('　')}</div>` : '<p>🌟 全部答对，太厉害了！</p>'}
    <div class="row center"><button class="btn ghost" data-act="toHome">返回</button>
    <button class="btn" data-act="again">再来一次</button>
    ${S.mode === 'stage' && stars && nextStageIdx() >= 0 ? '<button class="btn green" data-act="nextStage">下一关 ▶</button>' : ''}</div>`);
}
const nextStageIdx = () => { const list = stageList(), i = list.findIndex(s => s.id === S.stage.id); return i + 1 < list.length && stageOpen(i + 1) ? i + 1 : -1; };

// ================= 点击、键盘 =================
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-key]');
  if (b) { e.preventDefault(); press(b.dataset.key); }
});
document.addEventListener('keydown', e => {
  if (screen !== 'play') return;
  if (/^[0-9]$/.test(e.key)) press(e.key);
  else if (e.key === 'Backspace') press('del');
  else if (e.key === 'Enter') press('ok');
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-go]');
  if (!t) { if (e.target.id === 'modal' && !(S && S.over)) closeModal(); return; }
  if (t.disabled) return;
  if (t.dataset.go) { closeModal(); go(t.dataset.go); return; }
  const d = t.dataset;
  switch (d.act) {
    case 'pick': P = store.profiles.find(p => p.id === d.id); go('home'); break;
    case 'newPlayer': newPlayerModal(); break;
    case 'npAv': npAvatar = d.v; $$('#mbox .chip').forEach(c => c.classList.toggle('on', c.dataset.v === d.v)); break;
    case 'quickPlayer': P = newProfile(d.name, d.av); closeModal(); go('home'); break;
    case 'createPlayer': { const name = $('#npName').value.trim(); if (!name) { toast('请输入名字'); return; } P = newProfile(name, npAvatar); closeModal(); go('home'); break; }
    case 'close': closeModal(); break;
    case 'stage': { const i = +d.i; if (!stageOpen(i)) { toast('先在前一关拿到 1 颗星'); return; } startSession('stage', stageList()[i]); break; }
    case 'sprint': startSession('sprint'); break;
    case 'smart': startSession('smart'); break;
    case 'quit': if (S && !S.over) { S.over = true; } closeModal(); go(S && S.mode === 'stage' ? 'planets' : 'home'); break;
    case 'toHome': { const m = S.mode; closeModal(); S = null; go(m === 'stage' ? 'planets' : 'home'); break; }
    case 'again': { const m = S.mode, st = S.stage; closeModal(); startSession(m, st); break; }
    case 'nextStage': { const i = nextStageIdx(); closeModal(); startSession('stage', stageList()[i]); break; }
    case 'toggleSound': P.sound = !P.sound; save(); RENDER.home(); break;
    case 'toggleVoice': P.voice = !P.voice; save(); RENDER.home(); break;
    case 'useSkin': P.skin = d.id; save(); RENDER.hangar(); sfx('good'); break;
    case 'buySkin': { const s = SKINS.find(x => x.id === d.id); if (P.coins < s.price) return; P.coins -= s.price; P.owned.push(s.id); P.skin = s.id; save(); sfx('done'); toast(`🚀 得到了 ${s.name}！`); RENDER.hangar(); break; }
    case 'cell': {
      const a = +d.a, b = +d.b, f = P.facts[factKey(a, b)], m = mastery(factKey(a, b));
      modal(`<h2>${a} × ${b} = ${a * b}</h2><p>${b > 0 ? `${a * b} ÷ ${a} = ${b}　·　${a * b} ÷ ${b} = ${a}` : ''}</p>
        <p>${f ? `练了 ${f.n} 次，答对 ${f.r} 次${f.r ? `，平均 ${(f.t / f.r).toFixed(1)} 秒` : ''}` : '还没练过'}</p>
        <p><b>${['没练过', '还要加油', '会了', '⚡ 秒答'][m]}</b></p><div class="row center"><button class="btn" data-act="close">好的</button></div>`);
      speak(`${a}乘${b}等于${a * b}`);
      break;
    }
  }
});

// ================= 开始 =================
go('profiles');
requestAnimationFrame(loop);
// 调试 / 自动测试用
window.__rocket = { get P() { return P; }, get S() { return S; }, get store() { return store; }, set speed(v) { SPEED = v; }, auto: null, autoFast: null, go, mastery, factKey, makeQ, genSmartQ, stageList };
