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
    assert.equal(b.readUIntLE(24,3)+1,448*8);
    assert.equal(b.readUIntLE(27,3)+1,336*5);
  }
  assert.equal(new Set(files.map(b=>require('node:crypto').createHash('sha256').update(b).digest('hex'))).size,6);
});

test('228 distinct cells share a single floor pivot and never reflect or resize by pose',()=>{
  const samples=new Set();
  for(let row=0;row<6;row++){
    let count=0;
    for(const [name,n] of Object.entries({idle:1,walk:8,punch:10,kick:16,guard:1,reel:1,down:1})){
      for(let i=0;i<n;i++){
        const index=game.clipFrame(name,(i+.25)/n);
        assert.equal(index,count++);
        for(const h of [96,148,214]){
          const g={drawImage(sheet,sx,sy,sw,sh,x,y,w,ht){
            assert.equal(sheet,art.sheets[row]);
            assert.deepEqual([sx,sy,sw,sh],[(index%8)*448,Math.floor(index/8)*336,448,336]);
            assert.deepEqual([x,y,w,ht],[224-224*(h/222),273-273*(h/222),448*(h/222),336*(h/222)]);
            samples.add([sheet,sx,sy].join('-'));
          }};
          game.drawSuit(g,row,index,224,273,h);
        }
      }
    }
  }
  assert.equal(samples.size,228);
});
test('strikes traverse the two complete motion clips and finish on the last valid frame',()=>{
  const p={moving:false};
  for(const [kind,span,contact,start,end,hit] of [['punch',10/15,5/15,9,18,14],['kick',1,7/16,19,34,26]]){
    const c={active:true,action:{kind,t:0,span}};
    for(const [t,want] of [[0,start],[contact-.001,hit-1],[contact,hit],[span,end]]){
      c.action.t=t;
      assert.equal(game.poseFor(p,c),want);
    }
  }
});
