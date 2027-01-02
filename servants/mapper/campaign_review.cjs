'use strict'
// Gate the recorder itself. A test screenshot, a redirect or a district
// name alone cannot establish which game the reviewer saw.
const assert=require('node:assert/strict')
const pin=require('./runtime-pin.json')
const {createHash}=require('node:crypto')

// Compare the loopback server's actual bytes, not just caller-supplied labels.
// Historical comparisons run the reviewed guard from their own pinned checkout.
async function verifyRuntime(page,{commit,inventory}){
  assert.equal(inventory,pin.inventory,'Unapproved M01 inventory')
  assert.equal(commit,pin.commit,'M01 release revision mismatch')
  const base=new URL(page.url())
  assert(['127.0.0.1','localhost'].includes(base.hostname),'Expected local M01')
  for(const [name,expected] of Object.entries(pin.surface)){
    const response=await page.request.get(new URL('/'+name,base).href,{maxRedirects:0})
    try{
      assert.equal(response.status(),200,'Missing M01 resource '+name)
      assert.equal(createHash('sha256').update(await response.body()).digest('hex'),
                   expected,'M01 runtime mismatch '+name)
    }finally{await response.dispose()}
  }
  return {mode:'installed M01',release:pin.label,checked:Object.keys(pin.surface)}
}
const entry='frontier.html?m01=1'
async function review(ctx,options,record){
  const target=new URL(entry,ctx.url).href
  assert.equal(ctx.requestedURL,target,'Review must start directly in M01')
  assert.equal(ctx.launchURL,target,'Unexpected launch override')
  assert.equal(ctx.p.url(),target,'Review left the campaign')
  assert(!await ctx.p.evaluate(()=>window.__mapperFixture||'frontierTrial' in window),'Test harness active')
  const {requireCurrent}=await import('./frontier/current.mjs')
  requireCurrent(JSON.parse(options.raw))
  const guard=require('./review_m01.cjs')
  const receipt=await guard.check(ctx.p,{...options,step:'start'})
  receipt.runtime=await verifyRuntime(ctx.p,options)
  await record(receipt)
  return receipt
}
module.exports={entry,review,verifyRuntime}
