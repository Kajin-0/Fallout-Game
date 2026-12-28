// Personal observations on an action just taken. One deployed companion.
// Only the ordinary monitor speaks. Nothing may cut across a sworn match,
// a memorial plate, or a meeting with somebody who was left in another town.
const present={
  bex:'Trix',kess:'Roxy',jora:'Della','g-mort':'Mort',vern:'Vern'
}
export const observations={
  bex:[
    ['g-reactor','scram','Run another length of wire down there. One good tug means get out.'],
    ['g-reactor','bypass','Hell of a thing. Somebody wired a way around the cutoff and never told the shift.'],
    ['g-tap','stock','Try yelling one of those names out in the brahmin yard. See if anybody moos back.'],
    ['m-lease','hidden','Tell him to change how he walks. There’s men I could pick out in a dust storm.'],
    ['m-load','cass','Fifteen hundred caps? Hell, I’d haul it myself for that. How heavy’s a tonne, anyway?'],
    ['m-guest',true,'I’ll leave a coin in the bedding. Just let me catch some sleep.'],
    ['truck','rescued','Count ’em again. I’ll cover the back of the truck.'],
    ['lead-start',true,'The lead’s buried in the track ballast. See how clean those stones are?'],
    ['drum-open',true,'Four little lock pins. Funny how little stands between broke and rich.'],
    ['flatbed','ramp','Leave the ramp down. Might still be another prisoner inside.'],
    ['blank-notice',true,'Hold that blank Notice up to the light—look at the watermark.'],
    ['pledge-rookies',true,'If anybody asks, the truck was already running when we found it.']
  ],
  jora:[
    ['g-leased','paid','Do they actually hand the wages to the workers? I want to watch.'],
    ['m-eaten',true,'Don’t scrub the pan yet. Wait till the kids smell what’s left.'],
    ['m-lease','hidden','I’ll take the path by the back window. You stand right out front where they can see you.'],
    ['m-seated',true,'Who set all those chairs out?'],
    ['m-vote','split','Put a guard on the half that stays in town, too.'],
    ['m-vote','send','Save me some corn husks. I know a woman who makes dolls out of ’em.'],
    ['m-guest',true,'She heard every word we said out by the barn. Thin walls.'],
    ['m-load','trappers','Those trappers are going to need seed corn themselves come March.'],
    ['ore-lease','freed','I’m not shaking a man’s hand just because he finally gave me back my own day’s work.'],
    ['flatbed','ramp','Pull those boards over to the side. Give those men something to lean on.'],
    ['v-link',true,'Don’t let Vault City make one phone call for the whole creek.'],
    ['holders','families','The kids drink that water too. Somebody ought to get them a vote.']
  ],
  kess:[
    ['g-reactor','vent','I’m writing down who turned that valve.'],
    ['g-reactor','scram','There’ll be spare blankets under the stairs. Ask before we take ’em.'],
    ['g-tap','spoof','Good. Now clip the wire off short.'],
    ['m-cup',true,'We used to set an extra place like that back home. Some mornings we needed two whole tables.'],
    ['m-barn','brake','Easy now. Sit till your hands stop shaking.'],
    ['ladle','share','Damn. I was saving that for the walk back.'],
    ['yard-cut',true,'Hear the flywheel winding down? Wait for it.'],
    ['flatbed','ramp','If anybody wants to go back for the driver, I’ll go.'],
    ['clara','clinic','Keep a hand on her wrist. That cord can take a finger right off.'],
    ['clara','guide','To hell with the air filters—get up here, Clara.'],
    ['second-bell',true,'Hold the fuse a second. I want the last shift to hear that bell.'],
    ['flood',true,'No—let me be the one to tell the families.']
  ],
  'g-mort':[
    ['g-cut',true,'I’ll have to draw another door on my copy of the map.'],
    ['g-reactor','scram','Save your lamp. The first bend in the tunnel is nine steps ahead.'],
    ['g-reactor','bypass','I’ll give the bathhouse ten minutes before they jack up the price.'],
    ['g-reactor','vent','Hand me a fresh sheet—I don’t want to redraw that whole section.'],
    ['g-leased','paid','Put that coin on the other side of the ledger. Those are wages, not debt.'],
    ['m-cup',true,'At our house we turned the cup upside down so dust wouldn’t get in.'],
    ['m-corn','split','Long way round just to deliver half a load. I’ll sharpen my pencil.'],
    ['m-load','trappers','The trail up to the caves was steep enough even before the rain.'],
    ['truck','rescued','There ought to be a bridge where those tracks end.'],
    ['joint-count',true,'Two keys and still only one door out.'],
    ['lift',true,'Watch that low beam—the vibration carries straight through the floor.'],
    ['hook-read',true,'Same handwriting on both of those slips, wouldn’t you say?']
  ],
  vern:[
    ['leak',true,'When they ask about the scales, make sure you tell ’em which side was rigged.'],
    ['truck','rescued','They stop paying you the minute you leave the highway. Don’t trust the uniform.'],
    ['ore-lease','freed','Hand them the contract rider too. I don’t like the fine print down at the bottom.'],
    ['wheel-jam',true,'Ten feet of good track left, my ass—I make it nine.'],
    ['joint-count',true,'Put a witness at both ends of the line. Don’t count me twice.'],
    ['flatbed','ramp','Find that man a walking stick. Something’s wrong with his step.'],
    ['hook-read',true,'Pull a measuring tape hard enough and you can get whatever number your boss wants.'],
    ['pod-seen',true,'They used to put those life-support gauges on the outside where you could read ’em.'],
    ['v-link',true,'Let the outer stations speak first on that line.'],
    ['road-ceded',true,'They’ll send a survey crew right along with the escort. I used to walk those lines.'],
    ['trays',true,'Same rule ought to apply to the man holding the scale.'],
    ['clean-totals',true,'You know what else has to stay locked in that box.']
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
