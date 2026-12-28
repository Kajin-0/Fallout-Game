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
  if(!ranks(x))return close('Water pools beneath the alarm wire, and nobody answers your signal. The maintenance inspection run is still open.')
  if(f.grilles)return close('Fresh air pours down the shaft—follow the service tunnel behind the hanging cloth toward the Inner Wall.')
  if(current(x)>2||f.quiet||f.withdrawn)return close('The lower flood lock held shut against you.')
  if(!f.reader)return close('Five blue punched holes mark a metal strip—seat your cylinder at the inspection reader outside first.')
  const folk=crewOpen(x)&&!t.chiefServant&&alive(s,'walker21')&&!t.kessDead&&!x.d.kess
  const open=(line,how,harm=0)=>{
    const set={grilles:true,arms:how,stairs:false}
    return current(x)?act(line,set,'lifted',{harm}):end(x,'B',line,set,'lifted',{harm})
  }
  return say(text(quote(x),lost(x,'stacks')?'The surviving workers huddle beneath the gantry by the outer pens. “Can you pop the grille?”':
    '“The council’ll argue over who owns the gate—we were rather hoping you’d stop it being a gate at all.”',
    f.oath?'You can’t take back your sworn oath—your witness has already paid the price.':'No Registrar sits down here—this path won’t restore your personal record.'),
    aboard(s,'latch')&&!f['breach-refusal']&&open('Ask Latch to brace the breach while you cut the wire behind him.','bearer'),
    folk&&open('Open the flood grilles for Roxy’s Bell cell.','cell'),
    open('Tear out the alarm wire by hand and eat the electrical burn. (8 HP)', 'burn',8),exit('Try the maintenance run instead.'))
}
function hatches(x){
  const {f,t}=x
  if(f.grilles)return close('The workers above are prying up the lock plate—they want to know who’s holding the pumps.')
  return close('Three drilled ports, each threaded with a bell wire; the main alarm box hangs right on the flood grille.')
}
function charges(x,key,src,id){
  const {f,t}=x
  if(f['open-lock'])return close(f.warned?'The moment the last clinic stretcher clears the hall, they kick the wedges free—a clean breach.':
    'Someone bangs a metal tray against the underside of the grate until the blast ringing in your ears fades.')
  if(!f.grilles||!ranks(x))return close('The lock pins have been painted solid shut.')
  if(id==='stretcher-cord')return close('The first bell alerts the guards; the second clears the clinic ward. Prime the breach charges before touching the bell.')
  if(current(x)>2)return close('Too late for charges—follow the red emergency channel.')
  if(key==='fuse'){
    const trip=(label,warned)=>{
      const set={'open-lock':true,warned,alarm:!warned,'second-bell':warned,signal:!!(warned&&t.kess_drilled),'clinic-loss':!warned}
      return current(x)===2?act(label,set,'blast'):end(x,'B',label,set,'blast')
    }
    return say('The first alarm bell brings heavy guard boots running to the grating. Upstairs, a nurse starts counting out loud: “Seven beds—three patients we’ll have to carry.”',
      trip(t.kess_drilled?'Pass Roxy’s practiced wash signal—clear the clinic ward quietly.':'Ring a second bell to evacuate the clinic—and lose surprise.',true),trip('Blow it right now—leave the ward in the line of fire.',false),exit('Wait.'))
  }
  return say('“Put your palm flat on that pipe—feel the pumps thumping? Tell us who’s going to own them when this is over.”',
    act('The work shifts will vote to run the pumps. Set the charges.',{holders:'shifts'},'fuse'),
    act('Everybody who drinks from the line owns it. Set the charges.',{holders:'families'},'fuse'),exit())
}
function wet(x,key,source,id){
  const {d,f,here}=x
  const lanes=feeds(x).length
  if(f.mill)return close(f.sacrifice?'The relief valve pedal is pinned down, cold water dripping steadily off the iron.':'Splintered cupboards and shredded bedsheets wash out below the sluice.')
  if(!f['open-lock']||current(x)!==2)return close('High-pressure water hisses through the valve packing.')
  if(id==='wet-hire')return say('“What am I supposed to refund him? I already spent my bonus.”',
    {label:'Draw on him.',fight:true},exit('Keep an eye on the pipe.'))
  if(!ranks(x))return say('The worker crew never made it across. A red wall plate points to a bare-handed cutoff under the inspection hatch.',
    end(x,'B','Get the survivors to the red knife switch.',{bypass:true,broken:true}),exit())
  if(id==='sluice-stock'){
    if(f['steam-clear'])return close('The last firing lane is clear—just keep someone holding the bypass.')
    const turn=(label,steam,harm=0)=>act(label,{steam,'steam-clear':true},'after',{harm})
    const escort=f.warned&&(f['rifle-cover']||f['clinic-hold']&&aboard(x.s,'latch'))
    return say(text('Every still-live relay feeds an automated firing lane—'+lanes+' lanes still active.',
      f.signal?'A wet rag hangs over the vent—the clinic ward is empty, and nobody alerted the sentry.':f.warned?'The second warning bell cost you surprise.':'The mercenary sentry is facing the wrong way.'),
      escort&&turn(f['rifle-cover']?'Follow the rifleman’s cover down the stretcher ward line.':'Hold the clinic ward exit behind Latch.','clinic'),
      d['wet-hire']&&turn('Push straight down the gunner’s rail.','rail',lanes),
      lanes<4&&turn('Slip through the dry lane beneath the dead repeater.','dry'),
      turn('Blast live steam on the relay conduits.','copper',f.warned&&!f.signal?2:0),
      !d['wet-hire']&&turn('Open the pipe and Scald the mercenary gunner.','mercs'),exit('Try to get closer.'))
  }
  if(!(f['steam-clear']||d['wet-hire']))return close('Step out now and you’d have to walk straight into the gun—the steam shutoff cock sits right on your side.')
  const who=fitter(x)?'Sneed':'Gilbert'
  return say(text(who==='Sneed'?'“Oh, I know exactly what this pedal does—that’s the curse of being the mechanic.”':
    'The volunteers drew lots, and Gilbert stepped up. He wedges his boot over the relief pedal so the return spring can’t pop it.',
    'Holding that pedal stops the flood—and whoever stays on it dies the moment the engine drops down the mill.'),
    end(x,'B','Leave '+who+' on the relief pedal and bring up the sling.',{mill:true,sacrifice:who}),
    end(x,'B','Refuse—take everybody out and let the inner ward flood.',{mill:true,flood:true,bypass:true}),exit('Look for another way.'))
}
function mill(x,key,source,id){
  const {f,t}=x
  if(f.quiet)return hands(x)||close('The water carriers wait by the public boxes—the pump vote is settled.')
  if(!f.mill||current(x)!==3)return close('Three white warning lines painted across the winch cable; the wrecking hook hangs beneath the mill floor.')
  if(id==='millroom-speaker')return close('Hands shoot up around the room until someone shouts to wait for the engine to stop first.')
  if(!f.sacrifice||!ranks(x))return close('The mill floor is flooding fast—only the emergency red knife switch past the sluice door is left.')
  return say(text('The Chief’s engine bell clangs once for every gear tooth—still bolted tight to the floor.',
    f.sacrifice+' won’t make it out once the cable runs. Scrap the Chief and you lock in the workers’ pump vote—three years of peacekeepers, and no other settlement.',
    f.oath?'Your sworn oath stands; your witness already paid.':'Without a hearing, your name stays on Vault City’s death roll.'),
    end(x,'B','Pull the engine sled—Scrap it and break the collars for good.',{scrapped:true,'last-pump':true,stop:'mill'}),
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
