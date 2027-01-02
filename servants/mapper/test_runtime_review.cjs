'use strict'
const assert=require('node:assert/strict')
const {verifyRuntime}=require('./campaign_review.cjs')
const pin=require('./runtime-pin.json')

async function test(){
  const fake={url:()=>'http://127.0.0.1:1/',request:{get:async()=>({
    status:()=>200,body:async()=>Buffer.from('older installation'),dispose:async()=>{}
  })}}
  await assert.rejects(verifyRuntime(fake,{...pin,inventory:'0'.repeat(64)}),/inventory/)
  await assert.rejects(verifyRuntime(fake,{...pin,commit:'0'.repeat(40)}),/revision/)
  await assert.rejects(verifyRuntime(fake,pin),/runtime mismatch/)
  console.log('PASS wrong inventory, revision and bytes')
  if(process.argv[2]){
    const request=await require('playwright').request.newContext()
    try{
      const report=await verifyRuntime({url:()=>process.argv[2],request},pin)
      console.log('PASS installed M01',report.release,report.checked.length)
    }finally{await request.dispose()}
  }
}
test().catch(err=>{console.error(err);process.exitCode=1})
