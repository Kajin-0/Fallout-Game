// IV-B. The crew is elected in the cellar, never teleported in through
// a missing cell. The person at the pedal is named before the last pull.
import {say,close,exit,back,choose as act,text,alive} from './counter.mjs'
import {end,current,lifeline,quote,lost,crewOpen} from './watch.mjs'
import {feeds,fitter} from './current.mjs'
import {aboard} from './march.mjs'
import {hands} from './settle.mjs'

export const ranks=x=>!x.f['crew-killed']&&lifeline(x)&&!x.f['v-cede']
function grate(x,key){
  const {f,s,t}=x
  if(!ranks(x))return close('There’s water under the wire. Nobody answers the signal. The inspection run is still open.')
  if(f.grilles)return close('Air pours down the shaft. Take the tunnel behind the cloth to the Inner Wall.')
  if(current(x)>2||f.quiet||f.withdrawn)return close('The lower lock held against you.')
  if(!f.reader)return close('Five blue holes on a metal strip. Try the inspection reader outside.')
  const folk=crewOpen(x)&&!t.chiefServant&&alive(s,'walker21')&&!t.kessDead&&!x.d.kess
  const open=(line,how,harm=0)=>{
    const set={grilles:true,arms:how,stairs:false}
    return current(x)?act(line,set,'lifted',{harm}):end(x,'B',line,set,'lifted',{harm})
  }
  return say(text(quote(x),lost(x,'stacks')?'The survivors are under the gantry at the outer pens. “Can you open it?”':
    '“They’ll ask who has the right to use the gate. We were rather hoping you’d stop it being a gate.”',
    f.oath?'You can’t take back the oath. The witness has already paid.':'No Registrar this way. No personal restoration.'),
    aboard(s,'latch')&&!f['breach-refusal']&&open('Ask him to brace the breach. Cut the wire behind him.','bearer'),
    folk&&open('Open the flood grilles for the Bell cell.','cell'),
    open('Tear out the alarm. Take the burns.', 'burn',8),exit('Try the maintenance run.'))
}
function hatches(x){
  const {f,t}=x
  if(f.grilles)return close('The men above are lifting the lock plate. They want to know who’ll hold the pumps.')
  return close('Three holes, each with a bell wire through it. The alarm hangs on the big grille.')
}
function charges(x,key,src,id){
  const {f,t}=x
  if(f['open-lock'])return close(f.warned?'When they get the last stretcher clear they let the wedges go. The break is clean.':
    'Someone bangs a tray against the underside of the grate until the ringing in your ears dies down.')
  if(!f.grilles||!ranks(x))return close('The lock pins have been painted over.')
  if(id==='stretcher-cord')return close('The first warning brings the guard. The second clears the clinic. Prime the locks before touching the bell.')
  if(current(x)>2)return close('Too late. Follow the red channel.')
  if(key==='fuse'){
    const trip=(label,warned)=>{
      const set={'open-lock':true,warned,alarm:!warned,'second-bell':warned,signal:!!(warned&&t.kess_drilled),'clinic-loss':!warned}
      return current(x)===2?act(label,set,'blast'):end(x,'B',label,set,'blast')
    }
    return say('The first ring brings a pair of boots to the grating. Somebody upstairs starts a count. “Seven beds, three we’ll have to carry.”',
      trip(t.kess_drilled?'Pass the wash signal. Clear the clinic quietly.':'Give them a second bell. Lose surprise.',true),trip('Blow it now. Leave the ward in the line of fire.',false),exit('Wait.'))
  }
  return say('“Put your hand there. Flat. That’s the pump. Say who’s going to own it.”',
    act('The shifts will vote for it. Set the charges.',{holders:'shifts'},'fuse'),
    act('Everybody who drinks. Set the charges.',{holders:'families'},'fuse'),exit())
}
function wet(x,key,source,id){
  const {d,f,here}=x
  const lanes=feeds(x).length
  if(f.mill)return close(f.sacrifice?'The valve is held. Water drips from the pedal.':'Cupboards and scraps of sheets come out below the sluice.')
  if(!f['open-lock']||current(x)!==2)return close('Water hisses on the packing.')
  if(id==='wet-hire')return say('“What am I supposed to give him back? I spent the bonus.”',
    {label:'Draw on him.',fight:true},exit('Watch the pipe.'))
  if(!ranks(x))return say('The crew never got across. A red plate on the wall points to a bare-handed cutoff under the inspection hatch.',
    end(x,'B','Get the survivors to the knife.',{bypass:true,broken:true}),exit())
  if(id==='sluice-stock'){
    if(f['steam-clear'])return close('The last rail is clear. Keep someone on the bypass.')
    const turn=(label,steam,harm=0)=>act(label,{steam,'steam-clear':true},'after',{harm})
    const escort=f.warned&&(f['rifle-cover']||f['clinic-hold']&&aboard(x.s,'latch'))
    return say(text('A lane under fire for every live relay. '+lanes+' still fed.',
      f.signal?'A wet rag hangs from the vent. The clinic is empty. No one called the sentry.':f.warned?'The warning bell cost you surprise.':'The sentry is facing the wrong way.'),
      escort&&turn(f['rifle-cover']?'Follow the rifle down the stretcher line.':'Hold the clinic exit behind the scout.','clinic'),
      d['wet-hire']&&turn('Take the gunner’s rail.','rail',lanes),
      lanes<4&&turn('Follow the dry lane under the dead repeater.','dry'),
      turn('Turn the steam on the relay conduits.','copper',f.warned&&!f.signal?2:0),
      !d['wet-hire']&&turn('Scald the gunner.','mercs'),exit('Try to get closer.'))
  }
  if(!(f['steam-clear']||d['wet-hire']))return close('You’d have to walk into the gun. The steam cock is on the near side.')
  const who=fitter(x)?'Sneed':'Gilbert'
  return say(text(who==='Sneed'?'“No, I know what it does. That’s the trouble with being the mechanic.”':
    'The volunteers have picked one of their own. Gilbert sits on his foot so the spring can’t lift it.',
    'The pedal will hold the flood back. Whoever stays will die if the engine goes down the mill.'),
    end(x,'B','Leave '+who+' on the relief. Bring up the sling.',{mill:true,sacrifice:who}),
    end(x,'B','Take everybody. The ward will flood.',{mill:true,flood:true,bypass:true}),exit('Look for another way.'))
}
function mill(x,key,source,id){
  const {f,t}=x
  if(f.quiet)return hands(x)||close('The carriers are waiting by the water boxes. The pump vote is over.')
  if(!f.mill||current(x)!==3)return close('Three white lines across the cable. The hook’s under the mill floor.')
  if(id==='millroom-speaker')return close('Hands go up. Someone says to wait till the motor stops.')
  if(!f.sacrifice||!ranks(x))return close('The mill is flooding. Only the emergency stop is left. Through the sluice door to the red knife.')
  return say(text('The bell on the engine rings, once for each tooth. It’s still bolted down.',
    f.sacrifice+' can’t come back when the cable runs. Scrap the Chief and you’re bound to the pump vote. Three years of peacekeepers. No other settlement.',
    f.oath?'The oath stands. The price was paid.':'No hearing. Your name stays on the death roll.'),
    end(x,'B','Pull the engine sled. Scrap it and release the collars.',{scrapped:true,'last-pump':true,stop:'mill'}),
    exit('Leave the clutch alone.'))
}
export const basement={
  'washback-alarm':grate,'washback-fire':hatches,'stretcher-steel':charges,'stretcher-cord':charges,
  'wet-hire':wet,'sluice-stock':wet,'sluice-relief':wet,'millroom-hook':mill,'millroom-speaker':mill
}
export function losses(x,c){
  const {t,d,f}=x
  if(c.scrapped){
    t.valve_volunteer=f.sacrifice
    if(f.sacrifice==='Sneed')t.sneedDead=true
    t.clinic_warned=!!f.warned
  }
  if(c['clinic-loss']||c.flood)t.inner_ward_lost=true
  if(c.steam==='mercs'&&!d['wet-hire'])x.api.victim?.('wet-hire')
  if(c['guard-loss']&&!d['merc-detail'])x.api.victim?.('merc-detail')
}
