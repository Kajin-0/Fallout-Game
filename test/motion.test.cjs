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

test('348 distinct cells share a single floor pivot and never reflect or resize by pose',()=>{
  const samples=new Set();
  for(let row=0;row<6;row++){
    let count=0;
    for(const [name,n] of Object.entries({idle:1,walk:8,punch:10,kick:16,guard:1,reel:1,down:1,dodge:8,hit1:6,hit2:6})){
      for(let i=0;i<n;i++){
        const index=game.clipFrame(name,(i+.25)/n);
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
  const data=require('../rig/manifest-v8.json');
  const hash=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  const seen=new Set();
  assert.deepEqual([data.width,data.height,...data.origin,data.heightRef],[320,272,160,261,202]);
  for(const [name,s] of Object.entries(data.sources)){
    assert.equal(hash(fs.readFileSync(require.resolve('../references/actors/v8/'+s.file))),s.sha256);
    for(const dir of art.sheets){
      const atlas=data.directions[dir];
      assert.equal(atlas.cells.length,58);
      for(let i=0;i<s.count;i++){
        const c=atlas.cells[s.start+i];
        assert.equal(c.name,name);
        assert.equal(c.col,i);
        assert.ok(c.wide>0&&c.tall>0&&c.left>=0&&c.top>=0);
        assert.ok(c.wide+c.left<=320&&c.tall+c.top<=272);
        seen.add([name,dir,i].join('/'));
      }
    }
  }
  assert.equal(seen.size,324);
  for(const dir of art.sheets)assert.equal(hash(read('art/courier-'+dir+'.webp')),data.directions[dir].sha256);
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
