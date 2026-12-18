// Emberfall rules engine: pure state transitions, no DOM. The browser glue
// and the screenshot tool both drive this same code, so a staged screenshot
// is a real position reached through the real rules.
//
// Core mechanic — the Kindling Chain: every card you play this turn raises
// the Chain by 1, and attack cards deal bonus damage equal to the Chain
// before them. Reaching Chain 3 ignites a Kindling Burst (+6 damage, draw 1)
// once per turn. Cheap cards first, heavy cards last: that ordering puzzle is
// the game.

import { CARDS, DUELS, REWARD_POOL, STARTER_DECK, cardDef } from './cards.js';

export const PLAYER_MAX_HP = 38;
export const HAND_SIZE = 5;
export const FOE_HAND_SIZE = 4;
export const BURST_AT = 3;
export const BURST_DAMAGE = 6;
export const HEAL_BETWEEN_DUELS = 10;

// Deterministic RNG (mulberry32) so ?seed= and staged shots are stable.
function nextRandom(game) {
  game.rngState = (game.rngState + 0x6d2b79f5) >>> 0;
  let t = game.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function shuffle(game, pile) {
  for (let i = pile.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRandom(game) * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

let uidCounter = 1;
function makeCard(id) {
  return { id, uid: uidCounter++ };
}

function freshFighter(maxHp) {
  return {
    hp: maxHp, maxHp, ward: 0, fury: 0, smolder: 0, weak: 0,
    hand: [], deck: [], discard: [], exhaust: [],
  };
}

export function newGame(seed = 1) {
  const game = {
    screen: 'title', // title | duel | reward | win | lose
    seed, rngState: (seed * 2654435761) >>> 0 || 1,
    duelIndex: 0, turn: 1, phase: 'player',
    player: freshFighter(PLAYER_MAX_HP),
    foe: freshFighter(DUELS[0].hp),
    embers: 3, maxEmbers: 3, bonusMaxEmbers: 0,
    chain: 0, burstUsed: false,
    score: 0, renown: 0,
    collection: [...STARTER_DECK],
    rewards: [],
    log: [],
    stats: { damageDealt: 0, cardsPlayed: 0, bestChain: 0, turns: 0, bursts: 0, duelsWon: 0 },
    message: '',
    lastEvents: [],
  };
  // A dressed table behind the title screen: duel I dealt, nothing played.
  setupDuel(game, 0, true);
  return game;
}

function setupDuel(game, duelIndex, forTitle = false) {
  const duel = DUELS[duelIndex];
  game.duelIndex = duelIndex;
  game.turn = 1;
  game.phase = 'player';
  game.chain = 0;
  game.burstUsed = false;
  game.maxEmbers = 3 + game.bonusMaxEmbers;
  game.embers = game.maxEmbers;

  const keepHp = game.player.hp;
  game.player = freshFighter(PLAYER_MAX_HP);
  if (!forTitle && duelIndex > 0) game.player.hp = Math.min(PLAYER_MAX_HP, keepHp + HEAL_BETWEEN_DUELS);
  game.player.deck = shuffle(game, game.collection.map(makeCard));

  game.foe = freshFighter(duel.hp);
  game.foe.name = duel.name;
  game.foe.title = duel.title;
  game.foe.taunt = duel.taunt;
  game.foe.maxEmbers = duel.embers;
  game.foe.deck = shuffle(game, duel.deck.map(makeCard));

  drawCards(game, game.player, HAND_SIZE);
  drawCards(game, game.foe, FOE_HAND_SIZE);
  game.message = duel.taunt;
  log(game, `${duel.title}: ${duel.name} (${duel.hp} HP)`);
}

export function startCampaign(game) {
  game.collection = [...STARTER_DECK];
  game.bonusMaxEmbers = 0;
  game.score = 0;
  game.renown = 0;
  game.stats = { damageDealt: 0, cardsPlayed: 0, bestChain: 0, turns: 0, bursts: 0, duelsWon: 0 };
  game.log = [];
  game.player.hp = PLAYER_MAX_HP;
  setupDuel(game, 0);
  game.screen = 'duel';
  return game;
}

function log(game, text) {
  game.log.push(text);
  if (game.log.length > 40) game.log.shift();
}

function drawCards(game, fighter, count) {
  for (let n = 0; n < count; n += 1) {
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) return;
      fighter.deck = shuffle(game, fighter.discard);
      fighter.discard = [];
    }
    fighter.hand.push(fighter.deck.pop());
  }
}

// Damage through Ward first. Returns the HP actually lost.
function dealDamage(game, target, amount, events, source) {
  const blocked = Math.min(target.ward, amount);
  target.ward -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  events.push({ type: 'damage', who: target === game.foe ? 'foe' : 'player', amount, blocked, through, source });
  if (target === game.foe) {
    game.stats.damageDealt += through;
    game.score += through * 10;
  }
  return through;
}

function heal(fighter, amount, events, who) {
  const before = fighter.hp;
  fighter.hp = Math.min(fighter.maxHp, fighter.hp + amount);
  if (fighter.hp > before) events.push({ type: 'heal', who, amount: fighter.hp - before });
}

// Apply one card's printed effects for `actor` against `target`.
// chainBonus is the Kindling Chain bonus added to each attack hit.
function applyCard(game, actor, target, def, events, chainBonus) {
  const who = actor === game.player ? 'player' : 'foe';
  const foeWho = who === 'player' ? 'foe' : 'player';
  if (def.dmg) {
    const hits = def.hits || 1;
    for (let h = 0; h < hits; h += 1) {
      const weakCut = actor.weak > 0 ? 2 : 0;
      // The Chain bonus lands on the first hit only, so multi-hit cards
      // reward Fury instead of multiplying the Chain.
      const amount = Math.max(0, def.dmg + actor.fury + (h === 0 ? chainBonus : 0) - weakCut);
      dealDamage(game, target, amount, events, def.name);
      if (target.hp <= 0) break;
    }
  }
  if (def.smolder) { target.smolder += def.smolder; events.push({ type: 'status', who: foeWho, label: `Smolder +${def.smolder}` }); }
  if (def.weak) { target.weak += def.weak; events.push({ type: 'status', who: foeWho, label: `Weak +${def.weak}` }); }
  if (def.ward) { actor.ward += def.ward; events.push({ type: 'status', who, label: `Ward +${def.ward}` }); }
  if (def.fury) { actor.fury += def.fury; events.push({ type: 'status', who, label: `Fury +${def.fury}` }); }
  if (def.heal) heal(actor, def.heal, events, who);
  if (def.selfDmg) { actor.hp = Math.max(1, actor.hp - def.selfDmg); events.push({ type: 'damage', who, amount: def.selfDmg, blocked: 0, through: def.selfDmg, source: def.name }); }
  if (actor === game.player) {
    if (def.embers) game.embers += def.embers;
    if (def.maxEmbers) { game.bonusMaxEmbers += def.maxEmbers; game.maxEmbers += def.maxEmbers; game.embers += def.maxEmbers; }
    if (def.draw) drawCards(game, game.player, def.draw);
  }
}

export function canPlay(game, handIndex) {
  if (game.screen !== 'duel' || game.phase !== 'player') return false;
  const card = game.player.hand[handIndex];
  if (!card) return false;
  return cardDef(card.id).cost <= game.embers;
}

// Play the player's card at handIndex. Returns the events it produced, or
// null when the play is illegal (unaffordable / wrong phase).
export function playCard(game, handIndex) {
  if (!canPlay(game, handIndex)) return null;
  const events = [];
  const [card] = game.player.hand.splice(handIndex, 1);
  const def = cardDef(card.id);
  game.embers -= def.cost;
  const chainBonus = def.kind === 'attack' ? Math.min(game.chain, 3) : 0;
  events.push({ type: 'play', who: 'player', cardId: card.id, chainBonus });
  applyCard(game, game.player, game.foe, def, events, chainBonus);
  (def.exhaust ? game.player.exhaust : game.player.discard).push(card);
  game.chain += 1;
  game.stats.cardsPlayed += 1;
  game.stats.bestChain = Math.max(game.stats.bestChain, game.chain);
  log(game, `You play ${def.name}${chainBonus ? ` (Chain +${chainBonus})` : ''}`);

  if (game.chain >= BURST_AT && !game.burstUsed && game.foe.hp > 0) {
    game.burstUsed = true;
    game.stats.bursts += 1;
    events.push({ type: 'burst', amount: BURST_DAMAGE });
    dealDamage(game, game.foe, BURST_DAMAGE, events, 'Kindling Burst');
    drawCards(game, game.player, 1);
    game.score += 50;
    log(game, `KINDLING BURST! +${BURST_DAMAGE} damage, draw 1`);
  }
  game.lastEvents = events;
  checkDuelEnd(game, events);
  return events;
}

// The foe's plan for its turn, computed from its face-up hand. The intent
// banner shows this plan's totals; endTurn executes exactly this plan.
export function planFoeTurn(game) {
  const foe = game.foe;
  let energy = foe.maxEmbers;
  const remaining = foe.hand.map((card, index) => ({ card, index, def: cardDef(card.id) }));
  const plan = [];
  const pick = (predicate) => {
    const found = remaining.filter((r) => r.def.cost <= energy && predicate(r.def));
    if (!found.length) return false;
    found.sort((a, b) => (b.def.dmg || 0) - (a.def.dmg || 0));
    const choice = found[0];
    energy -= choice.def.cost;
    plan.push(choice.index);
    remaining.splice(remaining.indexOf(choice), 1);
    return true;
  };
  // Lethal first, then mend when hurt, then buff once, then hit, then guard.
  while (pick((d) => d.kind === 'attack' && (d.dmg + foe.fury) >= game.player.hp + game.player.ward)) { /* keep swinging */ }
  if (foe.hp <= foe.maxHp * 0.45) while (pick((d) => d.heal)) { /* mend */ }
  if (foe.fury === 0) pick((d) => d.fury);
  while (pick((d) => d.kind === 'attack')) { /* attack */ }
  while (pick((d) => d.ward)) { /* guard */ }
  while (pick(() => true)) { /* spend the rest */ }
  return plan;
}

export function foeIntent(game) {
  const plan = planFoeTurn(game);
  let damage = 0; let ward = 0; let healAmt = 0; let smolder = 0;
  for (const index of plan) {
    const def = cardDef(game.foe.hand[index].id);
    if (def.dmg) damage += Math.max(0, def.dmg + game.foe.fury - (game.foe.weak > 0 ? 2 : 0)) * (def.hits || 1);
    ward += def.ward || 0;
    healAmt += def.heal || 0;
    smolder += def.smolder || 0;
  }
  return { cards: plan.length, damage, ward, heal: healAmt, smolder };
}

function tickSmolder(game, fighter, events) {
  if (fighter.smolder <= 0 || fighter.hp <= 0) return;
  const amount = fighter.smolder;
  fighter.hp = Math.max(0, fighter.hp - amount);
  fighter.smolder = Math.max(0, fighter.smolder - 1);
  const who = fighter === game.foe ? 'foe' : 'player';
  events.push({ type: 'damage', who, amount, blocked: 0, through: amount, source: 'Smolder' });
  if (fighter === game.foe) { game.stats.damageDealt += amount; game.score += amount * 10; }
  log(game, `Smolder burns ${who === 'foe' ? game.foe.name : 'you'} for ${amount}`);
}

// End the player's turn: discard, foe smolders, foe plays its planned cards,
// then a fresh player turn (embers grow by 1 each turn up to 6 + bonuses).
export function endTurn(game) {
  if (game.screen !== 'duel' || game.phase !== 'player') return null;
  const events = [];
  game.player.discard.push(...game.player.hand);
  game.player.hand = [];
  game.phase = 'foe';
  game.stats.turns += 1;

  tickSmolder(game, game.foe, events);
  if (checkDuelEnd(game, events)) { game.lastEvents = events; return events; }

  const plan = planFoeTurn(game);
  const played = new Set();
  for (const index of plan) {
    const card = game.foe.hand[index];
    if (!card || game.player.hp <= 0) continue;
    const def = cardDef(card.id);
    played.add(card.uid);
    events.push({ type: 'play', who: 'foe', cardId: card.id, chainBonus: 0 });
    applyCard(game, game.foe, game.player, def, events, 0);
    log(game, `${game.foe.name} plays ${def.name}`);
  }
  game.foe.discard.push(...game.foe.hand.filter((c) => played.has(c.uid)));
  game.foe.hand = game.foe.hand.filter((c) => !played.has(c.uid));
  if (game.foe.weak > 0) game.foe.weak -= 1;
  if (checkDuelEnd(game, events)) { game.lastEvents = events; return events; }

  // New player turn.
  game.turn += 1;
  game.phase = 'player';
  game.chain = 0;
  game.burstUsed = false;
  game.player.ward = 0;
  game.maxEmbers = Math.min(6, 2 + game.turn) + game.bonusMaxEmbers;
  game.embers = game.maxEmbers;
  tickSmolder(game, game.player, events);
  if (game.player.weak > 0) game.player.weak -= 1;
  drawCards(game, game.player, HAND_SIZE);
  drawCards(game, game.foe, FOE_HAND_SIZE - game.foe.hand.length);
  game.message = `Turn ${game.turn} — build the Chain, then strike heavy.`;
  game.lastEvents = events;
  checkDuelEnd(game, events);
  return events;
}

function checkDuelEnd(game, events) {
  if (game.screen !== 'duel') return false;
  if (game.player.hp <= 0) {
    game.screen = 'lose';
    game.phase = 'over';
    events.push({ type: 'lose' });
    log(game, 'Your lantern goes out.');
    return true;
  }
  if (game.foe.hp <= 0) {
    game.stats.duelsWon += 1;
    game.renown += 1;
    game.score += 250 + game.duelIndex * 150;
    events.push({ type: 'duelWon', duelIndex: game.duelIndex });
    log(game, `${game.foe.name} is defeated!`);
    if (game.duelIndex >= DUELS.length - 1) {
      game.screen = 'win';
      game.phase = 'over';
      game.score += game.player.hp * 25;
      events.push({ type: 'win' });
    } else {
      // Offer 3 distinct reward cards.
      const pool = shuffle(game, [...REWARD_POOL]);
      game.rewards = pool.slice(0, 3);
      game.screen = 'reward';
      game.phase = 'over';
    }
    return true;
  }
  return false;
}

export function chooseReward(game, rewardIndex) {
  if (game.screen !== 'reward') return null;
  const cardId = game.rewards[rewardIndex];
  if (cardId) {
    game.collection.push(cardId);
    log(game, `Reward taken: ${CARDS[cardId].name} joins your deck (${game.collection.length} cards)`);
  }
  setupDuel(game, game.duelIndex + 1);
  game.screen = 'duel';
  return game;
}

// --- Screenshot staging ---------------------------------------------------
// Each scene is reached by playing the real rules with a simple policy, so
// the frame is a position the game itself produces. Used by ?shot= in the
// browser and by tools/make-shots.mjs.

function autoPlayTurn(game) {
  // Cheap cards first to build the Chain, heaviest affordable attack last.
  let guard = 0;
  while (guard++ < 12 && game.screen === 'duel') {
    const playable = game.player.hand
      .map((card, index) => ({ card, index, def: cardDef(card.id) }))
      .filter((r) => r.def.cost <= game.embers);
    if (!playable.length) break;
    playable.sort((a, b) => {
      const rank = (r) => (r.def.kind === 'attack' ? 1 : 0);
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      return a.def.cost - b.def.cost;
    });
    // Hold the biggest attack until the Chain is lit, if anything else plays.
    const choice = playable[0];
    if (playCard(game, choice.index) === null) break;
  }
  if (game.screen === 'duel') endTurn(game);
}

export function stageShot(name, seed = 7) {
  const game = newGame(seed);
  if (name === 'title') return game;

  startCampaign(game);
  if (name === 'play') {
    // Fight into Duel III so the table shows a grown deck, statuses, score.
    let guard = 0;
    while (guard++ < 60) {
      if (game.screen === 'reward') { chooseReward(game, 0); continue; }
      if (game.screen !== 'duel') break;
      if (game.duelIndex === 2 && game.turn >= 2) break;
      if (game.duelIndex > 2) break;
      autoPlayTurn(game);
    }
    // Mid-turn: play two cheap cards so the Chain meter is lit in frame.
    if (game.screen === 'duel') {
      const cheap = game.player.hand
        .map((card, index) => ({ card, index, def: cardDef(card.id) }))
        .filter((r) => r.def.cost <= game.embers)
        .sort((a, b) => a.def.cost - b.def.cost);
      if (cheap.length) playCard(game, cheap[0].index);
      const next = game.player.hand
        .map((card, index) => ({ card, index, def: cardDef(card.id) }))
        .filter((r) => r.def.cost <= game.embers && r.def.kind !== 'attack')
        .sort((a, b) => a.def.cost - b.def.cost);
      if (next.length) playCard(game, next[0].index);
    }
    return game;
  }
  if (name === 'win') {
    // Play the whole campaign with the policy; top the player up between
    // duels only via the game's own heal, and if the policy falls short,
    // replay from a stronger seed offset until it wins honestly.
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const g = newGame(seed + attempt);
      startCampaign(g);
      let guard = 0;
      while (guard++ < 120 && (g.screen === 'duel' || g.screen === 'reward')) {
        if (g.screen === 'reward') { chooseReward(g, attempt % 3); continue; }
        autoPlayTurn(g);
      }
      if (g.screen === 'win') return g;
    }
    return game;
  }
  if (name === 'lose') {
    // A reckless run: attack cards only, never Ward or heal, rewards taken
    // blind. It falls somewhere in the late duels — a real defeat, with the
    // run's real statistics on the screen.
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const g = newGame(seed + attempt);
      startCampaign(g);
      let guard = 0;
      while (guard++ < 120 && (g.screen === 'duel' || g.screen === 'reward')) {
        if (g.screen === 'reward') { chooseReward(g, attempt % 3); continue; }
        let inner = 0;
        while (inner++ < 12 && g.screen === 'duel') {
          const attacks = g.player.hand
            .map((card, index) => ({ card, index, def: cardDef(card.id) }))
            .filter((r) => r.def.kind === 'attack' && r.def.cost <= g.embers)
            .sort((a, b) => a.def.cost - b.def.cost);
          if (!attacks.length) break;
          if (playCard(g, attacks[0].index) === null) break;
        }
        if (g.screen === 'duel') endTurn(g);
      }
      if (g.screen === 'lose') return g;
    }
    return game;
  }
  return game;
}
