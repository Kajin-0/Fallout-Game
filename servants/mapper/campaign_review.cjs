'use strict'
// Gate the recorder itself. A test screenshot, a redirect or a district
// name alone cannot establish which game the reviewer saw.
const assert=require('node:assert/strict')
const entry='frontier.html?m01=1'
async function review(ctx,options,record){
  const target=new URL(entry,ctx.url).href
  assert.equal(ctx.requestedURL,target,'Review must start directly in M01')
  assert.equal(ctx.launchURL,target,'Unexpected launch override')
  assert.equal(ctx.p.url(),target,'Review left the campaign')
  assert(!await ctx.p.evaluate(()=>window.__mapperFixture||'frontierTrial' in window),'Test harness active')
  const {requireCurrent}=await import('./frontier/current.mjs')
  requireCurrent(JSON.parse(options.raw))
  // Use the published MECH03 guard. Before it lands on main the caller
  // supplies the path to that exact module outside the working tree.
  const guard=require(process.env.M01_REVIEW_GUARD||'./review_m01.cjs')
  const receipt=await guard.check(ctx.p,{...options,step:'start'})
  await record(receipt)
  return receipt
}
module.exports={entry,review}
