import {deployed,barred} from './march.mjs'

// Cistern. A rumor, an admission and a reconstruction settle three
// different questions. A later visit with the disk can finish the last.
export function strip(s,low=false){
  const t=s.story
  if(deployed(s)!=='kess'||barred(s,'kess'))return
  const tape=!!s.bag.connarHolotape
  const line=(text,...answers)=>({text,answers:answers.filter(Boolean)})
  const doIt=(full,short,key,value=true)=>[low?short:full,key,value]
  const beside=stand=>doIt(stand?'Stand beside her when she tells them.':'“Keep your mouth shut.” Walk away.',
    stand?'Go with.':'No. Go.', 'kess_account',stand?'stood':'alone')
  if(t.kess_account&&(t.kess_lock||!tape))return line(
    (t.kess_lock?'The last hand went through at curfew. No one sold a name.':'You have her word for the early bell. The charge still stands.')+
    (t.kess_drilled?' The wash crews can pass a warning in the dark.':' She took the news to the families alone.'))
  if(!t.kess_strip)return line('A light leaks through a bad weld. Roxy knows where to put the lamp. She said she came to the Bell after the raid.',
    doIt('Play the lamp over the weld. [One day, including the walk to the families.]','Look. [One day.]','kess_strip'))
  if(!t.kess_plane&&tape)return line('A punched strip under the brass pawl of the washing drum. The name on the suspect’s pass washed out. The last shift is still stamped on the back.',
    doIt('Lay his disk by the pump drum. Turn it by hand.','Play it. Turn.','kess_plane'))
  if(t.kess_plane&&!t.kess_stroke)return line('“Somebody sold the schedule.” The recording ends there. The drum stamps a lock time alongside the curfew bell.',
    doIt('Fit the strip to the last shift punch.','Match holes.','kess_stroke'))
  if(t.kess_stroke&&!t.kess_lock)return line('The gate was locked before the pass window opened. Roxy puts a finger through an extra hole.',
    doIt('Turn the strip over.','Other side.','kess_lock'))
  if(t.kess_lock&&t.kess_account)return line('One load of laundry. Nobody got through on it. “All those years, and he was guessing. I’ll go tell them the rest.”')
  if(!t.kess_bell)return line((t.kess_lock?'One load of laundry. Nobody got through on it. Connar was wrong. There was no traitor.':
    'A strip caught under the brass pawl. Without the recording, you can’t settle the charge.')+
    ' “I went early. Thought if I could hear the bell down there, they could hear it too.”',
    doIt('“Did you go back?”','Go back?','kess_bell'))
  return line('“I went home.” She sets the lamp down. “Guards followed the noise. Last crew never got my signal. Families ought to hear that from me.”',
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
        return update(t.kess_drilled?'The families hear her out. By morning every crew knows the second warning.':'Roxy goes to the families without you.')
      }
      go()
    }])
    if(!t.kess_bell||t.kess_account)buttons.push(['Put the lamp down.',hide])
    tell('North Overflow Cistern','The Ghost of 2268',step.text,buttons)
  }
  if(!canRest21().ok||!strip(state,low))return []
  return [['“Roxy, hold the lamp by that wash drum.”',go]]
}
