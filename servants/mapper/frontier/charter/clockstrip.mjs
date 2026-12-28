import {deployed,barred} from './march.mjs'

// Cistern. A rumor, an admission and a reconstruction settle three
// different questions. A later visit with the disk can finish the last.
export function strip(s,low=false){
  const t=s.story
  if(deployed(s)!=='kess'||barred(s,'kess'))return
  const tape=!!s.bag.connarHolotape
  const line=(text,...answers)=>({text,answers:answers.filter(Boolean)})
  const doIt=(full,short,key,value=true)=>[low?short:full,key,value]
  const beside=stand=>doIt(stand?'Stand beside her when she tells the families.':'“Keep your mouth shut.” Walk away.',
    stand?'Go with her.':'No. Go.', 'kess_account',stand?'stood':'alone')
  if(t.kess_account&&(t.kess_lock||!tape))return line(
    (t.kess_lock?'The last shift went through at curfew—nobody sold out a single name.':'You have Roxy’s word that she rang the bell early, though the traitor charge still stands.')+
    (t.kess_drilled?' Now every wash crew knows how to pass a warning in the dark.':' She went to break the news to the families alone.'))
  if(!t.kess_strip)return line('Light leaks through a bad weld on the wash drum, and Roxy knows right where to aim the lamp. She always claimed she joined the Bell after the 2268 raid.',
    doIt('Play the lamp over the weld. [One day, including the walk to the families.]','Shine light on seam. [One day.]','kess_strip'))
  if(!t.kess_plane&&tape)return line('A punched time strip sits wedged under the wash drum’s brass pawl. The suspect’s name washed off years ago, but the last shift timestamp is still stamped on the back.',
    doIt('Lay his disk by the pump drum and turn it by hand.','Play tape. Turn drum.','kess_plane'))
  if(t.kess_plane&&!t.kess_stroke)return line('“Somebody sold the schedule.” Connar’s recording ends right there. You notice the wash drum punches a lock time alongside the curfew bell.',
    doIt('Fit the strip against the last shift punch.','Match the holes.','kess_stroke'))
  if(t.kess_stroke&&!t.kess_lock)return line('The gate locked before the pass window even opened. Roxy pushes a fingertip through an extra punch hole.',
    doIt('Turn the strip over.','Check other side.','kess_lock'))
  if(t.kess_lock&&t.kess_account)return line('Just one load of laundry—nobody slipped through on it. “All these years, and Connar was just guessing. I’ll go tell the families the rest.”')
  if(!t.kess_bell)return line((t.kess_lock?'Just one load of laundry—nobody slipped through on it. Connar was wrong; there was never a traitor.':
    'A punched time strip sits caught under the brass pawl, but without Connar’s recording you can’t settle the traitor charge.')+
    ' “I went down early,” Roxy admits. “Figured if I could hear the bell down there, they’d hear it too.”',
    doIt('“Did you go back for them?”','Go back?','kess_bell'))
  return line('“No—I ran home.” She sets the lamp down. “The guards followed the noise, and the last crew never got my signal. The families deserve to hear that from me.”',
    beside(true),beside(false))
}
export function cistern(tell,heard){
  const low=effectiveStat2274('intelligence')<4
  function go(){
    if(window.ACTIVE_ZONE_ID!=='vcOverflowCistern'||!canRest21().ok)return hide()
    const step=strip(state,low)
    if(!step)return hide()
    const t=state.story
    const buttons=step.answers.map(([label,key,set])=>[label,()=>{
      if(t[key]||!strip(state,low)?.answers.some(a=>a[1]===key))return hide()
      t[key]=set
      if(key==='kess_strip'){advanceClock21(1440);tickChems2274()}
      if(key==='kess_plane'&&!t.kessHeardTape)heard()
      if(key==='kess_account'){
        t.kess_drilled=set==='stood'
        hide()
        return update(t.kess_drilled?'The families hear Roxy out, and by morning every wash crew knows the backup warning signal.':'Roxy heads off to face the families alone.')
      }
      go()
    }])
    if(!t.kess_bell||t.kess_account)buttons.push(['Put the lamp down.',hide])
    tell('North Overflow Cistern','The Ghost of 2268',step.text,buttons)
  }
  if(!canRest21().ok||!strip(state,low))return []
  return [['“Roxy, hold the lamp by that wash drum.”',go]]
}
