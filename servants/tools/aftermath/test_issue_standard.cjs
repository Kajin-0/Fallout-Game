'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/cast.js','utf8')
const context={state:{profile:{sex:'female'}},window:{},femaleClaimant:()=>true,
  maleMotion:{held:()=> 'crowbar'},goods:{crowbar:{weapon:{verb:'SWING'}}},
  unarmed:()=>false,playerSkin:()=> 'Vault'}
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
