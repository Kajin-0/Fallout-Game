// Small, independent integration fixture. All interactions are ordinary
// project data, just like a JSON file authored in the desktop editor.
import * as W from './world.mjs'
import * as X from './project.mjs'
export function station(reg){
  const m={...W.blank(reg,1672,960),id:'apron',title:'Service apron',spawn:[9,16]}
  const {x,y}=W.hex(m,6,14)
  m.actors=[{x,y,id:'engineer',name:'Shift mechanic',role:'Mechanic',skin:'Jacket',appearance:'B',hp:33,
    dir:1,ai:'merchant',shop:{caps:34,bag:{ammo:3,shot:1}},dialogue:'bench',faction:'yard'}]
  m.objects=[
    {id:'storage',proto:'frame',label:'Spares cage',x:735,y:568,door:{open:false,locked:true},lock:{key:'cage',hint:'Ask at the bench.'}},
    {id:'locker',proto:'toolchest',label:'Spares',x:935,y:447,container:true,lock:{key:'cage'},contents:{tokens:{seal:1},bag:{rope:1}}},
    {id:'bypass',proto:'lever',x:423,y:652,action:{target:'storage',test:{tokens:{cage:1}},fail:'No power.'}}
  ]
  const root=X.create('station','Meter station',m)
  root.hero={bag:{pistol:1,shot:1},weapon:'pistol',rounds:5,caps:36,hour:16,hp:58}
  const below=X.addMap(root,reg,'turbine','Turbine pit',1672,960,-1)
  below.spawn=[9,16]
  below.objects=[{id:'valve',proto:'manifold',label:'Intake',x:1006,y:533,action:{dialogue:'intake'}}]
  below.indoor=true
  X.link(root,{map:'apron',id:'down',cell:[13,16],label:'Descend'},{map:'turbine',id:'up',cell:[9,16],label:'Surface'},{minutes:6})
  root.tokens={seal:'Rubber seal',cage:'Cage key'}
  const end={label:'Goodbye.'},shop={label:'Buy supplies.',trade:true}
  root.quests={leak:{title:'Leak',summary:'The intake drips.',goals:[
    {text:'Collect the seal.',done:{any:[{tokens:{seal:1}},{flags:{fitted:true}}]}},
    {text:'Fit it below.',done:{flags:{fitted:true}}}],endings:{sealed:'The floor is dry.'}}}
  root.dialogues={bench:{
    opening:[{when:{flags:{fitted:true}},node:'end'},{when:{quests:{leak:'open'}},node:'open'}],
    nodes:{
      start:{text:'The intake leaks. Want a job?',choices:[{label:'I’ll do it.',apply:{tokens:{cage:1},quest:{id:'leak',state:'open'}},next:'open'},end]},
      open:{text:'Spares in the cage. Intake below.',choices:[shop,end]},
      end:{text:'I can put the bucket away.',choices:[shop,end]}
    }},
    intake:{opening:[{when:{flags:{fitted:true}},node:'dry'}],nodes:{
      start:{text:'A steady drip.',choices:[{label:'Fit the seal.',when:{tokens:{seal:1}},
        apply:{set:{fitted:true},tokens:{seal:-1},quest:{id:'leak',state:'done',ending:'sealed'},xp:30,standing:{yard:2},minutes:11},next:'dry'},end]},
      dry:{text:'A dry joint.',choices:[end]}}}
  }
  return X.validate(root,reg)
}
