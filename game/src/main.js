// Boot, input and screen flow. Clicks are delegated from render.js output;
// keyboard mirrors the mouse (1-9 pick a card, E ends the turn, D = deck).
import { EVENTS } from './data.js';
import { endTurn, gainRelic, makeCard, makeShop, newRun, nodeById, offerRelic, playCard, reachableNodes, startCombat } from './engine.js';
import { makeRng, seedFromUrl } from './rng.js';
import { render } from './render.js';
import { sfx, wakeAudio } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
let run, ui = { selected: null, showDeck: false };

function freshRun(seed) {
  run = newRun(makeRng(seed), seed);
  ui = { selected: null, showDeck: false };
}
function draw() {
  app.innerHTML = render(run, ui);
  status.textContent = `${run.screen}, HP ${run.hp} of ${run.maxHp}, gold ${run.gold}, floor ${run.floor + 1}.`;
}
function toMap() { run.screen = 'map'; ui.selected = null; draw(); }

function enterNode(node) {
  run.nodeId = node.id;
  run.floor = node.floor;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    startCombat(run, node);
  } else if (node.kind === 'shop') { node.done = true; run.shop = makeShop(run); run.screen = 'shop'; }
  else if (node.kind === 'rest') { node.done = true; run.screen = 'rest'; }
  else if (node.kind === 'event') { node.done = true; run.event = run.rng.pick(EVENTS); run.screen = 'event'; }
  draw();
}
function afterReward(card) {
  if (card) run.deck.push(card);
  if (run.reward.relic) gainRelic(run, run.reward.relic);
  run.reward = null;
  toMap();
}
function resolveEvent(choice) {
  const rng = run.rng;
  if (choice.do === 'relic') { run.gold -= choice.need; gainRelic(run, offerRelic(run)); }
  else if (choice.do === 'brine') { run.hp = Math.min(run.maxHp, run.hp + 14); run.deck.push(makeCard('curse')); }
  else if (choice.do === 'upgrade') { const c = rng.pick(run.deck.filter((x) => !x.upgraded)); if (c) c.upgraded = true; }
  else if (choice.do === 'strongbox') { run.gold += 70; run.deck.push(makeCard('curse')); sfx.coin(); }
  else if (choice.do === 'ferry') {
    const i = rng.int(0, run.deck.length - 1); run.deck.splice(i, 1);
    run.hp = Math.min(run.maxHp, run.hp + 10);
  } else if (choice.do === 'swim') { run.hp = Math.max(1, run.hp - 8); run.gold += 40; }
  toMap();
}
function tryPlay(card, targetUid) {
  const before = run.hp;
  if (playCard(run, card, targetUid)) {
    ui.selected = null;
    if (run.hp < before) sfx.hurt(); else sfx.card();
    if (run.screen === 'reward') sfx.coin();
    if (run.screen === 'won') sfx.win();
  }
  draw();
}

app.addEventListener('click', (ev) => {
  wakeAudio();
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const a = el.dataset.action;
  if (a === 'start') { run.screen = 'map'; draw(); }
  else if (a === 'restart') { freshRun(Math.floor(Math.random() * 1e9)); draw(); }
  else if (a === 'deck') { ui.showDeck = true; draw(); }
  else if (a === 'closedeck') { ui.showDeck = false; draw(); }
  else if (a === 'node') {
    const node = nodeById(run, el.dataset.id);
    if (reachableNodes(run).includes(node)) enterNode(node);
  } else if (a === 'card') {
    const card = run.combat.hand.find((c) => c.uid === Number(el.dataset.uid));
    if (!card) return;
    const needsTarget = card.id && ['harpoon','riposte','undertow','gaff','brine','riptide'].includes(card.id);
    if (needsTarget && run.combat.enemies.filter((e) => e.hp > 0).length > 1) {
      ui.selected = ui.selected === card.uid ? null : card.uid;
      draw();
    } else tryPlay(card);
  } else if (a === 'enemy') {
    if (ui.selected) {
      const card = run.combat.hand.find((c) => c.uid === ui.selected);
      if (card) tryPlay(card, Number(el.dataset.uid));
    }
  } else if (a === 'endturn') {
    const before = run.hp;
    endTurn(run); ui.selected = null;
    if (run.screen === 'lost') sfx.lose(); else if (run.hp < before) sfx.hurt(); else sfx.turn();
    if (run.screen === 'reward') sfx.coin();
    draw();
  } else if (a === 'reward') {
    afterReward(run.reward.choices.find((c) => c.uid === Number(el.dataset.uid)));
  } else if (a === 'skipreward') afterReward(null);
  else if (a === 'buy') {
    const slot = run.shop.cards.find((x) => x.card.uid === Number(el.dataset.uid));
    if (slot && !slot.sold && run.gold >= slot.price) {
      run.gold -= slot.price; slot.sold = true; run.deck.push(slot.card); sfx.coin();
    }
    draw();
  } else if (a === 'buyrelic') {
    if (run.gold >= run.shop.relicPrice && !run.shop.relicSold) {
      run.gold -= run.shop.relicPrice; run.shop.relicSold = true; gainRelic(run, run.shop.relic); sfx.coin();
    }
    draw();
  } else if (a === 'removecard') {
    if (run.gold >= run.shop.removePrice && !run.shop.removed && run.deck.length > 5) {
      run.gold -= run.shop.removePrice; run.shop.removed = true;
      run.deck.splice(run.rng.int(0, run.deck.length - 1), 1);
    }
    draw();
  } else if (a === 'leaveshop') toMap();
  else if (a === 'restheal') { run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3)); toMap(); }
  else if (a === 'restupgrade') {
    const c = run.rng.pick(run.deck.filter((x) => !x.upgraded));
    if (c) c.upgraded = true;
    toMap();
  } else if (a === 'event') resolveEvent(run.event.choices[Number(el.dataset.i)]);
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'd' || ev.key === 'D') { ui.showDeck = !ui.showDeck; draw(); return; }
  if (run.screen !== 'combat' || ui.showDeck) return;
  if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
    ev.preventDefault();
    endTurn(run); ui.selected = null; draw();
  } else if (/^[1-9]$/.test(ev.key)) {
    const card = run.combat.hand[Number(ev.key) - 1];
    if (card) app.querySelector(`[data-action="card"][data-uid="${card.uid}"]`)?.click();
  }
});

// Screenshot scenes (?shot=...): deterministic, rich mid-run states rendered
// by the game's own code, exactly as a player would reach them.
function shotScene(name) {
  freshRun(20261213);
  run.hp = 54; run.gold = 187;
  run.relics = ['compass', 'lantern', 'coin'];
  run.deck.push(makeCard('broadside'), makeCard('undertow', true), makeCard('moonrite'), makeCard('riptide'), makeCard('inkcloud'));
  if (name === 'map') {
    run.nodeId = '2-1'; run.floor = 2;
    run.map.nodes.forEach((n) => { if (n.floor < 2) n.done = true; });
    nodeById(run, '2-1').done = true;
    run.screen = 'map';
  } else if (name === 'reward') {
    run.floor = 3;
    run.reward = { gold: 42, relic: { id:'quill', icon:'🪶', name:'Gull Quill', text:'Start each combat with 1 extra Energy.' },
      choices: [makeCard('kraken'), makeCard('stormrite'), makeCard('lighthouse', true)], boss: false };
    run.screen = 'reward';
  } else {
    const boss = name === 'boss';
    const node = { id: boss ? '7-1' : '3-1', floor: boss ? 7 : 3, lane: 1, kind: boss ? 'boss' : 'elite', done: false };
    run.floor = node.floor;
    startCombat(run, node);
    // a believable mid-fight hand and board for the cover shot
    run.combat.hand = [makeCard('broadside'), makeCard('undertow', true), makeCard('bulwark'),
                       makeCard('riptide'), makeCard('moonrite')];
    run.combat.energy = 3; run.combat.block = 9; run.combat.turn = 3;
    run.combat.powers.block = 4;
    run.combat.enemies.forEach((e, i) => { e.hp = Math.round(e.maxHp * (i ? 0.55 : 0.72)); if (i === 0) { e.rot = 3; e.vuln = 2; } });
    run.log = ['Undertow+ hit for 6 and applies Rot.', 'The tide is turning in your favour.'];
  }
  draw();
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotScene(shot);
else { freshRun(seedFromUrl()); draw(); }
