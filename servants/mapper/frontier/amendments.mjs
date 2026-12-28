// One travelling claim, one living issuer. The pipe scales are a real
// return address from all three roads. Do not create a new examiner on
// every visit, or manufacture a second copy from a repeated line.
import {node,leave,opt,end,yes,all,any,open,claim} from './lines.mjs'
import {announce} from './almanac.mjs'

export const amendments={
  inhalation:['Gecko','g-letter','“Cause of death: steam inhalation. Covers the reactor and everything in it.” Fitch blows the ink dry. “I wrote ‘prolonged exposure’ last time and the Guild sent it back.”'],
  riot:['Modoc','m-voted','“Cause of death: grain riot. The wire says Modoc held a vote.” He counts on his fingers. “Four people is a meeting. Five is a riot. You had twelve.”'],
  rail:['Redding','r-bell','“Cause of death: misadventure by rail.” He’s ruled a line through the word train. “The boxcar doesn’t even have to be moving — we finally got that settled.”']
}
const sheets=['carbon',...Object.keys(amendments)]
const two={any:sheets.flatMap((a,i)=>sheets.slice(i+1).map(b=>({tokens:{[a]:1,[b]:1}})))}
export function appendChanges(root){
  const d=root.dialogues.fitch,n=d.nodes
  const list=[]
  for(const [key,[place,,line]] of Object.entries(amendments)){
    root.tokens[key]='Signed original · '+place
    const signed='file-'+key
    list.push(opt('Read the '+place+' death sheet.',null,key,all({not:{claimed:signed}},yes('paper-'+key))))
    n[key]=node(line,opt('Fold the original into my shirt as evidence.',
      claim(signed,{tokens:{[key]:1},set:{'new-cause':key}}),'back'),leave('Give it back.'))
  }
  n.back=node('Fitch holds his hand out for the paper, waits a beat, and pulls it back.',
    opt('What else have you got in that box?',null,'stack'),leave('Go.'))
  n.stack=node('Fitch’s tin case holds three slotted death folders, with a stained rag in the bottom for messy cases.',...list,
    opt('Lay my two deaths side by side. Which one did you actually see?',null,'depose',two),
    opt('Here’s twenty caps — take me off your death-certificate rounds.',claim('last-run',{caps:-20,set:{'fitch-rest':'bought'}}),'paid'),leave())
  n.depose=node('“Neither one. I check the last town where you bought a meal and pick the likeliest local accident. Nobody at the Guild ever reads past the first page.”',
    opt('Repeat that at the next hearing, under your own name. [Speech 48 or NCR]',
      claim('last-run',{set:{'fitch-rest':'witness'}}),'witness',any({skills:{speech:48}},yes('road-bid','ncr'))),
    opt('Then we agree I’ve died twice on paper. Keep the box open.',null,'stack'),leave())
  n.paid=end('Fitch turns your brass file tag face down. “Can’t erase the first death wire, but twenty caps buys you a quiet road from my runners.”')
  n.witness=end('“Can we do it in the morning? Vault City usually doesn’t start hanging people until three.” He scribbles his witness address on the inside of your sleeve.')
  n.through=end('Fitch’s metal case is buckled shut. “A deal’s a deal — I’m done writing you up.”')
  const ready=[opt('Open the box.',null,'stack'),leave('Keep walking.')]
  n.coffee=node('“Mind if I set my coffee cup on your map?” He points to a blank patch of paper. “A clerk’s got to be careful where he leaves a mark.”',...ready)
  n.pocket=node('Fitch has clipped a little tin hook to his belt to dangle his coffee cup. “Got some fresh causes of death waiting for you.”',...ready)
  const posted=Object.keys(amendments).map(k=>yes('paper-'+k))
  d.opening.unshift(open(yes('fitch-rest','bought'),'through'),open(yes('fitch-rest','witness'),'through'),
    open(all(any(...posted),yes('fitch-cup')),'coffee'),open(any(...posted),'pocket'))
}
export function refreshChanges(session){
  const v=session.visit,f=v.flags
  for(const [key,[,flag]] of Object.entries(amendments)){
    f['paper-'+key]=!!f[flag]&&v.journal['early-grave']?.state==='done'&&!v.deaths.fitch
  }
}
export function recordChanges(r,session,update){
  const s=session.api.state,v=session.visit
  for(const [id,[place,flag]] of Object.entries(amendments)){
    if(!update[flag]||v.deaths.fitch||v.flags['fitch-rest']||r.events['mail-'+id])continue
    r.events['mail-'+id]=true
    announce(r,s.clockMin,place+' radio · Title examiner Fitch wants another word back at the pipe scales.')
  }
  if(update['fitch-rest']){
    r.events.fitchRest=update['fitch-rest']
    if(r.events.fitchRest==='bought'){
      r.events.scout=true
      announce(r,s.clockMin,'Fitch took your bribe and called his runners off your next stretch — though your original death claim is still on file.')
    }else announce(r,s.clockMin,'Fitch gave a sworn deposition admitting he faked your deaths. Keep him alive if you want him to testify at a hearing.')
  }
  if(update['new-cause']||update['fitch-copy']||update['fitch-rest']||update['fitch-dead']){
    const documents=sheets.filter(key=>v.tokens[key])
    s.story.fitchContradictions=documents.length>=2
    s.story.fitchWitness=r.events.fitchRest==='witness'&&!v.deaths.fitch&&!update['fitch-dead']
    if(update['new-cause'])announce(r,s.clockMin,'Death certificates in your pocket · '+documents.length+
      (s.story.fitchContradictions?'. Your papers contradict each other — solid proof of fraud.':'. Grab the first carbon copy from Fitch’s folding table to prove the contradiction.'))
  }
}
