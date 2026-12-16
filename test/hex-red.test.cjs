'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(require.resolve('../dist/' + name), 'utf8');
const red = '#ff2118', dark = '#230605';

// Collect actual canvas strokes without loading a map or atlas.
function yard() {
  const strokes = [], fills = [], handlers = {};
  const noop = () => {};
  const ctx = {
    beginPath:noop, closePath:noop, lineTo:noop, arc:noop, strokeText:noop, fillText:noop,
    save:noop, restore:noop, translate:noop, scale:noop, transform:noop, drawImage:noop, fillRect:noop,
    createRadialGradient:() => ({addColorStop:noop}),
    stroke() { strokes.push([this.strokeStyle,this.lineWidth]); },
    fill() { fills.push(this.fillStyle); }
  };
  const node = {
    style:{}, dataset:{}, getContext:() => ctx, append:noop, setAttribute:noop,
    classList:{toggle:noop}, addEventListener:(event,fn) => { handlers[event] = fn; },
    getBoundingClientRect:() => ({left:0,top:0})
  };
  const game = vm.createContext({
    document:{createElement:() => node, querySelector:() => node}, window:{addEventListener:noop},
    matchMedia:() => ({matches:false}), ResizeObserver:class {observe(){}},
    Soundscape:class {play(){}}, modal:{open:false}
  });
  const run = code => vm.runInContext(code,game);
  for (const script of ['items','unarmed','rules','combat','motion','field']) run(read(script+'.js'));
  run(`
    var state = newLoadout();
    ready = true; route = [];
    player = {...cells[0],cell:cells[0],dir:1,row:1,phase:0,moving:false};
    initCombat();
    art.sheets = Array(6).fill({});
    art.creature = Array(12).fill({width:100,height:100});
    pointer = cells[1];
  `);
  function draw(code) {
    strokes.length = fills.length = 0;
    run(code);
    return {strokes,fills};
  }
  function rightClick() {
    handlers.contextmenu({target:{closest:() => null},clientX:game.state.combat.foe.x,
      clientY:game.state.combat.foe.y,preventDefault:noop});
  }
  return {game,draw,rightClick};
}
function ring(frame) {
  const [edge,face] = frame.strokes.slice(-2);
  assert.deepEqual([edge?.[0],face?.[0]],[dark,red]);
  assert.ok(edge[1] > face[1] && face[1] > 0);
}

test('exploration, hover, walking and map use the same red keylined markers', () => {
  const {draw} = yard();
  ring(draw('unit(player,0)'));
  ring(draw('paintRoute()'));
  const route = draw('route=[cells[1],cells[2]]; player.moving=true; paintRoute()');
  ring(route);
  assert.deepEqual(route.fills,[red+'35']);
  ring(draw('unit(player,0)'));
  const map = draw('gridOn=true; sceneScale=.6; paintRoute()');
  ring(map);
  assert.equal(map.strokes[0][0],'#ffffff42');
  assert.deepEqual(map.fills,[red,red+'35']);
  ring(draw('scorpion()'));
});

test('red player ring survives attack, right-click movement, over-budget and active routes', () => {
  const {game,draw,rightClick} = yard();
  const c = game.state.combat;
  Object.assign(c,{active:true,turn:'player',attackMode:true,ap:10});
  ring(draw('unit(player,0)'));
  assert.equal(draw('paintRoute()').strokes.length,0,'attack does not preview a movement cost');
  rightClick();
  assert.equal(c.attackMode,false);
  ring(draw('paintRoute()'));
  c.ap = 0;
  ring(draw('paintRoute()'));
  rightClick();
  assert.equal(c.attackMode,true);
  ring(draw('player.moving=true; route=[cells[1]]; paintRoute()'));
  ring(draw('unit(player,0)'));
  assert.equal(c.ap,0);
});

test('combat and called-shot sights use the same red as the field', () => {
  const css = read('panel.css');
  assert.match(css,/#reticle svg\{[^}]*stroke:#230605/);
  assert.match(css,/#reticle use\{[^}]*stroke:#ff2118/);
  assert.match(css,/#field\.attack-mode\.pointing #reticle\{display:block/);
  assert.match(read('target.css'),/\.aim-scan svg\{[^}]*color:#ff2118/);
});
