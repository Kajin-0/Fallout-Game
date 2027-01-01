// Run with the private M01 kit directory. Native draws from the installed
// charter. Only the test cell receives a reference value, never the kit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {book,quote} from './frontier/roads.mjs'
import {registerTraffic,roadCard} from './frontier/range.mjs'
import {deal} from './frontier/deck.mjs'
import {chart,xy,tile} from './frontier/country.mjs'
import {journey,locate} from './frontier/bearing.mjs'
import {launchWalk,watchCall} from './frontier/explore.mjs'
import {validNotice,spottingXP} from './frontier/detection.mjs'

const read=k=>JSON.parse(readFileSync(process.argv[2]+'/'+k+'.json'))
const root=read('charter-'+read('catalog').charterHash),{routes,encounters}=root
registerTraffic(routes)
const grid=chart(routes)
assert(grid.cells.every(c=>c.encounterDifficultyModifier===undefined))
// Each triple lists [seed, due minute] in order of roll -1, equal, +1.
// Ordinary traffic tests the first reservation, a later watch and a walk.
const cases={
  deck:{
    65:[[20,2120],[8,1730],[63,1828]],
    80:[[243,2034],[81,1710],[1419,2061]],
    95:[[47,1871],[428,2151],[67,2007]]
  },
  explore:{
    65:[[734,420],[1684,420],[728,420]],
    80:[[375,420],[912,420],[227,420]],
    95:[[445,420],[678,420],[304,420]]
  },
  range:{
    65:[[230,1925],[206,2549],[392,420]],
    80:[[73,1892],[195,2852],[346,420]],
    95:[[19,2036],[42,3538],[2575,420]]
  }
}
const results=[],errors=[]
for(const [caller,group] of Object.entries(cases))for(const sensor of [false,true]){
  // MASTER.DAT WORLDMAP.TXT, tile 0 and tile 2. No geographic
  // correspondence with any position in this campaign is implied.
  for(const modifier of [0,-15])for(const offset of [-1,0,1]){
    const skill=sensor?95:80,threshold=skill+modifier,roll=threshold+offset
    const [seed,due]=group[threshold][offset+1]
    const id=[caller,+sensor,modifier,offset].join('/')
    const s={story:{act1Outcome:'scandal'},caps:200,clockMin:510,
      companion:{hp:23,skills:{outdoorsman:80}},party:[{waitingZone:'city',skills:{outdoorsman:120}}],
      bag:{motionSensor:sensor?2:0}}
    const r=newRoad(seed)
    docket(r,s)
    r.known.reno=true
    const walk=due===420
    const trip=walk?launchWalk(routes,r,s,xy(routes.sites.reno),'reno'):quote(routes,r,s,'reno')
    const point=locate(journey(routes,trip),due),cell=grid.at(point)
    let c
    cell.encounterDifficultyModifier=modifier
    try{
      if(walk){
        r.survey.walked=trip.done=due
        s.clockMin+=due
        c=watchCall(root,r,s,point,46)
      }else{
        const t=book(routes,r,s,'reno','foot',(q,a,b)=>deal(encounters,q,a,b,46,true,root))
        c=t.calls.find(row=>row.due===due)
      }
    }finally{delete cell.encounterDifficultyModifier}
    assert(c&&roadCard(root,c)&&c.due===due&&!!c.family===(caller==='range'),id)
    assert(validNotice(r,JSON.parse(JSON.stringify(c))),id)
    const d=c.detection
    assert.equal(d.roll,roll,id)
    assert.deepEqual([d.kind,d.base,d.sensor,d.skill],['roll',80,sensor,skill],id)
    const observed={tile:d.tile,threshold:d.threshold,detected:c.bypass,xp:spottingXP({...c,state:'warned'})}
    const expected={tile:modifier,threshold,detected:offset<0,xp:offset<0?100-threshold:0}
    const row={id,seed,cell:tile(point),due,card:c.id,stamp:d.stamp,east:c.east,roll,observed,expected}
    results.push(row)
    if(JSON.stringify(observed)!==JSON.stringify(expected))errors.push(id)
  }
}
assert.equal(results.length,36)
console.log(JSON.stringify({results,errors}))
assert.deepEqual(errors,[])
