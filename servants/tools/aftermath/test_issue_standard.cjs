'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/cast.js','utf8')
const context={state:{profile:{sex:'female'}},window:{},femaleClaimant:()=>true,
  maleMotion:{held:()=> 'crowbar'},
  unarmed:()=>false,playerSkin:()=> 'Vault'}
// Exercise the same held-family resolver used by the blue suit in play.
vm.runInNewContext(fs.readFileSync(__dirname+'/../../data/items.js','utf8'),context)
context.goods=context.window.SERVANTS_ITEMS
vm.runInNewContext(source,context)
const hash='a'.repeat(64),rig='vf01-p06-r05'
const page={source:[133,0],standard:rig,sha256:hash,
  src:'art/takes/VaultFemale/issue-vf02-survey-'+hash.slice(0,16)+'.webp',frames:[Array(6)]}
const create=changes=>context.registeredCast({issueStandard:rig,cast:{VaultFemale:{
 'free/Idle':{...page,...changes},'stick/Idle':{...page,source:[133,32],gesture:{name:'stick/Idle'}}
}}})
for(const change of [{source:[132,0]},{standard:'old'},{frames:[Array(5)]},{src:'obsolete.webp'},{sha256:'wrong'}])
 assert.throws(()=>create(change),/issue/)
const cast=create({})
assert.equal(cast.current(),'VaultFemale')
assert.equal(cast.family('crowbar'),'stick')
assert.equal(cast.heldGesture().name,'stick/Idle')
console.log('PASS issue rig, sheet, facing, digest, class and gesture')
const run={...page,source:[133,11],frames:Array.from({length:10},()=>Array(6))}
const kick={...page,source:[133,9],frames:Array.from({length:16},()=>Array(6))}
const strides=(stride,contact)=>context.registeredCast({issueStandard:rig,cast:{VaultFemale:{
 'free/Run':{...run,stride},'free/Kick':{...kick,contact}
}}})
const marks=Array.from({length:10},()=>[.5,Array(6).fill([0,0])])
strides([1,marks],6)
assert.throws(()=>strides([1,marks],7),/event/)
for(const invalid of [[0,marks],[1,marks.slice(1)],[1,[[.5,[]],...marks.slice(1)]]])
 assert.throws(()=>strides(invalid,6),/stride/)
