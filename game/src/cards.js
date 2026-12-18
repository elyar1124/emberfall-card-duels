// Emberfall card pool. Every card is defined once here; the engine reads the
// effect fields, the renderer reads name/cost/suit/rarity/text, so the numbers
// a player reads on a card are exactly the numbers the rules apply.
//
// Suits are the four Lantern Court houses. `kind` drives the art motif and the
// AI's priorities: attack cards also gain the Kindling Chain bonus.

export const SUITS = {
  flame: { label: 'Flame', color: '#ff7a3c', deep: '#8a2c12' },
  wave: { label: 'Wave', color: '#39c2d7', deep: '#14586b' },
  leaf: { label: 'Leaf', color: '#7ed957', deep: '#2c6b1e' },
  star: { label: 'Star', color: '#ffd94d', deep: '#8a6a12' },
  ash: { label: 'Ash', color: '#c9a7eb', deep: '#4a2c6b' },
};

export const CARDS = {
  // --- Flame: direct damage and Smolder ---------------------------------
  emberJab:      { name: 'Ember Jab',      cost: 1, suit: 'flame', rarity: 'common',   kind: 'attack', dmg: 6,  text: 'Deal 6 damage.' },
  twinSparks:    { name: 'Twin Sparks',    cost: 1, suit: 'flame', rarity: 'common',   kind: 'attack', dmg: 3, hits: 2, text: 'Deal 3 damage twice.' },
  kindlingStrike:{ name: 'Kindling Strike',cost: 0, suit: 'flame', rarity: 'common',   kind: 'attack', dmg: 3,  text: 'Deal 3 damage. Free fuel for the Chain.' },
  cinderArc:     { name: 'Cinder Arc',     cost: 2, suit: 'flame', rarity: 'common',   kind: 'attack', dmg: 9, smolder: 2, text: 'Deal 9 damage. Apply 2 Smolder.' },
  pyreHammer:    { name: 'Pyre Hammer',    cost: 3, suit: 'flame', rarity: 'uncommon', kind: 'attack', dmg: 16, text: 'Deal 16 damage.' },
  bloodPact:     { name: 'Blood Pact',     cost: 1, suit: 'flame', rarity: 'uncommon', kind: 'skill',  selfDmg: 3, draw: 3, embers: 1, text: 'Lose 3 HP. Draw 3 cards, gain 1 Ember.' },
  emberHeart:    { name: 'Ember Heart',    cost: 2, suit: 'flame', rarity: 'rare',     kind: 'skill',  maxEmbers: 1, heal: 4, exhaust: true, text: 'Gain +1 max Ember. Heal 4. Exhaust.' },
  meteorSigil:   { name: 'Meteor Sigil',   cost: 4, suit: 'flame', rarity: 'rare',     kind: 'attack', dmg: 24, smolder: 3, exhaust: true, text: 'Deal 24 damage. Apply 3 Smolder. Exhaust.' },

  // --- Wave: tempo, draw, Weak ------------------------------------------
  mistVeil:      { name: 'Mist Veil',      cost: 0, suit: 'wave', rarity: 'common',   kind: 'skill',  ward: 4, draw: 1, text: 'Gain 4 Ward. Draw 1 card.' },
  sappingMist:   { name: 'Sapping Mist',   cost: 1, suit: 'wave', rarity: 'common',   kind: 'attack', dmg: 4, weak: 2, text: 'Deal 4 damage. Foe gains 2 Weak.' },
  secondWind:    { name: 'Second Wind',    cost: 1, suit: 'wave', rarity: 'common',   kind: 'skill',  heal: 7, text: 'Heal 7 HP.' },
  deepBreath:    { name: 'Deep Breath',    cost: 0, suit: 'wave', rarity: 'uncommon', kind: 'skill',  embers: 1, draw: 1, text: 'Gain 1 Ember. Draw 1 card.' },
  tidalCrash:    { name: 'Tidal Crash',    cost: 3, suit: 'wave', rarity: 'uncommon', kind: 'attack', dmg: 12, ward: 6, text: 'Deal 12 damage. Gain 6 Ward.' },
  undertow:      { name: 'Undertow',       cost: 2, suit: 'wave', rarity: 'uncommon', kind: 'attack', dmg: 7, weak: 3, draw: 1, text: 'Deal 7 damage. Foe gains 3 Weak. Draw 1.' },

  // --- Leaf: Smolder poison and sturdy Ward ------------------------------
  thornLash:     { name: 'Thorn Lash',     cost: 1, suit: 'leaf', rarity: 'common',   kind: 'attack', dmg: 5, smolder: 2, text: 'Deal 5 damage. Apply 2 Smolder.' },
  barkAegis:     { name: 'Bark Aegis',     cost: 2, suit: 'leaf', rarity: 'common',   kind: 'skill',  ward: 13, heal: 2, text: 'Gain 13 Ward. Heal 2 HP.' },
  venomBloom:    { name: 'Venom Bloom',    cost: 2, suit: 'leaf', rarity: 'uncommon', kind: 'skill',  smolder: 6, text: 'Apply 6 Smolder.' },
  briarWall:     { name: 'Briar Wall',     cost: 1, suit: 'leaf', rarity: 'uncommon', kind: 'skill',  ward: 7, smolder: 2, text: 'Gain 7 Ward. Apply 2 Smolder.' },
  groveTitan:    { name: 'Grove Titan',    cost: 4, suit: 'leaf', rarity: 'rare',     kind: 'attack', dmg: 14, ward: 14, heal: 4, text: 'Deal 14 damage. Gain 14 Ward. Heal 4.' },

  // --- Star: Fury buffs and balanced rares -------------------------------
  lanternWard:   { name: 'Lantern Ward',   cost: 1, suit: 'star', rarity: 'common',   kind: 'skill',  ward: 8, text: 'Gain 8 Ward.' },
  moonRiposte:   { name: 'Moonlit Riposte',cost: 1, suit: 'star', rarity: 'common',   kind: 'attack', dmg: 5, ward: 5, text: 'Deal 5 damage. Gain 5 Ward.' },
  starfallVolley:{ name: 'Starfall Volley',cost: 2, suit: 'star', rarity: 'uncommon', kind: 'attack', dmg: 4, hits: 3, draw: 1, text: 'Deal 4 damage 3 times. Draw 1 card.' },
  warChant:      { name: 'War Chant',      cost: 2, suit: 'star', rarity: 'uncommon', kind: 'skill',  fury: 2, text: 'Gain 2 Fury (+2 damage on every hit).' },
  phoenixBloom:  { name: 'Phoenix Bloom',  cost: 4, suit: 'star', rarity: 'rare',     kind: 'attack', dmg: 10, heal: 12, ward: 10, text: 'Deal 10 damage. Heal 12 HP. Gain 10 Ward.' },
  cometDuelist:  { name: 'Comet Duelist',  cost: 2, suit: 'star', rarity: 'rare',     kind: 'attack', dmg: 8, fury: 1, text: 'Deal 8 damage. Gain 1 Fury.' },
};

// The deck a new campaign starts with: 20 cards, readable at a glance.
export const STARTER_DECK = [
  'emberJab', 'emberJab', 'emberJab', 'twinSparks', 'twinSparks',
  'kindlingStrike', 'kindlingStrike', 'cinderArc', 'thornLash', 'thornLash',
  'lanternWard', 'lanternWard', 'mistVeil', 'mistVeil', 'moonRiposte',
  'sappingMist', 'secondWind', 'barkAegis', 'pyreHammer', 'deepBreath',
];

// Cards offered as the 1-of-3 reward after each won duel.
export const REWARD_POOL = [
  'meteorSigil', 'phoenixBloom', 'groveTitan', 'emberHeart', 'warChant',
  'starfallVolley', 'tidalCrash', 'venomBloom', 'bloodPact', 'cometDuelist',
  'undertow', 'briarWall', 'pyreHammer', 'cinderArc',
];

// Opponent cards. Their hands are dealt face-up on the table, so these names
// and values are part of the read the player plans around.
export const FOE_CARDS = {
  ashenSwipe:  { name: 'Ashen Swipe',  cost: 1, suit: 'ash', rarity: 'common',   kind: 'attack', dmg: 6,  text: 'Deal 6 damage.' },
  gloomWard:   { name: 'Gloom Ward',   cost: 1, suit: 'ash', rarity: 'common',   kind: 'skill',  ward: 8, text: 'Gain 8 Ward.' },
  hexbrand:    { name: 'Hexbrand',     cost: 2, suit: 'ash', rarity: 'uncommon', kind: 'attack', dmg: 7, smolder: 3, text: 'Deal 7 damage. Apply 3 Smolder.' },
  drainSigil:  { name: 'Drain Sigil',  cost: 2, suit: 'ash', rarity: 'uncommon', kind: 'attack', dmg: 6, heal: 5, text: 'Deal 6 damage. Heal 5 HP.' },
  wardenFury:  { name: 'Warden Fury',  cost: 2, suit: 'ash', rarity: 'uncommon', kind: 'skill',  fury: 2, text: 'Gain 2 Fury.' },
  doomBell:    { name: 'Doom Bell',    cost: 3, suit: 'ash', rarity: 'rare',     kind: 'attack', dmg: 13, weak: 1, text: 'Deal 13 damage. You gain 1 Weak.' },
  ashMantle:   { name: 'Ash Mantle',   cost: 2, suit: 'ash', rarity: 'common',   kind: 'skill',  ward: 12, heal: 3, text: 'Gain 12 Ward. Heal 3 HP.' },
  graveChill:  { name: 'Grave Chill',  cost: 1, suit: 'ash', rarity: 'common',   kind: 'attack', dmg: 4, weak: 2, text: 'Deal 4 damage. You gain 2 Weak.' },
};

export const DUELS = [
  { name: 'Bram, the Cinder Imp', title: 'Duel I · Gate of Sparks', hp: 30, embers: 3,
    deck: ['ashenSwipe', 'ashenSwipe', 'ashenSwipe', 'gloomWard', 'gloomWard', 'graveChill', 'hexbrand', 'ashenSwipe'],
    taunt: 'Bram cackles over the cold coals.' },
  { name: 'Sister Vex, Thorn Witch', title: 'Duel II · Briar Chapel', hp: 46, embers: 3,
    deck: ['ashenSwipe', 'hexbrand', 'hexbrand', 'gloomWard', 'drainSigil', 'graveChill', 'ashMantle', 'ashenSwipe', 'hexbrand'],
    taunt: 'Sister Vex prunes her lanterns with a knife.' },
  { name: 'Captain Rime, Tide Revenant', title: 'Duel III · Drowned Arcade', hp: 58, embers: 4,
    deck: ['ashenSwipe', 'doomBell', 'gloomWard', 'drainSigil', 'graveChill', 'graveChill', 'ashMantle', 'hexbrand', 'wardenFury'],
    taunt: 'Captain Rime rings a bell no one else can hear.' },
  { name: 'The Gilded Astrologer', title: 'Duel IV · Observatory of Teeth', hp: 70, embers: 4,
    deck: ['hexbrand', 'doomBell', 'drainSigil', 'wardenFury', 'ashMantle', 'ashenSwipe', 'graveChill', 'doomBell', 'gloomWard', 'drainSigil'],
    taunt: 'The Astrologer has already read your last card.' },
  { name: 'THE ASHEN WARDEN', title: 'Duel V · Keeper of the Last Lantern', hp: 88, embers: 5,
    deck: ['doomBell', 'hexbrand', 'wardenFury', 'drainSigil', 'ashMantle', 'doomBell', 'ashenSwipe', 'hexbrand', 'graveChill', 'drainSigil', 'ashMantle'],
    taunt: 'The Warden tends the last lantern. It must not go out.' },
];

export function cardDef(id) {
  return CARDS[id] || FOE_CARDS[id];
}
