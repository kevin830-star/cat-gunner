// DOODLE BRAWL! — hand-drawn "kid comic" art: wobbly marker lines, off-register fills, line boil
'use strict';
const Doodle = (() => {
  const INK = '#1a1a1a';
  // small deterministic noise so lines wobble but don't flicker every frame (they "boil" ~6 times a second)
  const noise = (seed, i) => { const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return x - Math.floor(x); };
  const boil = (t, seed) => seed * 13 + Math.floor(t * 6) % 3;

  // a wobbly closed shape from a list of points
  function blob(ctx, pts, fill, s, lw = 3.4, off = 2.2) {
    if (fill) {   // marker fill drawn slightly off the outline, like a kid colouring in
      ctx.fillStyle = fill; ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + off, y + off * 0.6) : ctx.moveTo(x + off, y + off * 0.6)));
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => { const j = (noise(s, i) - 0.5) * 1.6; i ? ctx.lineTo(x + j, y - j) : ctx.moveTo(x + j, y - j); });
    ctx.closePath(); ctx.stroke();
  }
  function ell(cx, cy, rx, ry, s, n = 18, wob = 0.07) {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (noise(s, i) - 0.5) * wob * 2; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return pts;
  }
  function rect(x, y, w, h, s, wob = 2) {
    const pts = [], seg = 3;
    const add = (x0, y0, x1, y1, k0) => { for (let i = 0; i < seg; i++) { const f = i / seg; pts.push([x0 + (x1 - x0) * f + (noise(s, k0 + i) - 0.5) * wob, y0 + (y1 - y0) * f + (noise(s, k0 + i + 9) - 0.5) * wob]); } };
    add(x, y, x + w, y, 0); add(x + w, y, x + w, y + h, 3); add(x + w, y + h, x, y + h, 6); add(x, y + h, x, y, 9);
    return pts;
  }
  function line(ctx, pts, s, lw = 3) {
    ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach(([x, y], i) => { const j = (noise(s, i + 40) - 0.5) * 1.4; i ? ctx.lineTo(x + j, y + j) : ctx.moveTo(x + j, y + j); }); ctx.stroke();
  }
  function eye(ctx, x, y, r, s, o = {}) {
    if (o.dead) { line(ctx, [[x - r, y - r], [x + r, y + r]], s, 2.6); line(ctx, [[x + r, y - r], [x - r, y + r]], s + 1, 2.6); return; }
    blob(ctx, ell(x, y, r, r * 1.1, s, 12, 0.06), '#ffffff', s, 2.4, 0);
    const look = o.look || 0.35;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + r * look, y + (o.angry ? r * 0.15 : 0), r * 0.45, 0, 7); ctx.fill();
    if (o.angry) line(ctx, [[x - r * 1.1, y - r * 1.5], [x + r * 0.9, y - r * 0.9]], s + 2, 2.6);
  }
  function mouth(ctx, x, y, w, s, mood = 'grin') {
    if (mood === 'grin') { line(ctx, [[x - w, y], [x - w * 0.4, y + w * 0.5], [x + w * 0.4, y + w * 0.5], [x + w, y]], s, 2.6); }
    else if (mood === 'ouch') { blob(ctx, ell(x, y + 2, w * 0.5, w * 0.6, s, 10), '#7a1f1f', s, 2.4, 0); }
    else line(ctx, [[x - w, y + w * 0.3], [x, y], [x + w, y + w * 0.3]], s, 2.6);
  }
  function star(ctx, x, y, r, fill = '#ffd23a') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  }

  // ---------- critters (drawn facing right, feet at y = 0, about 100 units tall) ----------
  function draw(ctx, id, x, y, size, t, o = {}) {
    const s = boil(t, o.seed || 1), k = size / 100, face = o.flip ? -1 : 1;
    const mood = o.dead ? 'dead' : o.hurt ? 'ouch' : o.attack ? 'mad' : 'grin';
    ctx.save(); ctx.translate(x, y); ctx.scale(k * face, k);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.lunge) ctx.translate(o.lunge * 18, 0);
    if (o.hurt) { ctx.translate((noise(t * 60, 1) - 0.5) * 10, (noise(t * 60, 2) - 0.5) * 6); ctx.globalAlpha *= 0.75; }   // shake when hit
    if (o.dead) { ctx.rotate(-0.4); ctx.translate(0, 8); }
    const bob = o.dead ? 0 : Math.sin(t * 4 + (o.seed || 0)) * 2;
    ctx.translate(0, bob);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(0, 2 - bob, 34, 6, 0, 0, 7); ctx.fill();
    const fn = DRAW[id] || DRAW.tinyrex;
    fn(ctx, s, t, { mood, dead: o.dead, hurt: o.hurt });
    ctx.restore();
  }
  const E = (ctx, x, y, r, s, m) => eye(ctx, x, y, r, s, { dead: m.dead, angry: m.mood === 'mad' });
  const DRAW = {
    // ----- Dino Dudes -----
    tinyrex(ctx, s, t, m) {
      blob(ctx, [[-34, -26], [-48, -18], [-56, -6], [-30, -10]], '#5cc95a', s + 1);                 // tail
      blob(ctx, ell(-6, -26, 28, 22, s), '#5cc95a', s);                                             // body
      blob(ctx, ell(22, -52, 22, 17, s + 3), '#5cc95a', s + 3);                                     // head
      blob(ctx, ell(-6, -22, 15, 12, s + 4, 12), '#c8f0a8', s + 4, 2.2);                             // belly
      line(ctx, [[18, -30], [26, -24]], s + 5, 3); line(ctx, [[8, -30], [14, -22]], s + 6, 3);       // tiny arms
      line(ctx, [[-16, -6], [-16, 0]], s + 7, 4); line(ctx, [[2, -6], [2, 0]], s + 8, 4);           // legs
      E(ctx, 26, -58, 6, s + 9, m); mouth(ctx, 32, -46, 8, s + 10, m.mood === 'mad' ? 'mad' : m.mood);
      for (let i = 0; i < 3; i++) blob(ctx, [[-22 + i * 12, -46], [-16 + i * 12, -58], [-10 + i * 12, -46]], '#2e7d32', s + 11 + i, 2.4);
    },
    spikey(ctx, s, t, m) {
      blob(ctx, [[-36, -24], [-58, -14], [-64, -2], [-34, -8]], '#7dd36a', s + 1);
      for (let i = 0; i < 5; i++) blob(ctx, [[-34 + i * 14, -50 + Math.abs(i - 2) * 4], [-27 + i * 14, -70 + Math.abs(i - 2) * 4], [-20 + i * 14, -50 + Math.abs(i - 2) * 4]], '#ff9a3c', s + 20 + i, 2.6);
      blob(ctx, ell(-4, -28, 36, 24, s), '#7dd36a', s);
      blob(ctx, ell(30, -40, 18, 15, s + 3), '#7dd36a', s + 3);
      line(ctx, [[-20, -6], [-20, 0]], s + 7, 5); line(ctx, [[10, -6], [10, 0]], s + 8, 5);
      E(ctx, 34, -46, 5.5, s + 9, m); mouth(ctx, 40, -34, 7, s + 10, m.mood);
    },
    chomp(ctx, s, t, m) {
      blob(ctx, [[-40, -30], [-66, -20], [-76, -4], [-38, -10]], '#3fae4a', s + 1);
      blob(ctx, ell(-6, -36, 42, 34, s), '#3fae4a', s);
      blob(ctx, ell(-6, -30, 24, 20, s + 4, 12), '#c8f0a8', s + 4, 2.4);
      const jaw = m.mood === 'mad' ? 8 : 2 + Math.sin(t * 3) * 2;
      blob(ctx, rect(16, -84, 40, 24, s + 3), '#3fae4a', s + 3);               // upper jaw
      blob(ctx, rect(16, -60 + jaw, 36, 12, s + 5), '#3fae4a', s + 5);         // lower jaw
      for (let i = 0; i < 4; i++) blob(ctx, [[20 + i * 9, -60], [24 + i * 9, -54], [28 + i * 9, -60]], '#ffffff', s + 30 + i, 1.8, 0);
      E(ctx, 34, -76, 7, s + 9, m);
      line(ctx, [[-24, -4], [-24, 2]], s + 7, 6); line(ctx, [[12, -4], [12, 2]], s + 8, 6);
      for (let i = 0; i < 4; i++) blob(ctx, [[-36 + i * 13, -66], [-30 + i * 13, -82], [-24 + i * 13, -66]], '#1e5e28', s + 11 + i, 2.4);
    },
    // ----- Robo Rumble -----
    beepbot(ctx, s, t, m) {
      line(ctx, [[0, -76], [0, -90]], s + 1, 3);
      ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff4a4a' : '#ffd0d0'; ctx.beginPath(); ctx.arc(0, -92, 5, 0, 7); ctx.fill(); ctx.stroke();
      blob(ctx, rect(-22, -76, 44, 30, s + 2), '#b8cde0', s + 2);                     // head
      blob(ctx, rect(-14, -70, 28, 16, s + 3, 1), '#2b3a55', s + 3, 2.2, 0);          // screen
      if (m.dead) { line(ctx, [[-10, -66], [-4, -58]], s, 2); line(ctx, [[4, -66], [10, -58]], s, 2); }
      else { ctx.fillStyle = '#7fffd4'; ctx.fillRect(-8, -66, 5, 6); ctx.fillRect(4, -66, 5, 6); }
      blob(ctx, rect(-18, -46, 36, 34, s + 4), '#8fb4d9', s + 4);
      blob(ctx, rect(18, -40, 22, 9, s + 5), '#5a6f8a', s + 5);                        // blaster
      line(ctx, [[-10, -12], [-10, 0]], s + 6, 4); line(ctx, [[10, -12], [10, 0]], s + 7, 4);
    },
    zaptron(ctx, s, t, m) {
      blob(ctx, rect(-26, -54, 52, 44, s + 4), '#7f9ec2', s + 4);
      blob(ctx, rect(-18, -80, 36, 26, s + 2), '#b8cde0', s + 2);
      E(ctx, -6, -68, 5, s + 9, m); E(ctx, 8, -68, 5, s + 10, m);
      line(ctx, [[22, -50], [22, -94]], s + 1, 4);                                        // tesla coil
      for (let i = 0; i < 3; i++) blob(ctx, ell(22, -62 - i * 10, 9 - i, 4, s + 11 + i, 10), '#ffd23a', s + 11 + i, 2);
      if (Math.sin(t * 9) > 0.2) line(ctx, [[22, -98], [30, -104], [24, -108], [34, -114]], s + 20, 2.6);
      line(ctx, [[-14, -10], [-14, 0]], s + 6, 5); line(ctx, [[14, -10], [14, 0]], s + 7, 5);
    },
    mecha(ctx, s, t, m) {
      blob(ctx, rect(-34, -66, 64, 56, s + 4), '#6d8fb8', s + 4);
      blob(ctx, rect(-22, -98, 44, 32, s + 2), '#b8cde0', s + 2);
      blob(ctx, rect(-14, -92, 28, 16, s + 3, 1), '#2b3a55', s + 3, 2.2, 0);
      ctx.fillStyle = m.dead ? '#555' : '#ff4a4a'; ctx.fillRect(-10, -88, 20, 6);
      blob(ctx, rect(24, -84, 34, 16, s + 5), '#3d5f8a', s + 5);                         // shoulder laser
      blob(ctx, ell(60, -76, 5, 7, s + 6, 8), '#ff4a4a', s + 6, 2);
      blob(ctx, rect(-30, -14, 20, 14, s + 7), '#3d5f8a', s + 7); blob(ctx, rect(8, -14, 20, 14, s + 8), '#3d5f8a', s + 8);
      for (let i = 0; i < 3; i++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-20 + i * 14, -40, 3, 0, 7); ctx.fill(); }
    },
    // ----- Goo Gang -----
    blobby(ctx, s, t, m) {
      const w = Math.sin(t * 3) * 3;
      blob(ctx, [[-30, 0], [-32, -22], [-20 + w, -46], [0, -54], [20 - w, -46], [32, -22], [30, 0], [16, -4], [6, 4], [-8, -2]], '#b6e85a', s);
      E(ctx, -8, -30, 7, s + 9, m); E(ctx, 10, -30, 7, s + 10, m); mouth(ctx, 2, -16, 7, s + 11, m.mood);
      blob(ctx, [[18, -52], [24, -66], [30, -52]], '#ff7ab0', s + 12, 2.2);   // little heart-ish bow (healer)
      blob(ctx, [[30, -52], [36, -66], [24, -60]], '#ff7ab0', s + 13, 2.2);
    },
    snot(ctx, s, t, m) {
      blob(ctx, [[-30, 0], [-34, -26], [-16, -54], [10, -58], [30, -38], [34, -12], [24, 0]], '#9ed836', s);
      blob(ctx, [[-36, -16], [-50, -6], [-36, -2]], '#ff5a5a', s + 1, 2.4);    // rocket fin
      blob(ctx, [[-34, -36], [-50, -40], [-38, -26]], '#ff5a5a', s + 2, 2.4);
      E(ctx, 6, -38, 7, s + 9, m); E(ctx, 22, -34, 6, s + 10, m);
      blob(ctx, ell(28, -18, 5, 9, s + 3, 10), '#d8ff7a', s + 3, 2.2);          // drip
      mouth(ctx, 14, -18, 6, s + 11, m.mood);
    },
    gloop(ctx, s, t, m) {
      const w = Math.sin(t * 2.5) * 4;
      blob(ctx, [[-44, 0], [-48, -30], [-30 + w, -66], [0, -76], [30 - w, -66], [48, -30], [44, 0], [24, -6], [8, 4], [-12, -4], [-28, 2]], '#8fd14a', s);
      blob(ctx, [[-20, -76], [-24, -98], [-10, -86], [0, -102], [10, -86], [24, -98], [20, -76]], '#ffd23a', s + 1, 2.6);   // crown
      E(ctx, -12, -44, 9, s + 9, m); E(ctx, 14, -44, 9, s + 10, m); mouth(ctx, 2, -24, 10, s + 11, m.mood);
    },
    gloopjr(ctx, s, t, m) {
      blob(ctx, [[-16, 0], [-18, -16], [-6, -30], [8, -30], [18, -16], [16, 0]], '#a8e05a', s);
      E(ctx, -4, -16, 5, s + 9, m); E(ctx, 8, -16, 5, s + 10, m);
    },
    // ----- Flock Force -----
    flappy(ctx, s, t, m) {
      const flap = Math.sin(t * 14) * 10;
      blob(ctx, ell(-2, -34, 22, 20, s), '#ffe066', s);
      blob(ctx, [[-10, -38], [-30, -50 - flap], [-24, -30]], '#ffcf3a', s + 1, 2.6);     // wing
      blob(ctx, [[18, -40], [32, -36], [18, -32]], '#ff9a3c', s + 2, 2.4);                // beak
      blob(ctx, [[0, -54], [4, -62], [8, -54], [12, -60], [14, -52]], '#ff4a4a', s + 3, 2.2);   // comb
      E(ctx, 8, -42, 5, s + 9, m);
      line(ctx, [[-6, -14], [-8, 0]], s + 4, 3); line(ctx, [[4, -14], [6, 0]], s + 5, 3);
    },
    turkey(ctx, s, t, m) {
      for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.35; blob(ctx, [[-10, -34], [-10 + Math.cos(a) * 46, -34 + Math.sin(a) * 46], [-10 + Math.cos(a + 0.25) * 46, -34 + Math.sin(a + 0.25) * 46]], ['#ff5a2a', '#ffb000', '#ff7a2f', '#ffcf3a', '#e8453c'][i], s + 20 + i, 2.4); }
      blob(ctx, ell(0, -32, 24, 22, s), '#a0663a', s);
      blob(ctx, ell(20, -58, 12, 12, s + 3), '#c98b5a', s + 3);
      blob(ctx, [[30, -60], [42, -56], [30, -52]], '#ffb000', s + 2, 2.4);
      blob(ctx, rect(12, -66, 22, 8, s + 6, 1), '#4fb7ff', s + 6, 2.2);                // racing goggles
      E(ctx, 24, -62, 4, s + 9, m);
      line(ctx, [[-6, -12], [-8, 0]], s + 4, 3.4); line(ctx, [[6, -12], [8, 0]], s + 5, 3.4);
    },
    cluck(ctx, s, t, m) {
      const flap = Math.sin(t * 10) * 12;
      blob(ctx, [[-14, -50], [-50, -70 - flap], [-40, -40]], '#ffffff', s + 1, 2.8);
      blob(ctx, ell(0, -42, 32, 30, s), '#fffaf0', s);
      blob(ctx, [[24, -52], [44, -46], [24, -38]], '#ff9a3c', s + 2, 2.6);
      blob(ctx, [[-16, -70], [-20, -90], [24, -90], [20, -70]], '#2b3a55', s + 3, 2.6);   // captain hat
      blob(ctx, rect(-24, -74, 52, 8, s + 4, 1), '#2b3a55', s + 4, 2.4);
      star(ctx, 2, -82, 6);
      E(ctx, 14, -54, 6, s + 9, m);
      line(ctx, [[-8, -14], [-10, 0]], s + 5, 3.6); line(ctx, [[8, -14], [10, 0]], s + 6, 3.6);
    },
    // ----- more brawlers -----
    drillbot(ctx, s, t, m) {
      blob(ctx, rect(-26, -12, 46, 12, s + 7), '#5a6f8a', s + 7);                         // treads
      for (let i = 0; i < 4; i++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-20 + i * 12, -6, 2.5, 0, 7); ctx.fill(); }
      blob(ctx, rect(-22, -46, 38, 34, s + 4), '#9fb8d6', s + 4);
      E(ctx, -6, -32, 5, s + 9, m); E(ctx, 6, -32, 5, s + 10, m);
      const spin = Math.floor(t * 20) % 2;
      blob(ctx, [[16, -42], [44, -30], [16, -18]], '#c0c6d0', s + 5, 3);                  // drill
      line(ctx, [[22, spin ? -38 : -36], [30, spin ? -24 : -26]], s + 6, 2); line(ctx, [[30, spin ? -35 : -33], [36, spin ? -27 : -29]], s + 8, 2);
    },
    sticky(ctx, s, t, m) {
      const w = Math.sin(t * 2) * 2;
      blob(ctx, [[-32, 0], [-34, -24], [-18 + w, -48], [4, -54], [24 - w, -44], [34, -20], [32, 0], [20, 6], [8, -2], [-6, 6], [-20, -2]], '#ffc94a', s);
      blob(ctx, ell(-20, 6, 4, 6, s + 1, 8), '#ffd877', s + 1, 2); blob(ctx, ell(18, 8, 4, 7, s + 2, 8), '#ffd877', s + 2, 2);   // drips
      E(ctx, -8, -30, 6, s + 9, m); E(ctx, 10, -30, 6, s + 10, m); mouth(ctx, 2, -16, 7, s + 11, m.mood);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-16, -40, 5, 3, -0.6, 0, 7); ctx.fill();
    },
    boo(ctx, s, t, m) {
      const fl = Math.sin(t * 3) * 4;
      ctx.translate(0, -8 + fl); ctx.globalAlpha *= 0.88;
      const pts = [[-24, -10], [-26, -40], [-12, -60], [8, -62], [24, -46], [26, -10]];
      for (let i = 0; i < 5; i++) pts.push([26 - i * 12.5, i % 2 ? -18 : -6]);
      blob(ctx, pts, '#ffffff', s);
      E(ctx, -6, -40, 6, s + 9, m); E(ctx, 12, -40, 6, s + 10, m);
      blob(ctx, ell(4, -26, 5, 6, s + 11, 10), INK, s + 11, 1.5, 0);
    },
    ptero(ctx, s, t, m) {
      const flap = Math.sin(t * 9) * 14;
      blob(ctx, [[-6, -40], [-52, -56 - flap], [-30, -30]], '#57b8a8', s + 1, 2.8);         // wing
      blob(ctx, ell(-4, -36, 22, 13, s), '#6fd0bf', s);
      blob(ctx, ell(20, -46, 11, 10, s + 3), '#6fd0bf', s + 3);
      blob(ctx, [[28, -50], [56, -44], [28, -40]], '#ffcf3a', s + 2, 2.4);                  // long beak
      blob(ctx, [[14, -54], [4, -70], [20, -56]], '#ff7a2f', s + 4, 2.2);                   // crest
      E(ctx, 22, -48, 4.5, s + 9, m);
      line(ctx, [[-8, -24], [-10, -10]], s + 5, 3); line(ctx, [[4, -24], [6, -10]], s + 6, 3);
    },
    goose(ctx, s, t, m) {
      blob(ctx, ell(-6, -24, 26, 18, s), '#ffffff', s);
      blob(ctx, [[-30, -28], [-44, -36], [-30, -18]], '#ffffff', s + 1, 2.6);               // tail
      const neck = Math.sin(t * 3) * 3;
      blob(ctx, [[8, -34], [14 + neck, -66], [22 + neck, -66], [20, -30]], '#ffffff', s + 2, 3);   // neck
      blob(ctx, ell(20 + neck, -70, 10, 9, s + 3), '#ffffff', s + 3);
      blob(ctx, [[28 + neck, -72], [42 + neck, -68], [28 + neck, -64]], '#ff8a2a', s + 4, 2.4);
      E(ctx, 22 + neck, -73, 4, s + 9, { ...m, mood: 'mad' });
      line(ctx, [[-10, -8], [-12, 0]], s + 5, 3.4); line(ctx, [[2, -8], [4, 0]], s + 6, 3.4);
    },
    mummy(ctx, s, t, m) {
      blob(ctx, rect(-20, -76, 40, 30, s + 2), '#efe3c4', s + 2);                          // head
      blob(ctx, rect(-22, -48, 44, 38, s + 4), '#efe3c4', s + 4);                          // body
      for (let i = 0; i < 6; i++) line(ctx, [[-22, -70 + i * 11], [22, -64 + i * 11]], s + 10 + i, 1.6);   // wraps
      blob(ctx, [[20, -30], [36, -26 + Math.sin(t * 4) * 4], [20, -24]], '#efe3c4', s + 7, 2);   // loose bandage
      E(ctx, 6, -62, 5.5, s + 9, m);
      ctx.fillStyle = INK; ctx.fillRect(-12, -64, 10, 3);
      line(ctx, [[-10, -10], [-10, 0]], s + 5, 4.5); line(ctx, [[8, -10], [8, 0]], s + 6, 4.5);
    },
    fangs(ctx, s, t, m) {
      const sw = Math.sin(t * 2.5) * 4;
      blob(ctx, [[-14, -70], [-46 - sw, -10], [-20, -18], [-2, -6], [16, -18], [40 + sw, -10], [14, -70]], '#5a2a8a', s + 1, 3);   // cape
      blob(ctx, rect(-16, -54, 32, 44, s + 4), '#2b2b3a', s + 4);                          // suit
      blob(ctx, [[-8, -54], [0, -40], [8, -54]], '#ffffff', s + 5, 2);                      // shirt
      blob(ctx, ell(0, -70, 17, 18, s + 2), '#e8e0f5', s + 2);                             // pale face
      blob(ctx, [[-17, -76], [-10, -92], [0, -82], [10, -92], [17, -76], [0, -84]], '#2b2b3a', s + 3, 2.4);   // slick hair
      E(ctx, -6, -72, 4.5, s + 9, { ...m, mood: m.dead ? m.mood : 'mad' }); E(ctx, 8, -72, 4.5, s + 10, { ...m, mood: m.dead ? m.mood : 'mad' });
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
      for (const fx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(fx - 2, -62); ctx.lineTo(fx, -56); ctx.lineTo(fx + 2, -62); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      line(ctx, [[-8, -10], [-8, 0]], s + 6, 4); line(ctx, [[8, -10], [8, 0]], s + 7, 4);
    },
    decoy(ctx, s, t, m) {
      blob(ctx, rect(-26, -56, 52, 56, s), '#d9a066', s);
      line(ctx, [[-26, -40], [26, -40]], s + 1, 2);
      eye(ctx, -8, -24, 5, s + 2, { dead: m.dead }); eye(ctx, 10, -24, 5, s + 3, { dead: m.dead }); mouth(ctx, 2, -12, 8, s + 4, 'grin');
    },
  };

  // starburst with a comic sound word ("POW!")
  function burst(ctx, x, y, r, word, t, color = '#ffe14a') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 7) * 0.08);
    ctx.beginPath();
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, rr = i % 2 ? r * 0.62 : r * (0.95 + noise(i, 3) * 0.15); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.75); }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = `${Math.round(r * 0.55)}px Bangers, "Comic Sans MS", cursive`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(word, 0, 2); ctx.fillStyle = '#ff3d3d'; ctx.fillText(word, 0, 2);
    ctx.restore();
  }
  return { draw, burst, star, blob, ell, rect, line, noise };
})();
