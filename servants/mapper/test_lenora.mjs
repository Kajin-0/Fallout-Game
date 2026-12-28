// Isolated scripted field routes. No campaign state or private media needed.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {field} from './field.mjs'
import {banker,bankKey} from './frontier/charter/signatures.mjs'
const query=(id,node,params={})=>{
 const {f={},d={},t={},k={},late,dispatch,dead,hostile,low,away}=params
 const x=clerk(null,{stats:{intelligence:low?2:7}})
 const {v,s,e,r,api,session}=x
 const actor=id==='voss'||id==='porter'
 const source={id,name:actor? (id==='voss'?banker:'Porter'):id,role:id==='voss'?'Sierra Escrow & Trust':''}
 Object.assign(x.f,f);Object.assign(x.d,d);Object.assign(x.k,k);Object.assign(x.t,t)
 e.bellAt=s.clockMin-720
 if(late)r.filed=s.clockMin-r.deadline*1440+360
 if(dispatch)e.dispatch=true
 if(away)v.away={voss:true}
 v.here=id==='overseer-wire'?'overseer':id==='spans-slot'?'spans':'escrow'
 session.map={id:v.here,actors:actor?[source]:[],title:v.here}
 session.area={memory:{}}
 session.zone={mapper:{scene:{}}}
 session.root.dialogues={[id]:{charter:true}}
 const capture={id,node:node||'start',state:params,visible:'',choices:[]}
 api.hide=()=>{capture.hidden=true}
 api.actor=n=>({id:n,dead:!!dead,hostile:!!hostile})
 api.show=(a,name,visible,choices,kind,back,who,route)=>Object.assign(capture,{route,visible,choices:choices.map(c=>c[0])})
 api.plate=(p,choices)=>Object.assign(capture,{visible:p.copy,plate:p.title,choices:choices.map(c=>c[0])})
 field(session).talk(id,source,node)
 return capture
}
assert.equal(banker,'Lenora Haskell')
const W='overseer-wire',A='voss',K='spans-slot'
const wf={'v-read':true,'beatrice-held':true,air:18000}
const kf={'bridge-held':true,bells:2,operation:'D'}
const routes=[]
function run(label,id,node,params,key='',note=''){
 const t=query(id,node,params);Object.assign(t,{label,key,note});routes.push(t)
 return t
}
const a=run('Before delivery',A,null,{},'case')
const b=run('Delivery',A,null,{f:{delivery:true}},'insure')
const c=run('Carbon available',A,null,{f:{delivery:true},k:{carbon:1}},'insure')
assert.equal(b.visible,c.visible);assert.equal(c.choices.length,b.choices.length+1)
const f=run('Fitch carbon',A,'fitch',{f:{delivery:true,'voss-fee':true},k:{carbon:1}},'fitch')
run('Delivery • low intelligence',A,null,{low:true,f:{delivery:true,shutters:true}},'insure')
run('Lobby • hostile',A,null,{hostile:true},'','contact refused')
run('Lobby • dead',A,null,{dead:true,d:{voss:true}},'','contact refused')
run('Dates examined','bonds-hook','turn',{},'','inspection narration')
run('Recall receipt','bonds-hook',null,{f:{delivery:true}},'','printed slip')
run('Porter','porter',null,{},'','different actor')
const call=run('The wire',W,null,{f:wf},'wire')
for(const [i,j]of [['beatrice-fled',false],['beatrice-dead',false],['ladle',true],['rail-wash',true],['rent-room',true]]){
 let flags={'v-read':true,'second-key':true,air:17132}
 if(!j)flags[i]=true
 run('Wire • '+i,W,null,{f:flags,d:j?{[i]:true}:{}},'wire')
}
run('Wire • joint roll',W,null,{f:{...wf,'joint-count':true,air:1}},'wire')
run('Table locked',W,null,{},'','prerequisite absent')
run('Disconnected',W,null,{f:{...wf,'wire-off':true}},'','circuit disabled')
run('Cut response',W,'cut',{f:wf},'','system close')
run('Offer accepted',W,'less',{f:{...wf,'driver-lost':true}},'','other branch narration')
run('Keys withheld',W,'less',{f:{'v-read':true}},'','other speaker')
run('Wire • partner free',W,null,{f:{'v-read':true}},'','Lindqvist')
run('Wire • partner asks',W,null,{f:{'v-read':true,'second-key':true}},'','Lindqvist')
run('Wire • bank gone',W,null,{f:{...wf,'voss-gone':true}},'','no answer')
run('Wire • bank dead',W,null,{f:wf,d:{voss:true}},'','no answer')
run('Second key offered',K,null,{f:kf},'','choice label')
const regular=run('Controlling interest',K,'both',{f:kf},'chair')
const delayed=run('After dispatch',K,'both',{f:kf,dispatch:true},'chair')
const edge=run('Deadline during turn',K,'both',{f:kf,late:true},'chair')
assert.notEqual(regular.visible,delayed.visible);assert.equal(delayed.visible,edge.visible)
run('Recorded bank key',K,'both',{f:{...kf,'v-sign':bankKey}},'chair')
run('Former partner unavailable',K,'both',{f:{...kf,'v-sign':'Lindqvist'},t:{lindqvist_dead:true}},'chair')
run('Former partner fled',K,'both',{f:{...kf,'v-sign':'Lindqvist','beatrice-fled':true}},'chair')
run('Writer is Lindqvist',K,'both',{f:{...kf,'v-sign':'Lindqvist'}},'','other speaker')
for(const [name,diff]of Object.entries({withdrawn:{withdrawn:true},bench:{stairs:true},oath:{oath:true},access:{'bridge-held':false},bell:{bells:1},operation:{operation:'A'},gone:{'voss-gone':true}}))
 run('Slot • '+name,K,'both',{f:{...kf,...diff}},'','unavailable')
run('Slot • dead',K,'both',{f:kf,d:{voss:true}},'','unavailable')
run('Keys turned',K,'together',{f:kf},'','display only')
run('Overseer signed',W,'roll:0',{f:{...wf,signed:true,settlement:'open'}},'','ending override')

// The private recordings are locked to these quotes. Status text may change.
const takes = {'case': ['voss', 'start', '“A case? Would you like to buy one? We don’t have yours.”'],
  'insure': ['voss', 'start', '“Lenora Haskell. If either of you dies, this is a very unfortunate case. If both of you live, I can insure the settlement as well.”'],
  'fitch': ['voss', 'fitch', '“My company advanced his fee. There’s no reason you should pay a penny of it. Give me Fitch’s address.”'],
  'wire': ['overseer-wire', 'start', '“Haskell, Sierra Escrow. I’m calling in your account.”'],
  'chair': ['spans-slot', 'both', '“I take controlling interest. You can have the chair. The chair comes with your own key.”']}
for (const {route,key,label} of routes) {
  const match=Object.entries(takes).find(([, [id,node,quote]]) =>
    route?.id===id && route.node===node && route.quote.includes(quote))
  assert.equal(match?.[0]||'',key,label)
}
assert.equal(routes.filter(x=>x.key).length,18)
assert.equal(routes.length,44)
export {routes}
