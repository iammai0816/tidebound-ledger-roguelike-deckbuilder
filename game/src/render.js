// Rendering: state in, HTML out. Every clickable thing carries a
// data-action; main.js owns the single delegated click handler.
import { CARDS, NODE_META, RELICS } from './data.js';
import { canPlay, cardName, cardText, intentLabel, nodeById, reachableNodes } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
export function cardHtml(card, opts = {}) {
  const d = CARDS[card.id];
  const rot = opts.fan ? `transform:rotate(${opts.fan}deg) translateY(${Math.abs(opts.fan) * 1.6}px)` : '';
  return `<button class="card ${d.kind} ${d.cost >= 2 && d.kind !== 'ward' ? 'rare' : ''} ${opts.selected ? 'selected' : ''}" style="${rot}"
    data-action="${opts.action || 'card'}" data-uid="${card.uid}" ${opts.disabled ? 'disabled' : ''}
    aria-label="${esc(cardName(card))}: ${esc(cardText(card))}">
    <span class="cost">${d.unplayable ? '—' : d.cost}</span>
    <div class="cname">${esc(cardName(card))}</div>
    <div class="art ${d.art}">${d.icon}</div>
    <div class="kind">${d.kind}${d.target === 'all' ? ' · all foes' : d.target === 'one' ? ' · one foe' : ''}</div>
    <div class="ctext">${esc(cardText(card))}</div></button>`;
}
function topbar(run) {
  const relics = run.relics.map((id) => {
    const r = RELICS.find((x) => x.id === id);
    return `<span class="relic" title="${esc(r.name)}: ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
  return `<div class="topbar"><div class="brand">🌙 TIDEBOUND LEDGER<small>A ROGUELIKE DECKBUILDER</small></div>
    <span class="pill">❤️ <b>${run.hp}/${run.maxHp}</b><span class="hpbar"><span class="hpfill" style="width:${100 * run.hp / run.maxHp}%"></span></span></span>
    <span class="pill">🪙 <b>${run.gold}</b> gold</span>
    <span class="pill">🗺️ Floor <b>${run.floor + 1}/8</b></span>
    <button class="pill" data-action="deck">🂠 Deck <b>${run.deck.length}</b></button>
    <div class="relics">${relics}</div></div>`;
}
function badges(list) {
  return `<div class="badges">${list.filter(([, txt]) => txt).map(([cls, t]) => `<span class="badge ${cls}">${t}</span>`).join('')}</div>`;
}
function combatHtml(run, ui) {
  const c = run.combat;
  const enemies = c.enemies.map((e) => {
    const intent = e.hp > 0 ? intentLabel(e) : null;
    return `<div class="enemy ${e.boss ? 'boss' : ''} ${e.hp <= 0 ? 'dead' : ''} ${ui.selected && e.hp > 0 ? 'targetable' : ''}"
      data-action="enemy" data-uid="${e.uid}">
      ${intent ? `<div class="intent ${intent.kind === 'atk' ? '' : 'calm'}">${intent.icon} ${intent.text}</div>` : ''}
      <div class="figure">${e.icon}</div><div class="name">${esc(e.name)}</div>
      <div class="minihp"><i style="width:${100 * e.hp / e.maxHp}%"></i><span>${e.hp}/${e.maxHp} HP</span></div>
      ${badges([[e.block ? 'block' : '', e.block ? `🛡️ ${e.block} Block` : ''],
                 [e.strength ? 'bad' : '', e.strength ? `💪 +${e.strength} Str` : ''],
                 [e.rot ? 'bad' : '', e.rot ? `☠️ Rot ${e.rot}` : ''],
                 [e.vuln ? 'bad' : '', e.vuln ? `🎯 Vuln ${e.vuln}` : ''],
                 [e.weak ? '' : '', e.weak ? `🍃 Weak ${e.weak}` : '']])}
    </div>`;
  }).join('');
  const n = c.hand.length;
  const hand = c.hand.map((card, i) => cardHtml(card, {
    fan: (i - (n - 1) / 2) * 4, selected: ui.selected === card.uid,
    disabled: !canPlay(run, card),
  })).join('');
  return `<div class="arena">
    <div class="log">${run.log.slice(0, 7).map((l) => `<div>${esc(l)}</div>`).join('') || '<div>The tide waits. Play a card.</div>'}</div>
    <div class="hero"><div class="figure">🧭</div><div class="name">You, the Cartographer</div>
      <div class="minihp"><i style="width:${100 * run.hp / run.maxHp}%"></i><span>${run.hp}/${run.maxHp} HP</span></div>
      ${badges([[c.block ? 'block' : '', c.block ? `🛡️ ${c.block} Block` : ''],
                 ['', c.powers.block ? `🌙 +${c.powers.block} Block/turn` : ''],
                 ['', c.powers.storm ? `⛈️ Storm ${c.powers.storm}/turn` : ''],
                 ['', c.powers.ledger ? '📖 Ledger rite' : '']])}
    </div>
    <div class="enemies">${enemies}</div></div>
    <div class="hint">${ui.selected ? 'Choose a foe for that card — or click the card again to put it back.' : `Turn ${c.turn} · read the intent badges, then spend your energy. Keys 1–${Math.min(9, n)} pick a card, E ends the turn.`}</div>
    <div class="handbar">
      <div class="pile"><div class="stack">🂠</div>Draw pile<br><b>${c.drawPile.length}</b></div>
      <div class="energy"><b>${c.energy}/${c.maxEnergy}</b><span>ENERGY</span></div>
      <div class="hand">${hand || '<p style="color:#9fd8e3">No cards in hand.</p>'}</div>
      <button class="endturn" data-action="endturn">End Turn ▶</button>
      <div class="pile"><div class="stack">♻️</div>Discard<br><b>${c.discard.length}</b>${c.exhaust.length ? `<br>Exhausted ${c.exhaust.length}` : ''}</div>
    </div>`;
}
function mapHtml(run) {
  const open = new Set(reachableNodes(run).map((n) => n.id));
  const pos = (n) => [14 + n.lane * 36, 90 - n.floor * 11.4];
  const lines = run.map.edges.map(([a, b]) => {
    const [x1, y1] = pos(nodeById(run, a)), [x2, y2] = pos(nodeById(run, b));
    const live = a === run.nodeId || (!run.nodeId && nodeById(run, a).floor === 0);
    return `<line x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%" stroke="${live ? '#a63d12' : '#8a6a2f'}" stroke-width="${live ? 4 : 2}" stroke-dasharray="7 6" opacity="${live ? 0.95 : 0.5}"/>`;
  }).join('');
  const nodes = run.map.nodes.map((n) => {
    const [x, y] = pos(n), m = NODE_META[n.kind];
    const cls = n.id === run.nodeId ? 'here' : n.done ? 'done' : open.has(n.id) ? 'open' : 'locked';
    return `<button class="node ${cls} ${n.kind === 'boss' ? 'boss' : ''}" style="left:${x}%;top:${y}%"
      data-action="node" data-id="${n.id}" ${open.has(n.id) ? '' : 'disabled'} title="${m.label}, floor ${n.floor + 1}">${n.done ? '✓' : m.icon}<small>${m.label}</small></button>`;
  }).join('');
  return `<div class="mapwrap"><h2>🗺️ Chart Your Course</h2>
    <p>Eight floors of drowned chart-rooms. Battles build your deck, elites guard relics, and the Admiral waits at the top. Pick a glowing room.</p>
    <div class="map"><svg>${lines}</svg>${nodes}</div></div>`;
}
function rewardHtml(run) {
  const r = run.reward;
  return `<div class="panel"><h2>🏆 Victory! +${r.gold} gold</h2>
    <p>${r.relic ? `The elite drops <b>${r.relic.icon} ${esc(r.relic.name)}</b> — ${esc(r.relic.text)}<br>` : ''}Add one card to your deck, or sail on lean.</p>
    <div class="choices">${r.choices.map((c) => cardHtml(c, { action: 'reward' })).join('')}</div>
    <button class="skipbtn" data-action="skipreward">Skip — keep the deck lean</button></div>`;
}
function shopHtml(run) {
  const s = run.shop;
  return `<div class="panel"><h2>🛒 The Tide-Market</h2><p>“Cards, relics, and forgetting — all priced in honest gold.” You have <b>${run.gold}</b>.</p>
    <div class="choices">${s.cards.map((x, i) => `<div>${cardHtml(x.card, { action: 'buy', disabled: x.sold || run.gold < x.price })}
      <div style="margin-top:8px;font-size:17px">${x.sold ? 'SOLD' : `🪙 ${x.price}`}</div></div>`).join('')}</div>
    <div class="choices">
      ${s.relic ? `<button class="choicebtn" data-action="buyrelic" ${s.relicSold || run.gold < s.relicPrice ? 'disabled' : ''}>${s.relic.icon} ${esc(s.relic.name)} — 🪙 ${s.relicPrice}<small>${esc(s.relic.text)}</small></button>` : ''}
      <button class="choicebtn" data-action="removecard" ${s.removed || run.gold < s.removePrice ? 'disabled' : ''}>✂️ Forget a card — 🪙 ${s.removePrice}<small>Remove a random card from your deck, forever.</small></button>
      <button class="bigbtn" data-action="leaveshop">Sail On ▶</button>
    </div></div>`;
}
function restHtml(run) {
  const heal = Math.round(run.maxHp * 0.3);
  return `<div class="panel"><h2>🔥 A Dry Landing</h2><p>A brazier, a flat rock, and ten quiet minutes above the waterline.</p>
    <div class="choices">
      <button class="choicebtn" data-action="restheal">😴 Rest<small>Heal ${heal} HP (now ${run.hp}/${run.maxHp}).</small></button>
      <button class="choicebtn" data-action="restupgrade">🔨 Hone a card<small>Upgrade a random card in your deck (+).</small></button>
    </div></div>`;
}
function eventHtml(run) {
  const e = run.event;
  return `<div class="panel"><div style="font-size:72px">${e.icon}</div><h2>${esc(e.title)}</h2><p>${esc(e.text)}</p>
    <div class="choices">${e.choices.map((ch, i) => `<button class="choicebtn" data-action="event" data-i="${i}"
      ${ch.need && run.gold < ch.need ? 'disabled' : ''}>${esc(ch.label)}</button>`).join('')}</div></div>`;
}
function deckHtml(run) {
  return `<div class="panel"><h2>🂠 Your Deck (${run.deck.length} cards)</h2>
    <div class="deckgrid">${run.deck.map((c) => cardHtml(c, { action: 'noop' })).join('')}</div>
    <button class="bigbtn" data-action="closedeck">Back</button></div>`;
}
export function render(run, ui) {
  let body = '';
  if (ui.showDeck) body = deckHtml(run);
  else if (run.screen === 'title') body = `<div class="title"><div class="moon">🌙</div>
    <h1>TIDEBOUND<br>LEDGER</h1>
    <p>You are the last cartographer of a drowned archipelago. Chart eight floors of flooded
    chart-rooms, build a deck of harpoons, tides and rites, read every foe's intent before it
    strikes — and settle accounts with the Drowned Admiral.</p>
    <button class="bigbtn" data-action="start">⛵ Begin the Run</button>
    <div class="keys"><b>Click</b> a card, then a foe &nbsp;·&nbsp; <b>1–9</b> pick a card &nbsp;·&nbsp; <b>E</b> end turn &nbsp;·&nbsp; seed ${run.seed}</div></div>`;
  else if (run.screen === 'map') body = mapHtml(run);
  else if (run.screen === 'combat') body = combatHtml(run, ui);
  else if (run.screen === 'reward') body = rewardHtml(run);
  else if (run.screen === 'shop') body = shopHtml(run);
  else if (run.screen === 'rest') body = restHtml(run);
  else if (run.screen === 'event') body = eventHtml(run);
  else if (run.screen === 'won') body = `<div class="title"><div class="moon">👑</div><h1>THE LEDGER<br>IS BALANCED</h1>
    <p>The Admiral's name is struck from the book. You crossed 8 floors, slew ${run.stats.slain} foes,
    played ${run.stats.cardsPlayed} cards in ${run.stats.turns} turns, and kept ${run.hp} HP and ${run.gold} gold.</p>
    <button class="bigbtn" data-action="restart">⛵ New Run (new seed)</button></div>`;
  else if (run.screen === 'lost') body = `<div class="title"><div class="moon">🌊</div><h1>THE TIDE<br>TAKES THE PAGE</h1>
    <p>Your chart sinks on floor ${run.floor + 1}. You slew ${run.stats.slain} foes and played
    ${run.stats.cardsPlayed} cards. The archipelago reshuffles — every run draws a different sea.</p>
    <button class="bigbtn" data-action="restart">⛵ Try Again (new seed)</button></div>`;
  return (run.screen === 'title' ? '' : topbar(run)) + `<div class="screen">${body}</div>`;
}
