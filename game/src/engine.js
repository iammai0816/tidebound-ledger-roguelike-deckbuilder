// Run state and combat rules. Pure logic: the UI renders state and calls
// these functions; every mutation returns log lines for the battle log.
import { CARDS, ENEMIES, RELICS, REWARD_POOL, STARTER_DECK } from './data.js';

let uid = 1;
export const makeCard = (id, upgraded = false) => ({ uid: uid++, id, upgraded });
export const cardDef = (c) => CARDS[c.id];
export const cardText = (c) => (c.upgraded ? CARDS[c.id].up : CARDS[c.id].text);
export const cardName = (c) => CARDS[c.id].name + (c.upgraded ? '+' : '');

export function newRun(rng, seed) {
  return {
    seed, rng, screen: 'title',
    hp: 72, maxHp: 72, gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], floor: 0, nodeId: null, map: buildMap(rng),
    combat: null, reward: null, shop: null, event: null, log: [],
    stats: { slain: 0, cardsPlayed: 0, turns: 0 },
  };
}

// A branching chart: 8 floors, 3 lanes, edges that only move forward,
// ending at the Admiral. Node kinds are dealt so every route mixes fights
// with rest, shops and events.
export function buildMap(rng) {
  const floors = 8, lanes = 3, nodes = [], edges = [];
  const kinds = ['battle','battle','battle','elite','rest','shop','event','battle'];
  for (let f = 0; f < floors; f++) {
    for (let l = 0; l < lanes; l++) {
      if (f === floors - 1 && l !== 1) continue; // the Admiral waits alone
      let kind;
      if (f === floors - 1) kind = 'boss';
      else if (f === 0) kind = 'battle';
      else if (f === floors - 2) kind = l === 1 ? 'rest' : rng.pick(['battle','elite','shop']);
      else kind = rng.pick(kinds);
      nodes.push({ id: `${f}-${l}`, floor: f, lane: l, kind, done: false });
    }
  }
  for (let f = 0; f < floors - 1; f++) {
    for (let l = 0; l < lanes; l++) {
      const targets = [l - 1, l, l + 1].filter((x) => x >= 0 && x < lanes
        && nodes.some((n) => n.id === `${f + 1}-${x}`));
      // every node reaches at least its own lane; diagonals are charted odds
      for (const t of targets) if (t === l || !targets.includes(l) || rng.next() < 0.55) edges.push([`${f}-${l}`, `${f + 1}-${t}`]);
    }
    // guarantee each next-floor node is reachable from somewhere
    for (const n of nodes.filter((x) => x.floor === f + 1)) {
      if (!edges.some(([, b]) => b === n.id)) edges.push([`${f}-${n.lane}`, n.id]);
    }
  }
  return { nodes, edges, floors, lanes };
}
export const nodeById = (run, id) => run.map.nodes.find((n) => n.id === id);
export function reachableNodes(run) {
  if (!run.nodeId) return run.map.nodes.filter((n) => n.floor === 0);
  return run.map.edges.filter(([a]) => a === run.nodeId).map(([, b]) => nodeById(run, b));
}

function spawnEnemy(rng, id, floor, elite = false) {
  const d = ENEMIES[id];
  const hp = Math.round(rng.int(d.hp[0], d.hp[1]) * (0.86 + floor * 0.045) * (elite ? 1.25 : 1));
  return { uid: uid++, id, name: (elite ? 'Elite ' : '') + d.name, icon: d.icon, art: d.art,
           hp, maxHp: hp, block: 0, strength: elite ? 2 : 0, weak: 0, vuln: 0, rot: 0,
           pattern: d.pattern, step: rng.int(0, d.pattern.length - 1), boss: !!d.boss, elite };
}
export function encounterFor(rng, node) {
  const f = node.floor;
  if (node.kind === 'boss') return [spawnEnemy(rng, 'admiral', f), spawnEnemy(rng, 'gull', f)];
  if (node.kind === 'elite') return [spawnEnemy(rng, rng.pick(['barnacle','siren','wreck']), f, true)];
  const pool = f < 2 ? ['crab','gull','eel'] : ['crab','gull','eel','barnacle','siren'];
  const count = f < 3 ? rng.int(1, 2) : rng.int(2, 3);
  return Array.from({ length: count }, () => spawnEnemy(rng, rng.pick(pool), f));
}
export const intentOf = (e) => e.pattern[e.step % e.pattern.length];
export function intentLabel(e) {
  const [kind, a, b] = intentOf(e);
  if (kind === 'atk') {
    let dmg = a + e.strength;
    if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
    return { icon: '⚔️', text: b > 1 ? `${dmg}×${b}` : `${dmg}`, kind };
  }
  return { def: { icon:'🛡️', text:`Block ${a}`, kind }, buff: { icon:'⬆️', text:`+${a} Str`, kind },
           debuff: { icon:'💧', text:'Curse', kind }, rot: { icon:'☠️', text:`Rot ${a}`, kind } }[kind];
}

export function startCombat(run, node) {
  const rng = run.rng;
  const drawPile = rng.shuffle(run.deck.map((c) => ({ ...c })));
  run.combat = {
    node, enemies: encounterFor(rng, node), turn: 0,
    energy: 3, maxEnergy: 3, block: 0, blockNext: 0,
    drawPile, hand: [], discard: [], exhaust: [],
    powers: { block: 0, storm: 0, ledger: 0 }, playedThisTurn: 0, over: false,
  };
  if (run.relics.includes('compass')) run.combat.block += 6;
  if (run.relics.includes('quill')) run.combat.energy += 1;
  beginTurn(run, true);
  run.screen = 'combat';
}
export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard); c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}
function beginTurn(run, first = false) {
  const c = run.combat;
  c.turn++; run.stats.turns++;
  c.block = first ? c.block : 0;
  if (c.blockNext) { c.block += c.blockNext; c.blockNext = 0; }
  c.energy = c.maxEnergy + (first && run.relics.includes('quill') ? 1 : 0);
  c.playedThisTurn = 0;
  if (c.powers.block) c.block += c.powers.block;
  if (c.powers.storm) {
    const alive = c.enemies.filter((e) => e.hp > 0);
    if (alive.length) damageEnemy(run, run.rng.pick(alive), c.powers.storm, 'Storm Glass');
  }
  drawCards(run, 5 + (first && run.relics.includes('lantern') ? 1 : 0));
}
export function damageEnemy(run, e, amount, source = '') {
  if (e.hp <= 0) return 0;
  let dmg = amount;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp = Math.max(0, e.hp - dmg);
  run.log.unshift(`${source || 'You'} hit ${e.name} for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (e.hp === 0) { run.stats.slain++; run.log.unshift(`${e.name} sinks beneath the tide!`); }
  return dmg;
}
export function damagePlayer(run, amount, source) {
  const c = run.combat;
  const blocked = Math.min(c.block, amount);
  c.block -= blocked;
  const dmg = amount - blocked;
  run.hp = Math.max(0, run.hp - dmg);
  run.log.unshift(`${source} hits you for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
  return dmg;
}
export function canPlay(run, card) {
  const c = run.combat, d = cardDef(card);
  return c && !c.over && !d.unplayable && d.cost <= c.energy;
}
export function playCard(run, card, targetUid) {
  const c = run.combat, d = cardDef(card);
  if (!canPlay(run, card)) return false;
  const target = c.enemies.find((e) => e.uid === targetUid && e.hp > 0)
    || c.enemies.find((e) => e.hp > 0);
  c.energy -= d.cost;
  c.hand = c.hand.filter((x) => x.uid !== card.uid);
  run.stats.cardsPlayed++; c.playedThisTurn++;
  const fx = card.upgraded ? d.upFx : d.fx;
  let exhaust = !!d.exhaust;
  for (const [op, v] of fx) {
    if (op === 'dmg' && target) damageEnemy(run, target, v, d.name);
    else if (op === 'dmgAll') c.enemies.filter((e) => e.hp > 0).forEach((e) => damageEnemy(run, e, v, d.name));
    else if (op === 'block') c.block += v;
    else if (op === 'blockNext') c.blockNext += v;
    else if (op === 'draw') drawCards(run, v);
    else if (op === 'heal') run.hp = Math.min(run.maxHp, run.hp + v);
    else if (op === 'energy') c.energy += v;
    else if (op === 'self') damagePlayer(run, v, d.name);
    else if (op === 'rot' && target) target.rot += v;
    else if (op === 'rotAll') c.enemies.forEach((e) => { if (e.hp > 0) e.rot += v; });
    else if (op === 'vuln' && target) target.vuln += v;
    else if (op === 'vulnAll') c.enemies.forEach((e) => { if (e.hp > 0) e.vuln += v; });
    else if (op === 'weakAll') c.enemies.forEach((e) => { if (e.hp > 0) e.weak += v; });
    else if (op === 'powerBlock') c.powers.block += v;
    else if (op === 'powerStorm') c.powers.storm += v;
    else if (op === 'powerLedger') c.powers.ledger += v;
    else if (op === 'exhaust') exhaust = true;
  }
  if (c.powers.ledger && c.playedThisTurn % 3 === 0) drawCards(run, c.powers.ledger);
  (exhaust ? c.exhaust : c.discard).push(card);
  run.log.unshift(`You play ${cardName(card)}.`);
  checkCombatEnd(run);
  return true;
}
export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand); c.hand = [];
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.rot > 0) { e.hp = Math.max(0, e.hp - e.rot); run.log.unshift(`Rot eats ${e.name} for ${e.rot}.`); e.rot--; if (e.hp === 0) { run.stats.slain++; continue; } }
    const [kind, a, b] = intentOf(e);
    e.block = 0;
    if (kind === 'atk') {
      let dmg = a + e.strength;
      if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
      for (let i = 0; i < (b || 1); i++) damagePlayer(run, dmg, e.name);
    } else if (kind === 'def') { e.block += a; run.log.unshift(`${e.name} braces behind ${a} Block.`); }
    else if (kind === 'buff') { e.strength += a; run.log.unshift(`${e.name} gathers strength (+${a}).`); }
    else if (kind === 'debuff') { c.discard.push(makeCard('curse')); run.log.unshift(`${e.name} soaks a page of your ledger (curse added).`); }
    else if (kind === 'rot') { damagePlayer(run, a, `${e.name}'s rot`); }
    e.step++;
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
    if (run.hp <= 0) break;
  }
  if (run.hp <= 0) { c.over = true; run.screen = 'lost'; return; }
  checkCombatEnd(run);
  if (!c.over) beginTurn(run);
}
export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return false;
  if (c.enemies.every((e) => e.hp <= 0)) {
    c.over = true;
    const node = c.node;
    node.done = true;
    let gold = run.rng.int(14, 26) + node.floor * 3 + (node.kind === 'elite' ? 35 : 0) + (node.kind === 'boss' ? 100 : 0);
    if (run.relics.includes('coin')) gold = Math.round(gold * 1.25);
    run.gold += gold;
    if (run.relics.includes('shell')) run.hp = Math.min(run.maxHp, run.hp + 3);
    const choices = run.rng.sample(REWARD_POOL, 3).map((id) => makeCard(id));
    run.reward = { gold, choices, relic: node.kind === 'elite' || node.kind === 'boss' ? offerRelic(run) : null, boss: node.kind === 'boss' };
    run.screen = node.kind === 'boss' ? 'won' : 'reward';
    return true;
  }
  return false;
}
export function offerRelic(run) {
  const left = RELICS.filter((r) => !run.relics.includes(r.id));
  return left.length ? run.rng.pick(left) : null;
}
export function gainRelic(run, relic) {
  if (!relic || run.relics.includes(relic.id)) return;
  run.relics.push(relic.id);
  if (relic.id === 'anchor') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
}
export function makeShop(run) {
  const cards = run.rng.sample(REWARD_POOL, 5).map((id) => ({ card: makeCard(id), price: run.rng.int(45, 95), sold: false }));
  return { cards, relic: offerRelic(run), relicPrice: 150, relicSold: false, removePrice: 75, removed: false };
}
