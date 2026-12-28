'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const game=vm.createContext({});
vm.runInContext(fs.readFileSync(require.resolve('../dist/enclave.js'),'utf8'),game);
test('Enclave standing row follows each projected neighbor clockwise',()=>{
 const vectors=[[42,-40],[84,0],[42,40],[-42,40],[-84,0],[-42,-40]];
 vectors.forEach(([x,y],i)=>assert.equal(game.enclaveHeading(x,y),i));
 assert.throws(()=>game.enclaveFrames({naturalWidth:2048,naturalHeight:2048}));
});
test('Enclave turnaround is the supplied six-view alpha sheet',()=>{
 const data=fs.readFileSync(require.resolve('../dist/art/Male_Enclave_Ref_trans.webp'));
 assert.equal(require('node:crypto').createHash('sha256').update(data).digest('hex'),'b63b250d4a3f9709f75f39007759833bfe834fb1036f6ef7d13eeba2cf49248b');
});

test('all six alpha views land on the same floor with no polygon clipping',()=>{
 const img={naturalWidth:256,naturalHeight:2048};
 const draws=[];
 game.document={createElement:()=>({getContext:()=>({drawImage:(sheet,x,y)=>{
   assert.equal(sheet,img);draws.push([x,y]);
 }})})};
 const frames=game.enclaveFrames(img);
 assert.equal(frames.length,6);
 for(const c of frames)assert.deepEqual([c.width,c.height],[256,336]);
 assert.deepEqual(draws,[[0,-12],[-1,-347],[0,-697],[0,-1037],[0,-1366],[0,-1719]]);
});
