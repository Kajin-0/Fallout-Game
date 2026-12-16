'use strict';
// Usage: node tools/simulate.cjs [fightsPerMode=200] [firstIndex=1]
// Each mode receives the same sequence of starting seeds. A single fight can
// be replayed across modes with "node tools/simulate.cjs 1 INDEX". Results
// cover the yard's default spawn, profile and equipment at a 50 ms time step.
// Mean HP includes defeats (zero HP). Rounds count the opening turn as 1.
const assert = require('node:assert/strict');
const { yard } = require('./yard.cjs');
const techniques = ['Strong Punch', 'Jab', 'Strong Kick'];
const usage = 'node tools/simulate.cjs [fightsPerMode=200] [firstIndex=1]';

function fight(technique, index) {
  // Disperse sequential indices across the unsigned 32-bit LCG state space.
  const seed = Math.imul(index, 2654435761) >>> 0;
  const {game, state, player, until} = yard(seed);
  if (technique === 'Jab') { game.aimAttack(); game.aimAttack(); }
  if (technique === 'Strong Kick') game.cycleItem();
  assert.equal(game.currentMode().name, technique);
  assert.ok(!game.currentMode().aimed && game.startCombat());
  const c = state.combat;
  // Always approach and attack if affordable. Otherwise end the turn and
  // bank the remaining AP as armor. No healing, manual movement or retreat.
  for (let step = 0; step < 200; step++) {
    until(() => !c.active || game.modal.open || game.canManage());
    if (!c.active || game.modal.open) break;
    const path = game.closePath(player.cell, c.foe.cell);
    assert.ok(path, 'Opponent unreachable');
    if (path.length + game.currentMode().ap <= c.ap) game.useActive();
    else game.endTurn();
  }
  const won = !c.active && c.foe.hp === 0 && state.hp > 0;
  const lost = c.turn === 'down' && state.hp === 0 && c.foe.hp > 0;
  assert.ok(won || lost, 'Fight stalled or ended unexpectedly');
  return {won, hp:state.hp, rounds:c.round};
}

function simulate(fightsPerMode = 200, firstIndex = 1) {
  if (![fightsPerMode, firstIndex].every(n => Number.isInteger(n) && n > 0)
      || firstIndex + fightsPerMode - 1 > 0xffffffff) {
    throw new RangeError('Use positive whole numbers within the 32-bit seed range.');
  }
  const results = techniques.map(technique => {
    let victories = 0, hp = 0, rounds = 0;
    for (let i = firstIndex; i < firstIndex + fightsPerMode; i++) {
      try {
        const result = fight(technique, i);
        victories += Number(result.won);
        hp += result.hp;
        rounds += result.rounds;
      } catch (cause) {
        throw new Error(technique + ' failed at index ' + i, { cause });
      }
    }
    return { technique, victories, defeats: fightsPerMode - victories,
      winPercent: 100 * victories / fightsPerMode,
      meanEndHP: hp / fightsPerMode, meanRounds: rounds / fightsPerMode };
  });
  return { firstIndex, fightsPerMode, totalFights: fightsPerMode * results.length, results };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === '--help') console.log(usage);
  else if (args.length > 2) { console.error(usage); process.exitCode = 2; }
  else {
    try { console.log(JSON.stringify(simulate(...args.map(Number)), null, 2)); }
    catch (error) {
      if (!(error instanceof RangeError)) throw error;
      console.error(error.message, usage);
      process.exitCode = 2;
    }
  }
}
module.exports = { simulate };
