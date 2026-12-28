// Personal observations on an action just taken. One deployed companion.
// Only the ordinary monitor speaks. Nothing may cut across a sworn match,
// a memorial plate, or a meeting with somebody who was left in another town.
const present={
  bex:'Trix',kess:'Roxy',jora:'Della','g-mort':'Mort',vern:'Vern'
}
export const observations={
  bex:[
    ['g-reactor','scram','Run another length of wire down there. One good tug means get out.'],
    ['g-reactor','bypass','Hell of a thing. Somebody put a way around the cutoff and never told the shift.'],
    ['g-tap','stock','Try calling one of those names in the yard. Hear anybody moo?'],
    ['m-lease','hidden','Have him change how he walks. There’s men I could pick out in a dust storm.'],
    ['m-load','cass','Fifteen hundred! I’d carry it myself for that. How heavy’s a tonne?'],
    ['m-guest',true,'I’ll leave a coin in the bedding. Let me sleep a little.'],
    ['truck','rescued','Count them again. I’ll take the back of the truck.'],
    ['lead-start',true,'The lead’s in the ballast. See where the stones are clean?'],
    ['drum-open',true,'Four little pins. That’s all it costs to be rich.'],
    ['flatbed','ramp','Leave the ramp down. There might be another.'],
    ['blank-notice',true,'Look what happens when you hold it up to the light.'],
    ['pledge-rookies',true,'If he asks, the truck was running when we found it.']
  ],
  jora:[
    ['g-leased','paid','Do they hand the money to the workers? I want to watch.'],
    ['m-eaten',true,'Don’t clean the pan. Wait till the little ones smell it.'],
    ['m-lease','hidden','I’ll take the path from the back window. You stand right there and be visible.'],
    ['m-seated',true,'Who put the chairs out?'],
    ['m-vote','split','Put a guard on the half that stays, too.'],
    ['m-vote','send','Save me some husks. I know a woman makes dolls.'],
    ['m-guest',true,'She heard every word we said out by the barn. Thin walls.'],
    ['m-load','trappers','They’ll want seed themselves come March.'],
    ['ore-lease','freed','I’m not shaking hands with a man for giving back the whole of my day.'],
    ['flatbed','ramp','Get the boards over to the side. Give those men something to lean on.'],
    ['v-link',true,'Don’t let them make one call for the whole creek.'],
    ['holders','families','The children drink too. Find them a vote.']
  ],
  kess:[
    ['g-reactor','vent','I’m writing down who turned the wheel.'],
    ['g-reactor','scram','There’ll be blankets under the stairs. Ask before we take them.'],
    ['g-tap','spoof','Good. Now cut the wire off short.'],
    ['m-cup',true,'We used to leave a place like that. Some mornings we needed two tables.'],
    ['m-barn','brake','Easy. Sit till your hands stop shaking.'],
    ['ladle','share','Damn. I was saving that for the walk.'],
    ['yard-cut',true,'Listen to it run down. Wait for it.'],
    ['flatbed','ramp','If anybody wants to go back for the driver, I’ll go.'],
    ['clara','clinic','Keep a hand on her wrist. The string can take a finger.'],
    ['clara','guide','Damn the filters. Come up.'],
    ['second-bell',true,'Hold the fuse. I want the last one to hear it.'],
    ['flood',true,'No. Let me tell them.']
  ],
  'g-mort':[
    ['g-cut',true,'I’ll have to put another door on my copy.'],
    ['g-reactor','scram','Save your light. First bend is exactly nine steps.'],
    ['g-reactor','bypass','I’ll give the bathhouse ten minutes before they raise the price.'],
    ['g-reactor','vent','Take a fresh sheet. I don’t want to draw that part over.'],
    ['g-leased','paid','Write the coin down on the other side of the line. It’s wages.'],
    ['m-cup',true,'At our house we turned it over. So nothing got in.'],
    ['m-corn','split','Long way round to deliver half a load. I’ll sharpen the pencil.'],
    ['m-load','trappers','The way to the caves was steep even before the rain.'],
    ['truck','rescued','That ought to be a bridge where those tracks end.'],
    ['joint-count',true,'Two keys and still only one door.'],
    ['lift',true,'Mind the low one. It carries right through the floor.'],
    ['hook-read',true,'Same hand on both of those, wouldn’t you say?']
  ],
  vern:[
    ['leak',true,'When they ask, tell them which side the scale was leaning.'],
    ['truck','rescued','They stop paying you the minute you leave the road. Don’t believe the uniform.'],
    ['ore-lease','freed','Hand them the rider too. I don’t like that little line down there.'],
    ['wheel-jam',true,'Ten feet of good track left. I make it nine.'],
    ['joint-count',true,'Put a witness at both ends. Don’t use me twice.'],
    ['flatbed','ramp','Give the man a stick. There’s something wrong with his step.'],
    ['hook-read',true,'If you pull the tape far enough you can get either answer.'],
    ['pod-seen',true,'They used to put those little gauges on the outside. Where you could see.'],
    ['v-link',true,'Let the end stations speak first.'],
    ['road-ceded',true,'They’ll send a survey crew along with the escort. I used to go.'],
    ['trays',true,'Same rule for the man holding the scale.'],
    ['clean-totals',true,'You know what else has to stay in the box.']
  ]
}
export function aside(x,change){
  const {s,f,t,here,v}=x,cp=s.companion
  if(!here||!Object.hasOwn(observations,here)||cp?.id!==here||!cp.hp||cp.hostile||cp.waitingZone||cp.zoneId&&cp.zoneId!=='mapper-'+v.here||
    x.dead(here)||f['left-'+here]||change.oath||f.signed||t.vern_departed&&here==='vern'||t.mort_departed&&here==='g-mort'||
    t.trixBetrayed&&here==='bex'||t.dellaLeft&&here==='jora'||['jora','kess'].includes(here)&&t.soldHands)return
  for(const [key,value,line] of observations[here]){
    const mark='said-'+here+'-'+key
    if(change[key]!==value||f[mark])continue
    f[mark]=true
    x.api.note(present[here]+' · “'+line+'”')
    return
  }
}
