// One travelling claim, one living issuer. The pipe scales are a real
// return address from all three roads. Do not create a new examiner on
// every visit, or manufacture a second copy from a repeated line.
import {node,leave,opt,end,yes,all,any,open,claim} from './lines.mjs'
import {announce} from './almanac.mjs'

export const amendments={
  inhalation:['Gecko','g-letter','“Inhalation. Covers steam and everything in it.” He blows on the ink. “I put prolonged last time. They sent it back.”'],
  riot:['Modoc','m-voted','“Grain riot. The wire says there was a vote.” He counts on his fingers. “Four people is a meeting. Five is a riot. You had twelve.”'],
  rail:['Redding','r-bell','“Misadventure by rail.” He’s ruled a line through the word train. “The car doesn’t have to be moving. We finally got that settled.”']
}
const sheets=['carbon',...Object.keys(amendments)]
const two={any:sheets.flatMap((a,i)=>sheets.slice(i+1).map(b=>({tokens:{[a]:1,[b]:1}})))}
export function appendChanges(root){
  const d=root.dialogues.fitch,n=d.nodes
  const list=[]
  for(const [key,[place,,line]] of Object.entries(amendments)){
    root.tokens[key]='Signed original · '+place
    const signed='file-'+key
    list.push(opt('Read the '+place+' sheet.',null,key,all({not:{claimed:signed}},yes('paper-'+key))))
    n[key]=node(line,opt('Fold the original into my shirt.',
      claim(signed,{tokens:{[key]:1},set:{'new-cause':key}}),'back'),leave('Give it back.'))
  }
  n.back=node('He holds his hand out. Waits. Takes his hand back.',
    opt('What else have you got?',null,'stack'),leave('Go.'))
  n.stack=node('Three slots in the box. A rag in the bottom for the bad news.',...list,
    opt('Put the two deaths side by side. Which did you see?',null,'depose',two),
    opt('Twenty dollars to take me off your rounds.',claim('last-run',{caps:-20,set:{'fitch-rest':'bought'}}),'paid'),leave())
  n.depose=node('“Neither. I take the last place you had a meal and I pick the likeliest accident. Nobody reads it twice.”',
    opt('You tell that to the next hearing. Use your own name.',
      claim('last-run',{set:{'fitch-rest':'witness'}}),'witness',any({skills:{speech:48}},yes('road-bid','ncr'))),
    opt('Then we agree there are two. Keep the box open.',null,'stack'),leave())
  n.paid=end('He turns the tag on your hook face down. “Can’t call the first one back. This buys you a quiet road.”')
  n.witness=end('“Can we do it in the morning? They don’t usually start hanging people till about three.” He writes his address on the inside of your sleeve.')
  n.through=end('His box is buckled shut. “That was the arrangement.”')
  const ready=[opt('Open the box.',null,'stack'),leave('Keep walking.')]
  n.coffee=node('“Mind if I put my cup on your map?” He points to a blank patch. “A man’s got to be careful where he makes a mark.”',...ready)
  n.pocket=node('He’s had a little tin hook put on his belt. The cup hangs from it. “Got some fresh causes for you.”',...ready)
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
    announce(r,s.clockMin,place+' radio · The examiner wants another word at the pipe scales.')
  }
  if(update['fitch-rest']){
    r.events.fitchRest=update['fitch-rest']
    if(r.events.fitchRest==='bought'){
      r.events.scout=true
      announce(r,s.clockMin,'The examiner will keep his runners off the next stretch. The claim is still on file.')
    }else announce(r,s.clockMin,'Fitch gave a deposition. A dead examiner can’t repeat it at a hearing.')
  }
  if(update['new-cause']||update['fitch-copy']||update['fitch-rest']||update['fitch-dead']){
    const documents=sheets.filter(key=>v.tokens[key])
    s.story.fitchContradictions=documents.length>=2
    s.story.fitchWitness=r.events.fitchRest==='witness'&&!v.deaths.fitch&&!update['fitch-dead']
    if(update['new-cause'])announce(r,s.clockMin,'Signed originals and carbon in your pocket · '+documents.length+
      (s.story.fitchContradictions?'. The claims disagree.':'. Get the first carbon from the folding table.'))
  }
}
