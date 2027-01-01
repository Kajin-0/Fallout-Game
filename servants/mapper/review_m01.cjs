'use strict'
// Offline Playwright review only. Never import this module into the game or a save reader.
const assert=require('node:assert/strict')
const {isDeepStrictEqual}=require('node:util')
const {createHash}=require('node:crypto')
const sha=value=>createHash('sha256').update(value).digest('hex')
const quick='servants.frontier.m01-release.frontier.r1.quick'

// Executed read-only in the actual district frame. Keep doors and resolved
// movement edges, but leave out actors, occupancy, clocks, lighting and fog.
async function geometry(){
  const session=window.mapperSession
  if(session&&(session.root.id!=='frontier'||session.root.m01!==1||session.visit.here!==session.map.id))
    throw Error('Expected an installed M01 stop')
  const z=session?.zone||SERVANTS_ZONES[ACTIVE_ZONE_ID]
  const m=z.mapper,s=m.scene,map=s.map,story=state.story
  const digest=async data=>{
    const bytes=new TextEncoder().encode(JSON.stringify(data))
    const hash=await crypto.subtle.digest('SHA-256',bytes)
    return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
  }
  const byId=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0
  const xy=c=>[c.x,c.y]
  const surface=[map.width,map.height,map.origin,map.hexY,map.elevation,
    Object.entries(map.terrain).sort(byId),map.objects.map(o=>
      [o.id,o.proto,o.x,o.y,o.scale,o.offset,o.rotation,o.group,o.onRoof]).sort(byId)]
  const edges=s.allCells.map(c=>[c.col,c.row,c.x,c.y,c.near.map(n=>[n.col,n.row]).sort(byId)])
  const collision=[s.solids.map(p=>[p.id,p.poly.map(xy)]).sort(byId),edges,
    z.exits.map(e=>[e.to,e.x,e.y,e.tiles?.map(xy)])]
  const result={district:ACTIVE_ZONE_ID,map:map.id,survey:map.survey?.source||null,
    field:session?.visit.here||null,
    flags:{workStreet:story.workStreet??null,courtBuildings:story.courtBuildings??null,
      streetLive:m.workStreet??null,buildingsLive:m.buildings??null},
    objects:map.objects.length,cells:edges.length,solids:s.solids.length}
  const camera=[offsetX,offsetY,sceneScale],playerAt=xy(player),seed=story.courtyardSeed
  const [terrainHash,collisionHash]=await Promise.all([digest(surface),digest(collision)])
  return {layout:{...result,terrainHash,collisionHash},camera,playerAt,seed,
    ...(session?{fieldCell:[player.cell.col,player.cell.row]}:{})}
}

async function inspect(page){
  const url=new URL(page.url())
  assert(url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname)&&
    url.href===url.origin+'/mapper/frontier.html?m01=1','Expected the normal M01 launch URL')
  const frame=page.mainFrame().childFrames()
  assert(frame.length===1&&frame[0].url()===url.origin+'/playtest.html?frontier=1','Expected a single campaign frame')
  assert(await page.evaluate(()=>!('frontierTrial' in window)&&document.querySelector('#starting')?.hidden&&
    document.querySelector('#host iframe')?.contentWindow===frames[0]),'Expected a ready player campaign')
  return frame[0].evaluate(geometry)
}

function approved(observed,manifest){
  const {layout}=observed
  assert(layout.flags.workStreet===true&&layout.flags.courtBuildings===true,'Legacy campaign layout')
  assert(manifest.some(row=>isDeepStrictEqual(row,layout)),
    'Unreviewed terrain, collision or live layout in '+layout.district)
  return observed
}
// Check the *input* as well as the running scene. Compatibility imports
// can set both flags while rebuilding a previously detached district.
function source(raw){
  const r=JSON.parse(raw),story=r.state?.story
  assert(r.format==='servants.frontier'&&r.version===1&&r.project==='frontier'&&
    r.revision===1&&r.charter===1&&r.m01===1&&r.streetPlan===2,'Expected a current M01 save')
  assert(story?.workStreet===true&&story.courtBuildings===true&&
    Number.isSafeInteger(story.courtyardSeed)&&story.courtyardSeed>0,'Missing current opening')
  assert(Number.isSafeInteger(r.road?.seed),'Missing road seed')
  return {save:sha(raw),edition:'M01',streetPlan:r.streetPlan,opening:story.courtyardSeed,road:r.road.seed}
}

// Call once before taking frames, at each change of map and before
// releasing buffered frames to an encoder. Pair every checkpoint.
async function check(page,{manifest,commit,inventory,raw,route,step,side,before}){
  const seen=approved(await inspect(page),manifest)
  const input=source(raw)
  assert.equal(seen.seed,input.opening,'Opening seed mismatch')
  assert.match(commit,/^[0-9a-f]{40}$/)
  assert.match(inventory,/^[0-9a-f]{64}$/)
  assert(route?.trim()&&step?.trim()&&['before','after'].includes(side),'Unlabelled review')
  if(step==='start'){
    assert.equal(sha(await page.evaluate(k=>localStorage.getItem(k),quick)),input.save,'Wrong quicksave')
    const r=JSON.parse(raw)
    if(!seen.layout.field){
      assert.equal(seen.layout.district,r.city.zoneId,'Wrong district')
      assert.deepEqual(seen.playerAt,[r.city.player.x,r.city.player.y],'Wrong return address')
    }else{
      assert.equal(seen.layout.field,r.field?.visit.here,'Wrong stop')
      assert.deepEqual(seen.fieldCell,r.field.at.cell,'Wrong stop address')
    }
  }
  const match={route,step,launcher:'/mapper/frontier.html?m01=1',input,...seen}
  if(side==='after'){
    assert.equal(before?.side,'before','Missing paired baseline')
    assert.deepEqual(match,before.match,'Inputs, geography or camera changed')
  }
  return {side,commit,inventory,match}
}
module.exports={inspect,approved,source,check}
