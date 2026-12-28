'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(require.resolve('../dist/' + name));
const art = { sheets: ['ne','e','se','sw','w','nw'] };
const game = vm.createContext({art,unarmed:id=>id==='punch'||id==='kick'});
vm.runInContext(read('motion.js').toString(),game);

test('six distinct camera headings agree with the walk row order and sheet dimensions', () => {
  assert.deepEqual([[1,-1],[1,0],[1,1],[-1,1],[-1,0],[-1,-1]].map(a=>game.heading(...a)),[0,1,2,3,4,5]);
  const files=art.sheets.map(d=>read('art/courier-'+d+'.webp'));
  for (const b of files){
    assert.equal(b.toString('ascii',8,16),'WEBPVP8X');
    assert.equal(b[20]&16,16);
    assert.equal(b.readUIntLE(24,3)+1,320*8);
    assert.equal(b.readUIntLE(27,3)+1,272*8);
  }
  assert.equal(new Set(files.map(b=>require('node:crypto').createHash('sha256').update(b).digest('hex'))).size,6);
});

test('the same neutral frame is used while exploring and waiting in combat',()=>{
  const p={moving:false};
  for(const turn of ['player','foe']){
    for(const active of [false,true])assert.equal(game.poseFor(p,{active,turn,action:null}),0);
  }
  assert.equal(game.clipFrame('guard',0),0);
});

test('348 distinct cells share a single floor pivot and never reflect or resize by pose',()=>{
  const samples=new Set();
  for(let row=0;row<6;row++){
    let count=0;
    for(const [name,n] of Object.entries({idle:1,walk:8,punch:10,kick:16,reserved:1,reel:1,down:1,dodge:8,hit1:6,hit2:6})){
      for(let i=0;i<n;i++){
        const index=name==='reserved'?35:game.clipFrame(name,(i+.25)/n);
        assert.equal(index,count++);
        for(const h of [96,148,214]){
          const g={drawImage(sheet,sx,sy,sw,sh,x,y,w,ht){
            assert.equal(sheet,art.sheets[row]);
            assert.deepEqual([sx,sy,sw,sh],[(index%8)*320,Math.floor(index/8)*272,320,272]);
            assert.deepEqual([x,y,w,ht],[160-160*(h/202),261-261*(h/202),320*(h/202),272*(h/202)]);
            samples.add([sheet,sx,sy].join('-'));
          }};
          game.drawSuit(g,row,index,160,261,h);
        }
      }
    }
  }
  assert.equal(samples.size,348);
});
test('strikes traverse the two complete motion clips and finish on the last valid frame',()=>{
  const p={moving:false};
  for(const [kind,span,contact,start,end,hit] of [['punch',10/15,4.5/15,9,18,13],['kick',1,6.5/16,19,34,25]]){
    const c={active:true,action:{kind,t:0,span}};
    for(const [t,want] of [[0,start],[contact-.045,hit-1],[contact,hit],[span,end]]){
      c.action.t=t;
      assert.equal(game.poseFor(p,c),want);
    }
  }
});

test('every supplied exposure has a bounded cell and matching source and atlas checksums',()=>{
  const data=require('../rig/manifest-v9.json');
  const v8=require('../rig/manifest-v8.json');
  const hash=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  const seen=new Set();
  assert.deepEqual([data.width,data.height,...data.origin,data.heightRef],[320,272,160,261,202]);
  for(const [name,s] of Object.entries(data.sources)){
    const updated=name==='Walk'||name==='hit2';
    const old=v8.sources[name];
    assert.equal(hash(fs.readFileSync(require.resolve('../references/actors/v8/'+old.file))),old.sha256);
    assert.equal(s.edition,updated?'v9':'v8');
    assert.equal(hash(fs.readFileSync(require.resolve('../references/actors/'+s.edition+'/'+s.file))),s.sha256);
    assert.equal(s.sha256!==old.sha256,updated);
    assert.deepEqual([s.count,s.start,s.reference],[old.count,old.start,old.reference]);
    for(const dir of art.sheets){
      const atlas=data.directions[dir];
      assert.equal(atlas.cells.length,58);
      for(let i=0;i<s.count;i++){
        const c=atlas.cells[s.start+i];
        if(!updated)assert.deepEqual(c,v8.directions[dir].cells[s.start+i]);
        assert.equal(c.name,name);
        assert.equal(c.col,i);
        const [x0,y0,x1,y1]=c.source;
        const scale=data.heightRef/s.reference;
        assert.equal(c.wide,Math.round((x1-x0+1)*scale));
        assert.equal(c.tall,Math.round((y1-y0+1)*scale));
        assert.ok(c.wide>0&&c.tall>0&&c.left>=0&&c.top>=0);
        assert.ok(c.wide+c.left<=320&&c.tall+c.top<=272);
        seen.add([name,dir,i].join('/'));
      }
    }
  }
  assert.equal(seen.size,324);
  assert.equal(hash(fs.readFileSync(require.resolve('../references/actors/v9/T51b_ref.webp'))),data.neutral.sha256);
  assert.equal(data.sources.Walk.sha256,'54c4cb931bb48c8e9e3193ee4cf2bad627c99e41e74128e38949a28cd17a9716');
  assert.deepEqual(data.walkAlpha,{poses:48,discarded:692,pixels:1124,peak:13});
  for(const dir of art.sheets){
    const {sha256,cells}=data.directions[dir];
    assert.equal(hash(read('art/courier-'+dir+'.webp')),sha256);
    assert.equal(cells[0].name,'Idle');
    assert.equal(cells[0].top+cells[0].tall,261);
    assert.ok(Math.abs(cells[0].tall-202)<=3);
    assert.deepEqual(cells[35],cells[0]);
    assert.deepEqual(cells[36],cells[47]);
    for(const c of cells.slice(52,58))assert.equal(c.top+c.tall,261);
  }
});

test('the new walk reduces frame-to-frame crown movement without displacing the boots by more than 3 px',()=>{
  const {directions,origin}=require('../rig/manifest-v9.json');
  const footfalls=[0,1,2,0,-1,0,2,0];
  const energy=tops=>tops.reduce((sum,y,i)=>sum+(y-tops[(i+1)%tops.length])**2,0);
  for(const {cells} of Object.values(directions)){
    const walk=cells.slice(1,9);
    const original=walk.map((c,i)=>origin[1]+footfalls[i]-c.tall);
    const revised=walk.map(c=>c.top);
    assert.ok(energy(revised)<energy(original));
    for(const [i,y] of revised.entries())assert.ok(Math.abs(y-original[i])<=3);
  }
});

test('all six bearings select the calibrated kick at contact and issue one result',()=>{
  const {yard}=require('../tools/yard.cjs');
  for(const [row,frame] of [6,6,5,6,5,5].entries()){
    const {game:g,player,state,sounds}=yard(1),c=state.combat;
    const p=c.foe.cell.near.find(q=>game.heading(Math.sign(c.foe.x-q.x),Math.sign(c.foe.y-q.y))===row);
    Object.assign(player,{x:p.x,y:p.y,cell:p});
    g.cycleItem();g.attackTarget();
    const a=c.action;
    assert.equal(g.strikeView(),row);
    assert.equal(a.wind,(frame+.5)/16);
    sounds.length=0;
    g.battleTick(a.wind-.001);
    assert.equal(a.contact,false);
    assert.deepEqual(sounds,['kick']);
    g.battleTick(.002);
    assert.equal(a.contact,true);
    assert.equal(game.poseFor(player,c),19+frame);
    assert.equal(sounds.length,2);
    assert.ok(['impact','critical','miss'].includes(sounds[1]));
  }
});
