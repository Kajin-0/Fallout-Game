// Optional desktop diagnostics across the two kinds of map. Keep completed
// frame summaries as plain data only, so a discarded engine can be collected.
import {recorder} from '../profile.mjs'

export function monitor(app,stall){
  const events=[],past=[]
  let current
  function mark(what,start,map){
    const end=performance.now()
    if(events.length>=128)events.shift()
    events.push({what,map,at:Math.round(start),ms:Math.round(end-start)})
  }
  function report(){
    return {format:'servants.journey-timing',version:1,events:events.slice(),past:past.slice(),active:current?.report()}
  }
  function save(e){
    if(e.key!=='F9'||e.repeat)return
    e.preventDefault()
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}))
    a.download='journey-timing-'+Date.now()+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  function finish(){
    if(current){
      current.stop()
      if(past.length===4)past.shift()
      past.push(structuredClone(current.report()))
      current=null
    }
  }
  function attach(frame,bridge){
    finish()
    const w=frame.contentWindow
    const context={
      api:bridge,
      get busy(){return app.busy||w.mapperSession?.busy},
      get visit(){return w.mapperSession?.visit||{here:bridge.location}},
      get telemetry(){return w.mapperSession?.telemetry||{errors:[],trips:[]}},
      stats:()=>w.mapperSession?.stats()||{...app.kit.stats(),motion:w.mapperBanks?.stats(),combat:w.combatStats?.()}
    }
    current=recorder(frame,{session:context,external:true,scenario:'frontier',stall})
    if(w.mapperSession)current.residents(w.mapperSession)
    w.addEventListener('keydown',save,true)
  }
  window.addEventListener('keydown',save,true)
  return {report,mark,attach,finish,residents:s=>current?.residents(s)}
}
