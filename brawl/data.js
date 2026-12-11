// DOODLE BRAWL! — game data: families, units, commanders, tactics, rules
'use strict';

// ---------- Rules ----------
const RULES = {
  lives: 3,            // hearts per player; a lost round always costs exactly 1
  actions: 3,          // actions per round
  comebackBonus: 1,    // the loser of the last round gets +1 action
  maxFront: 4,         // front row slots
  maxBack: 3,          // back row slots
  slotsAt: round => Math.min(7, 2 + round),   // army size: 3 in round 1, +1 per round, max 7
  shopSize: 4,
  freeRerolls: 1,
  battleTime: 45,      // seconds; when time runs out the side with more HP % left wins
  tierAt: round => (round >= 4 ? 3 : round >= 2 ? 2 : 1),   // tier-2 units from round 2, tier-3 from round 4
  levelMul: [0, 1, 1.7, 2.6],                // ★, ★★, ★★★
  hpScale: 2.4,        // all HP ×2.4 so battles last long enough to watch
  statScale: 10,       // all stats ×10 so squad members still have readable whole numbers
  // brawlers are recruited in squads: small & weak (tier 1) come in 10s, bigger & stronger in 5s (tier 2) or 3s (tier 3)
  squad: { 1: 10, 2: 5, 3: 3 },
  squadPower: { 1: 1, 2: 1, 3: 1 },   // total strength of a squad compared with the old single brawler (tuned by simulation)
  counter: 1.4,        // melee > ranged > flyer > melee
};

// ---------- Families ----------
// bonus(n, unit) is applied at battle start; n = how many units of that family are on your side
const FAMILIES = {
  dino:  { name: 'Dino Dudes',  icon: '🦖', color: '#5cc95a', dark: '#2e7d32', text: '2: +20% HP · 3+: +40% HP' },
  robo:  { name: 'Robo Rumble', icon: '🤖', color: '#8fb4d9', dark: '#3d5f8a', text: '2: +20% attack · 3+: +40% attack' },
  goo:   { name: 'Goo Gang',    icon: '🟢', color: '#b6e85a', dark: '#5f8f12', text: '2: team heals 2.5%/s · 3+: 4.5%/s' },
  flock: { name: 'Flock Force', icon: '🐔', color: '#ffcf3a', dark: '#c98a00', text: '2: +15% speed · 3+: +30% speed' },
};

// ---------- Units ----------
// cls: melee | ranged | flyer (for the counter triangle); tank units have taunt (enemies must hit them first)
// spd = attacks per second; abilities get much stronger at ★★★
const UNITS = {
  // Tier 1
  tinyrex:  { name: 'Tiny Rex',     fam: 'dino',  tier: 1, cls: 'melee',  role: 'Tank',   hp: 60, atk: 6,  spd: 0.8, taunt: true,
              ab: 'Taunt: enemies must hit it first.', ab3: '★★★ Takes 25% less damage.' },
  beepbot:  { name: 'Beep Bot',     fam: 'robo',  tier: 1, cls: 'ranged', role: 'Shooter', hp: 34, atk: 8, spd: 1.0,
              ab: 'Shoots from the back row.', ab3: '★★★ Double shot: every attack hits twice.' },
  blobby:   { name: 'Blobby',       fam: 'goo',   tier: 1, cls: 'ranged', role: 'Healer', hp: 34, atk: 3,  spd: 0.8, healer: true,
              ab: 'Heals the most hurt ally.', ab3: '★★★ Heals two allies at once.' },
  flappy:   { name: 'Flappy',       fam: 'flock', tier: 1, cls: 'flyer',  role: 'Flyer',  hp: 28, atk: 5,  spd: 1.1,
              ab: 'Flies over the front row to peck the back row.', ab3: '★★★ Dodges 30% of attacks.' },
  // Tier 2
  spikey:   { name: 'Spike-o-saur', fam: 'dino',  tier: 2, cls: 'melee',  role: 'Bruiser', hp: 72, atk: 9, spd: 0.8,
              ab: 'Spikes: attackers take 25% of the damage back.', ab3: '★★★ Spikes reflect 50%.' },
  zaptron:  { name: 'Zap-Tron',     fam: 'robo',  tier: 2, cls: 'ranged', role: 'Zapper', hp: 44, atk: 10, spd: 0.9,
              ab: 'Chain zap: also hits 1 nearby enemy for half.', ab3: '★★★ Chains to 2 more enemies.' },
  snot:     { name: 'Snot Rocket',  fam: 'goo',   tier: 2, cls: 'ranged', role: 'Slower', hp: 40, atk: 8,  spd: 0.8,
              ab: 'Gross! Slows the target by 35% for 2s.', ab3: '★★★ Splats the whole enemy row.' },
  turkey:   { name: 'Turbo Turkey', fam: 'flock', tier: 2, cls: 'melee',  role: 'Charger', hp: 50, atk: 10, spd: 1.0,
              ab: 'Charge: first hit does triple damage.', ab3: '★★★ First hit also stuns for 1.5s.' },
  // Tier 3
  chomp:    { name: 'Mega Chomp',   fam: 'dino',  tier: 3, cls: 'melee',  role: 'Big Tank', hp: 130, atk: 14, spd: 0.7, taunt: true,
              ab: 'Taunt + heals 3% HP every second.', ab3: '★★★ Heals 6% every second.' },
  mecha:    { name: 'Mecha Max',    fam: 'robo',  tier: 3, cls: 'ranged', role: 'Laser',  hp: 78, atk: 13, spd: 0.6,
              ab: 'Laser beam hits a whole enemy row.', ab3: '★★★ Laser hits EVERY enemy.' },
  gloop:    { name: 'King Gloop',   fam: 'goo',   tier: 3, cls: 'melee',  role: 'Splitter', hp: 110, atk: 10, spd: 0.7,
              ab: 'When defeated, splits into 2 Gloop Jrs.', ab3: '★★★ Splits into 3 Gloop Jrs.' },
  cluck:    { name: 'Captain Cluck', fam: 'flock', tier: 3, cls: 'flyer', role: 'Bomber', hp: 75, atk: 12, spd: 1.0,
              ab: 'Every 3rd attack drops eggs on the whole back row.', ab3: '★★★ Eggs every 2nd attack.' },
};
const squadSize = id => (UNITS[id] ? RULES.squad[UNITS[id].tier] : 1);
// spawned units (not in the shop)
const EXTRA_UNITS = {
  gloopjr: { name: 'Gloop Jr', fam: 'goo', tier: 0, cls: 'melee', role: 'Mini', hp: 38, atk: 4, spd: 0.9, ab: 'A tiny angry goo.' },
  decoy:   { name: 'Cardboard Decoy', fam: null, tier: 0, cls: 'melee', role: 'Decoy', hp: 40, atk: 0, spd: 0, taunt: true, ab: 'Taunt. It is just cardboard.' },
};
const ALL_UNITS = Object.assign({}, UNITS, EXTRA_UNITS);

// ---------- Commanders (each player is dealt one at random) ----------
const COMMANDERS = [
  { id: 'pickles', name: 'General Pickles',   face: '🥒', text: 'Front-row units get +20% HP.' },
  { id: 'noodle',  name: 'Professor Noodle',  face: '🍜', text: 'Your first upgrade each round is free.' },
  { id: 'lucky',   name: 'Lucky Lou',         face: '🍀', text: 'Shop shows 5 critters and you get +1 free reroll.' },
  { id: 'meatball', name: 'Mayor Meatball',   face: '🍝', text: '+1 army slot every round.' },
  { id: 'fizz',    name: 'Dr. Fizz',          face: '🧪', text: 'Gets a random free tactic every battle.' },
  { id: 'granny',  name: 'Granny Thunder',    face: '👵', text: 'At 10 seconds into a battle, heals all allies 25%.' },
  { id: 'bounce',  name: 'Baron Von Bounce',  face: '🎈', text: 'Your first unit to fall bounces back with 50% HP.' },
  { id: 'kaboom',  name: 'Coach Kaboom',      face: '💥', text: 'All your units attack 15% faster.' },
  { id: 'sparkle', name: 'Princess Sparkle',  face: '✨', text: 'Units unlock their ★★★ power at ★★.' },
  { id: 'snooze',  name: 'Sir Snooze',        face: '😴', text: 'Enemies start every battle asleep for 2 seconds.' },
  { id: 'muscles', name: 'Ms. Muscles',       face: '💪', text: 'All your units get +15% attack.' },
  { id: 'gizmo',   name: 'The Great Gizmo',   face: '🎩', text: '+1 extra action every 3rd round.' },
];

// ---------- Tactic cards (last for one battle) ----------
const TACTICS = [
  { id: 'rally',  name: 'Rally Cry!',      icon: '📣', text: 'All your units +30% attack.' },
  { id: 'shield', name: 'Pillow Fort',     icon: '🛡️', text: 'Front-row units get a shield worth 50% of their HP.' },
  { id: 'juice',  name: 'Juice Box Rush',  icon: '🧃', text: 'All your units +35% speed.' },
  { id: 'strike', name: 'Pencil Strike',   icon: '✏️', text: 'At the start, 3 random enemies take big damage.' },
  { id: 'picnic', name: 'Snack Attack',    icon: '🍪', text: 'All your units heal 3% HP every second.' },
  { id: 'decoy',  name: 'Cardboard Decoy', icon: '📦', text: 'A cardboard decoy with taunt joins your front row.' },
];

// ---------- Comic flavor ----------
const SFX_WORDS = ['POW!', 'BONK!', 'WHAM!', 'ZAP!', 'SPLAT!', 'BOOM!', 'THWACK!', 'KA-POW!', 'BAM!', 'ZONK!'];
const ROUND_CAPTIONS = ['Meanwhile, on the playground…', 'Later that day…', 'Things got SERIOUS…', 'Meanwhile, at snack time…',
  'Suddenly…', 'The very next panel…', 'And then, out of nowhere…', 'It was the BIGGEST battle yet…'];
