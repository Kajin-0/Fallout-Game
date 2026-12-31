// The surface crews have no role in the siege or the water decision.
// Populate the installed streets only. No changes to authored local projects.
import {hex} from '../world.mjs'
const jobs=[
  ['bh-gate','denzil','Denzil','Gate watch',[17,22],[17,13],4,
   'Mind the wheel. We took the brake off for parts.',
   'Quiet enough to hear the grit in that bearing.',
   'Can I get past the cart?',
   'Go around the tongue. Last fellow tried climbing over. We had a good laugh after we got his leg out.'],
  ['bh-gate','tillie','Tillie','Camp cook',[12,18],[11,13],1,
   'Give that pot a stir if you go by.',
   'If the lid starts knocking, put a rock on it.',
   'How many are you feeding?',
   'Used to count heads. Now I count bowls. The man who eats six of them thought of that.'],
  ['hills','ardell','Ardell','Lamp mender',[111,171],[113,170],3,
   'Hold this up to the light for me.',
   'Wicks are dry. Best I can do till morning.',
   'What happened to the lamps?',
   'We still make them. Used to sell them with a lump of ore to prove they worked. Now you get a match.'],
  ['tailings','monroe','Monroe','Salvage miner',[18,15],[19,26],3,
   'Easy on that cable. Hear it sing?',
   'Took my gloves off an hour ago. Can still feel the rope.',
   'What do you get out of a worked-out mine?',
   'Steel. Took three men to put those rails in. Takes me and a little ghoul with a big wrench to get them back out.']
]
export function shaftCrew(maps,lines){
  const dialogues={...lines}
  const placed=maps.map(m=>{
    const actors=jobs.filter(([id])=>id===m.id).map(([,key,name,role,day,night,dir,work,rest,label,reply])=>{
      const id='bh-'+key,guard=key==='denzil'
      const {x,y}=hex(m,...day)
      dialogues[id]={nodes:{start:{text:work,choices:[{label,next:'answer'},{label:'Just passing through.'}]},
        answer:{text:reply,choices:[{label:'See you around.'}]}}}
      return {id,name,role,x,y,dir,skin:'SuperMutant',ai:guard?'guard':'idle',faction:'neutral',
        hp:guard?54:40,ac:6,dt:2,dr:12,xp:0,skills:{unarmed:guard?73:55},dialogue:id,
        examine:name+' wears a canvas patch cut from an old ore sack.',
        shifts:[{at:360,kind:'work',cell:day,dir},{at:1080,kind:'home',cell:night,dir:guard?1:4,line:rest}]}
    })
    return actors.length?{...m,actors:[...m.actors,...actors]}:m
  })
  return {maps:placed,dialogues}
}
