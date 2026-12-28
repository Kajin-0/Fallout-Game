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
  const den=async()=>{
    if(here()==='den'){
      await use('part-hook','three days','Leave')
      await exit('slice')
      await use('miller','Take the heel')
      await exit('wharf')
      await use('part-roll','Take the payroll')
      await use('butch-hand','last job')
      await save('east')
    }
    if(here()==='wharf'){
      await exit('docket')
      await use('part-screen','splice','Leave')
      await exit('wharf')
      await exit('brand')
      await exit('cages')
      await save('pens')
    }
    if(here()==='cages'){
      const sold=process.env.COMMISSION==='yes'
      await use('part-cask','#cage',sold?'hand the drivers':'turn over the hook')
      await use('part-cut','Pry')
      await exit('flue')
      await use('part-scoot','turn')
      await exit('slice')
      await exit('den')
      const q=await save('heel')
      assert.equal(q.state.story.den_kellerman_resolved,sold?'sold':'free')
      assert.equal(!!q.road.events.packsQuiet,!sold)
      assert.equal(!!q.field.visit.tokens.writ,sold)
      assert(q.road.relays.den&&q.state.story.den_wire_cut)
      pass('Delivery, escape chute and separate wire',q.state.story.den_kellerman_resolved)
    }
  }
  return {klamath,den}
}
