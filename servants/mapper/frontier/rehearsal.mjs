// A disposable F5 rehearsal starts at the edited map. Use the normal field
// rules per crossing, without a live save writer or campaign-side effects.
import {bind} from './charter/story.mjs'
import {docket,sync} from './almanac.mjs'
import {settlementFacts,settle} from './accrual.mjs'
import {roadFacts,consequences} from './stops.mjs'
import {newRoad} from './records.mjs'
export function rehearsal(s){
  const road=newRoad(227404)
  const app={root:s.root,active:{road},checkpoint(){}}
  s.entered=()=>{
    const state=s.api.state
    if(road.filed==null){
      state.story??={}
      state.story.act1Outcome||='reformist'
      docket(road,state)
    }
    road.at=s.map.site||'city'
    sync(road,state.clockMin)
    roadFacts(app,s)
    settlementFacts(app,s)
  }
  s.applied=e=>{
    consequences(app,s,e)
    settle(app,s,e)
  }
  bind(s,road)
  s.openRoad=()=>s.api.note('Field rehearsal. Use local crossings or return to World → Play saved project for road travel.')
}
