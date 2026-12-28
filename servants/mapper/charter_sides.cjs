'use strict'
// Extended road legs using normal in-world contacts and F2.
exports.legs=function({p,assert,pass,here,use,exit,save,trip,show,read,field}){
  const klamath=async()=>{
    if(here()==='supper'){
      await trip('den','den')
      await save('flour')
    }
    if(here()==='den'){
      await trip('klamath','klamath')
      await save('trail')
    }
    if(here()==='klamath'){
      await use('part-buck','three days','Leave')
      await exit('pegs')
      await exit('bath')
      await use('part-gear','fitter')
      await exit('pegs')
      await exit('stooks')
      await exit('wart')
      await save('spring')
    }
    if(here()==='wart'){
      await exit('slough')
      await use('part-hand','steam','Leave')
      await exit('auger')
      await save('pit')
    }
    if(here()==='auger'){
      await use('part-screw','lower')
      await use('part-watch','Post the','keep')
      await exit('fume')
      await save('fume')
    }
    if(here()==='fume'){
      await use('part-rope','#slings','haul')
      await exit('auger')
      await exit('slough')
      await exit('wart')
      await exit('flats')
      await exit('klamath')
      const q=await save('ears')
      assert(q.state.story.klamath_grain_recovered&&q.state.story.trappers_returned===2&&!q.road.relays.klamath)
      pass('Cold spring via the fitting, both trappers out, no relay claim.',q.road.events.northAt)
      await trip('den','den')
      await save('fresh')
    }
  }
  return {klamath}
}
