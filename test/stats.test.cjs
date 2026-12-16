'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = ['items','unarmed','rules','stats'].map(name =>
  fs.readFileSync(require.resolve('../dist/' + name + '.js'), 'utf8')).join('\n');
const { newLoadout, CharacterStats: Stats, Rules, Unarmed } = vm.runInThisContext(
  '(() => {' + src + ';return {newLoadout, CharacterStats, Rules, Unarmed}})()');

function courier(profile = {}) {
  return { ...newLoadout(), profile: { level:5, strength:8, agility:10, unarmed:75, ...profile },
    combat:{ active:false, guard:0, modes:[1,1] } };
}
const skill = (sheet,id) => sheet.skills.find(row => row.id === id);

test('sheet order, base formulas, tags and effective ratings of the station courier', () => {
  const sheet = Stats.open(courier());
  assert.equal(sheet.points, 15);
  assert.equal(sheet.special.map(s => s.code).join(' '), 'ST PE EN CH IN AG LK');
  assert.deepEqual(sheet.special.map(s => s.value), [8,5,5,5,5,10,5]);
  assert.deepEqual(sheet.special.map(s => s.rank), ['Great','Average','Average','Average','Average','Heroic','Average']);
  assert.deepEqual(sheet.skills.map(s => s.name), ['Small Guns','Big Guns','Energy Weapons','Unarmed',
    'Melee Weapons','Throwing','First Aid','Doctor','Sneak','Lockpick','Steal','Traps','Science',
    'Repair','Speech','Barter','Gambling','Outdoorsman']);
  assert.deepEqual(sheet.skills.map(s => s.value), [45,20,20,75,56,40,20,15,35,25,30,25,20,35,45,20,25,40]);
  assert.deepEqual(sheet.skills.filter(s => s.tagged).map(s => s.id), ['repair','speech','outdoorsman']);
  assert.equal(skill(sheet,'unarmed').base, 66);
  assert.equal(skill(sheet,'unarmed').formula, '30% + 2 × (AG + ST)');
  assert.equal(skill(sheet,'traps').formula, '10% + PE + AG');
  assert.ok([...sheet.special,...sheet.derived,...sheet.skills].every(s => s.description));
});

test('derived stats respect actual equipment, guard and HP, with customizable missing attributes', () => {
  const state = courier(), sheet = Stats.open(state);
  assert.deepEqual([sheet.hp,sheet.maxHP], [65,90]);
  assert.deepEqual(sheet.derived.map(s => s.value), ['25','10','225','3','0%','25%','10%','10','1','5%']);
  state.hp = 35;
  state.maxHP = 100;
  state.ac = 19;
  state.combat.guard = 3;
  assert.deepEqual([sheet.hp,sheet.maxHP,sheet.derived[0].value], [35,100,'22']);
  const other = Stats.open(state, { intelligence:8, perception:1, endurance:9, luck:2, strength:2 });
  assert.equal(other.points, 21);
  assert.equal(other.profile.strength, 8, 'an actual profile field beats a default');
  assert.equal(skill(other,'outdoorsman').value, 54);
  assert.equal(skill(other,'firstAid').value, 18);
  assert.deepEqual(other.derived.slice(5).map(s => s.value), ['45%','18%','2','3','2%']);
  assert.equal(Stats.open(courier({ skillPoints:0 }), { skillPoints:20 }).points, 0);
});

test('cost is set by current skill, through all six bands and the 300% cap', () => {
  const state = courier({ unarmed:0, skillPoints:1500 });
  const sheet = Stats.open(state);
  for (let value = 0; value < 300; value++) {
    const expected = 1 + [101,126,151,176,201].filter(n => value >= n).length;
    const before = sheet.points;
    assert.equal(skill(sheet,'unarmed').cost, expected);
    assert.ok(sheet.change('unarmed',1));
    assert.equal(sheet.points, before - expected);
    assert.equal(sheet.profile.unarmed, value+1);
  }
  assert.equal(skill(sheet,'unarmed').cost, 0);
  assert.equal(sheet.change('unarmed',1), false);
  for (let i=0; i<300; i++) assert.ok(sheet.change('unarmed',-1));
  assert.equal(sheet.points, 1500);
  assert.equal(sheet.dirty, false);
  assert.equal(sheet.change('unarmed',-1), false);
});

test('tag purchases refund exact prices across bands and at the final single percentage point', () => {
  const state = courier({ skills:{repair:99, speech:299}, skillPoints:6 });
  const sheet = Stats.open(state);
  assert.ok(sheet.change('repair',1));
  assert.equal(sheet.points,5);
  assert.equal(skill(sheet,'repair').value,101);
  assert.ok(sheet.change('repair',1));
  assert.equal(sheet.points,3);
  assert.equal(skill(sheet,'repair').value,103);
  assert.equal(sheet.change('speech',1),false);
  assert.ok(sheet.change('repair',-1));
  assert.equal(sheet.points,5);
  assert.ok(sheet.change('repair',-1));
  assert.equal(sheet.points,6);
  assert.equal(skill(sheet,'speech').step,1);
  assert.ok(sheet.change('speech',1));
  assert.equal(skill(sheet,'speech').value,300);
  assert.equal(sheet.points,0);
  assert.equal(sheet.change('repair',1),false);
  assert.ok(sheet.change('speech',-1));
  assert.equal(skill(sheet,'speech').value,299);
  assert.equal(sheet.points,6);
});

test('discarding a draft changes nothing, and prior training cannot be refunded in a later visit', () => {
  const state = courier(), before = structuredClone(state);
  const sheet = Stats.open(state);
  assert.ok(sheet.change('speech',1));
  const copy = sheet.profile;
  copy.skills.speech = 250;
  copy.tags.pop();
  copy.unarmedByLevel[5] = 3;
  assert.equal(sheet.profile.skills.speech,47);
  assert.equal(sheet.profile.tags.length,3);
  assert.equal(sheet.profile.unarmedByLevel[5],75);
  assert.deepEqual(state,before);
  assert.equal(Stats.open(state).points,15);
  assert.ok(sheet.commit());
  assert.equal(sheet.commit(),false);
  assert.equal(sheet.change('speech',1),false);
  assert.deepEqual(state.combat.modes,[1,1]);
  const next = Stats.open(state);
  assert.equal(next.points,14);
  assert.equal(skill(next,'speech').value,47);
  assert.equal(next.change('speech',-1),false);
});

test('confirmed Unarmed training affects the real chance calculation and available hand modes', () => {
  const state = courier({ unarmed:74, fastShot:true });
  const sheet = Stats.open(state);
  const modes = p => Unarmed.modes('punch',p).map(m => m.name);
  const chance = p => Rules.chance(Unarmed.modes('punch',p)[0],'body',p);
  assert.ok(sheet.change('unarmed',1));
  assert.equal(chance(state.profile),81);
  assert.deepEqual(modes(state.profile),['Strong Punch']);
  assert.deepEqual(modes(sheet.profile),['Strong Punch','Jab']);
  assert.ok(sheet.commit());
  assert.deepEqual(modes(state.profile),['Strong Punch','Jab']);
  assert.deepEqual(state.combat.modes,[0,0]);
  assert.equal(chance(state.profile),82);
  assert.equal(state.profile.skills.unarmed,75);
  assert.equal(state.profile.unarmed,75);
  assert.equal(state.profile.skillPoints,14);
  assert.equal(state.profile.fastShot,true);
});

test('presets select the original training and XP floors, preserve purchased ranks and share one budget', () => {
  const state = courier();
  const sheet = Stats.open(state);
  const levels = [[1,35,0,1000],[5,75,10000,15000],[6,80,15000,21000],
    [9,100,36000,45000],[12,115,66000,78000],[16,130,120000,136000]];
  assert.deepEqual(Stats.presets, levels.map(([level,rating]) => [level,rating]));
  for (const [level,rating,xp,next] of levels) {
    assert.ok(sheet.preset(level));
    assert.deepEqual([sheet.level,sheet.profile.unarmed,sheet.xp,sheet.nextXP], [level,rating,xp,next]);
    assert.equal(sheet.points,15);
  }
  assert.ok(sheet.change('repair',1));
  assert.ok(sheet.change('unarmed',1));
  assert.equal(sheet.points,11);
  assert.ok(sheet.preset(5));
  assert.equal(sheet.points,14);
  assert.equal(sheet.profile.skills.repair,37);
  assert.equal(sheet.change('unarmed',-1),false);
  assert.ok(sheet.change('unarmed',1));
  assert.ok(sheet.commit());
  const next = Stats.open(state);
  assert.ok(next.preset(16));
  assert.equal(next.profile.unarmed,130);
  assert.ok(next.change('unarmed',1));
  assert.ok(next.commit());
  const third = Stats.open(state);
  assert.equal(third.points,10);
  assert.ok(third.preset(5));
  assert.equal(third.profile.unarmed,76);
  assert.equal(third.profile.skills.repair,37);
  assert.ok(third.preset(16));
  assert.equal(third.profile.unarmed,131);
  assert.equal(third.points,10);
});

test('reject stale, defeated or combat edits and allow closing an unchanged sheet', () => {
  for (const block of [s => { s.combat.active = true; }, s => { s.hp = 0; }, s => { s.ending = true; }]) {
    const state = courier(), sheet = Stats.open(state);
    assert.ok(sheet.change('unarmed',1));
    block(state);
    assert.equal(sheet.locked,true);
    assert.equal(sheet.preset(16),false);
    assert.equal(sheet.change('unarmed',1),false);
    assert.equal(sheet.commit(),false);
    assert.equal(state.profile.unarmed,75);
    assert.ok(Stats.open(state).commit());
  }
  const state = courier();
  const a = Stats.open(state), b = Stats.open(state);
  assert.ok(a.change('repair',1));
  assert.ok(b.change('unarmed',1));
  assert.ok(a.commit());
  assert.equal(b.commit(),false);
  const c = Stats.open(state);
  assert.ok(c.change('unarmed',1));
  state.profile.skillPoints = 0;
  assert.equal(c.commit(),false);
  assert.equal(state.profile.skillPoints,0);
});

test('invalid inputs cannot spend points or change the active profile', () => {
  for (const fields of [{skillPoints:-1},{skillPoints:1.2},{perception:11},{xp:-1},{level:0},
    {unarmed:301},{skills:{repair:Infinity}},{tags:['repair','repair','speech']},{tags:['bogus','speech','repair']}]) {
    assert.throws(() => Stats.open(courier(fields)), RangeError);
  }
  const state = courier({xp:12456}), sheet = Stats.open(state);
  for (const [id,delta] of [['repair',0],['repair',2],['repair',-2],['__proto__',1],['bogus',1]]) {
    assert.equal(sheet.change(id,delta),false);
  }
  assert.equal(sheet.preset(7),false);
  assert.equal(sheet.preset('5'),false);
  assert.equal(sheet.xp,12456);
  assert.equal(sheet.dirty,false);
});
