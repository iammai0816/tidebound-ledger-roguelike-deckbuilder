// The whole bestiary and card pool of the drowned archipelago.
// Cards are data: cost, kind, target, and an effect list the engine reads.
// Kinds: strike (attack), ward (skill), rite (power), curse.
export const CARDS = {
  // starter deck
  harpoon:   { name:'Harpoon Cast', cost:1, kind:'strike', target:'one', icon:'⚓', art:'sea',  text:'Deal 8 damage.', up:'Deal 11 damage.', fx:[['dmg',8]], upFx:[['dmg',11]] },
  bulwark:   { name:'Tide Bulwark', cost:1, kind:'ward',   target:'self', icon:'🌊', art:'sea',  text:'Gain 7 Block.', up:'Gain 10 Block.', fx:[['block',7]], upFx:[['block',10]] },
  // common rewards
  riposte:   { name:'Lantern Riposte', cost:1, kind:'strike', target:'one', icon:'🏮', art:'fire', text:'Deal 5 damage. Gain 4 Block.', up:'Deal 7 damage. Gain 6 Block.', fx:[['dmg',5],['block',4]], upFx:[['dmg',7],['block',6]] },
  undertow:  { name:'Undertow', cost:1, kind:'strike', target:'one', icon:'🌀', art:'sea', text:'Deal 4 damage. Apply 2 Rot.', up:'Deal 6 damage. Apply 3 Rot.', fx:[['dmg',4],['rot',2]], upFx:[['dmg',6],['rot',3]] },
  chart:     { name:'Chart the Shoals', cost:0, kind:'ward', target:'self', icon:'🗺️', art:'paper', text:'Draw 2 cards.', up:'Draw 3 cards.', fx:[['draw',2]], upFx:[['draw',3]] },
  ballast:   { name:'Drop Ballast', cost:2, kind:'ward', target:'self', icon:'⚖️', art:'stone', text:'Gain 12 Block.', up:'Gain 16 Block.', fx:[['block',12]], upFx:[['block',16]] },
  gaff:      { name:'Gaff Hook', cost:1, kind:'strike', target:'one', icon:'🪝', art:'iron', text:'Deal 8 damage. Take 2 damage.', up:'Deal 11 damage. Take 2 damage.', fx:[['dmg',8],['self',2]], upFx:[['dmg',11],['self',2]] },
  foghorn:   { name:'Foghorn Blast', cost:1, kind:'ward', target:'all', icon:'📯', art:'paper', text:'All enemies lose 2 Strength this turn (Weak).', up:'All enemies gain 2 Weak.', fx:[['weakAll',1]], upFx:[['weakAll',2]] },
  brine:     { name:'Brine in the Eyes', cost:0, kind:'ward', target:'one', icon:'🧂', art:'sea', text:'Apply 2 Vulnerable.', up:'Apply 3 Vulnerable.', fx:[['vuln',2]], upFx:[['vuln',3]] },
  // uncommon
  broadside: { name:'Broadside', cost:2, kind:'strike', target:'all', icon:'💥', art:'fire', text:'Deal 9 damage to ALL enemies.', up:'Deal 12 damage to ALL enemies.', fx:[['dmgAll',9]], upFx:[['dmgAll',12]] },
  riptide:   { name:'Riptide Combo', cost:1, kind:'strike', target:'one', icon:'🌪️', art:'sea', text:'Deal 3 damage twice.', up:'Deal 4 damage twice.', fx:[['dmg',3],['dmg',3]], upFx:[['dmg',4],['dmg',4]] },
  secondwind:{ name:'Second Wind', cost:1, kind:'ward', target:'self', icon:'🍃', art:'paper', text:'Heal 4 HP. Draw 1 card.', up:'Heal 6 HP. Draw 1 card.', fx:[['heal',4],['draw',1]], upFx:[['heal',6],['draw',1]] },
  reefwall:  { name:'Reef Wall', cost:2, kind:'ward', target:'self', icon:'🪸', art:'stone', text:'Gain 9 Block. Next turn gain 6 Block.', up:'Gain 12 Block. Next turn gain 8 Block.', fx:[['block',9],['blockNext',6]], upFx:[['block',12],['blockNext',8]] },
  inkcloud:  { name:'Ink Cloud', cost:1, kind:'ward', target:'all', icon:'🦑', art:'ink', text:'All enemies gain 2 Weak and 1 Vulnerable.', up:'All enemies gain 2 Weak and 2 Vulnerable.', fx:[['weakAll',2],['vulnAll',1]], upFx:[['weakAll',2],['vulnAll',2]] },
  salvage:   { name:'Salvage Rights', cost:0, kind:'ward', target:'self', icon:'🪙', art:'gold', text:'Gain 1 Energy. Exhaust.', up:'Gain 2 Energy. Exhaust.', fx:[['energy',1],['exhaust',1]], upFx:[['energy',2],['exhaust',1]], exhaust:true },
  // rare / rites (powers)
  moonrite:  { name:'Rite of the Moon Tide', cost:2, kind:'rite', target:'self', icon:'🌙', art:'moon', text:'At the start of your turn, gain 4 Block.', up:'At the start of your turn, gain 6 Block.', fx:[['powerBlock',4]], upFx:[['powerBlock',6]] },
  stormrite: { name:'Rite of the Storm Glass', cost:2, kind:'rite', target:'self', icon:'⛈️', art:'storm', text:'At the start of your turn, deal 4 damage to a random enemy.', up:'Deal 6 damage to a random enemy each turn.', fx:[['powerStorm',4]], upFx:[['powerStorm',6]] },
  ledger:    { name:'The Drowned Ledger', cost:1, kind:'rite', target:'self', icon:'📖', art:'ink', text:'Whenever you play 3 cards in a turn, draw 1.', up:'Whenever you play 3 cards in a turn, draw 2.', fx:[['powerLedger',1]], upFx:[['powerLedger',2]] },
  kraken:    { name:'Call the Kraken', cost:3, kind:'strike', target:'all', icon:'🐙', art:'ink', text:'Deal 16 damage to ALL. Apply 3 Rot to ALL.', up:'Deal 20 damage to ALL. Apply 4 Rot to ALL.', fx:[['dmgAll',16],['rotAll',3]], upFx:[['dmgAll',20],['rotAll',4]] },
  lighthouse:{ name:'Light the Beacon', cost:2, kind:'ward', target:'self', icon:'🗼', art:'fire', text:'Heal 8 HP. Gain 8 Block. Exhaust.', up:'Heal 12 HP. Gain 10 Block. Exhaust.', fx:[['heal',8],['block',8],['exhaust',1]], upFx:[['heal',12],['block',10],['exhaust',1]], exhaust:true },
  curse:     { name:'Waterlogged Page', cost:0, kind:'curse', target:'self', icon:'💧', art:'ink', text:'Unplayable. Soggy and heavy.', up:'Unplayable.', fx:[], upFx:[], unplayable:true },
};
export const REWARD_POOL = ['riposte','undertow','chart','ballast','gaff','foghorn','brine','broadside','riptide','secondwind','reefwall','inkcloud','salvage','moonrite','stormrite','ledger','kraken','lighthouse'];
export const STARTER_DECK = ['harpoon','harpoon','harpoon','harpoon','harpoon','bulwark','bulwark','bulwark','bulwark','chart'];

// Enemies: hp range, a looping intent pattern the player can read and plan
// around. Intent kinds: atk (damage x hits), def (block), buff (+strength),
// debuff (adds a curse / weakens you), rot (applies Rot to you).
export const ENEMIES = {
  crab:    { name:'Ledger Crab', icon:'🦀', hp:[26,32], art:'crab', pattern:[['atk',6,1],['def',8],['atk',4,2]] },
  gull:    { name:'Screaming Gull', icon:'🕊️', hp:[20,26], art:'gull', pattern:[['atk',3,2],['debuff',1],['atk',7,1]] },
  eel:     { name:'Glass Eel', icon:'🐍', hp:[24,30], art:'eel', pattern:[['rot',2],['atk',5,1],['atk',3,2]] },
  barnacle:{ name:'Barnacle Knight', icon:'🐚', hp:[38,46], art:'shell', pattern:[['def',10],['atk',9,1],['buff',2],['atk',7,1]] },
  siren:   { name:'Harbor Siren', icon:'🧜‍♀️', hp:[34,42], art:'siren', pattern:[['debuff',1],['atk',7,1],['buff',2],['atk',5,2]] },
  wreck:   { name:'Wreck Golem', icon:'⚓', hp:[52,62], art:'wreck', pattern:[['atk',11,1],['def',12],['atk',6,2],['buff',3]] },
  admiral: { name:'The Drowned Admiral', icon:'💀', hp:[104,104], art:'admiral', boss:true,
             pattern:[['atk',10,1],['debuff',1],['atk',5,3],['def',16],['buff',3],['atk',15,1]] },
};
export const RELICS = [
  { id:'compass', icon:'🧭', name:'Brass Compass', text:'Start each combat with 6 Block.' },
  { id:'anchor', icon:'⚓', name:'Pocket Anchor', text:'+12 Max HP, heal 12.' },
  { id:'lantern', icon:'🏮', name:'Storm Lantern', text:'Draw 1 extra card on turn 1.' },
  { id:'coin', icon:'🪙', name:'Tide Coin', text:'Gain 25% more gold.' },
  { id:'quill', icon:'🪶', name:'Gull Quill', text:'Start each combat with 1 extra Energy.' },
  { id:'shell', icon:'🐚', name:'Echo Shell', text:'Heal 3 HP after each combat.' },
];
export const EVENTS = [
  { title:'A Shrine of Salt', icon:'🧂', text:'A shrine crusted with salt. An offering bowl waits, and the tide is coming in.',
    choices:[{ label:'Offer 30 gold — gain a relic', need:30, do:'relic' },
             { label:'Drink the brine — heal 14, take a Waterlogged Page', do:'brine' },
             { label:'Walk away', do:'leave' }] },
  { title:'The Sunken Counting House', icon:'🏛️', text:'Ledgers float in black water. One page still glows with dry ink.',
    choices:[{ label:'Copy the page — upgrade a random card', do:'upgrade' },
             { label:'Take the strongbox — gain 70 gold, take a Waterlogged Page', do:'strongbox' },
             { label:'Leave it drowned', do:'leave' }] },
  { title:'A Ferryman With No Face', icon:'🚣', text:'He holds out a hand. The fare is a memory: one card from your deck, forever.',
    choices:[{ label:'Pay the fare — remove a random card, heal 10', do:'ferry' },
             { label:'Refuse and swim — lose 8 HP, gain 40 gold', do:'swim' }] },
];
export const NODE_META = {
  battle:{ icon:'⚔️', label:'Battle' }, elite:{ icon:'💀', label:'Elite' },
  rest:{ icon:'🔥', label:'Rest' }, shop:{ icon:'🛒', label:'Shop' },
  event:{ icon:'❓', label:'Event' }, boss:{ icon:'👑', label:'The Admiral' },
  start:{ icon:'⛵', label:'Shore' },
};
