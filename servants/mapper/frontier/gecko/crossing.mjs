import {narrow,low,flat,lamp,light,roof,look,door,weapon,use,talk,node,opt,leave,yes,no,flag,strut,stock} from '../author.mjs'
import {ward,heavy,cool,reserve,stage,result,open,all,any,none,claim,end} from '../settlement.mjs'

function point(b,u,v){
  const {x,y}=b.point(u,v)
  return [x,y]
}

function bank(b,u,v,count,step,key){
  for(let i=0;i<count;i++){
    const high=i%4===0
    b.on(key+'-'+i,'feed-pipe',u+i*step,v,{...low,scale:1.08,slope:-.25,foot:[60,9]})
    if(high)b.on(key+'-heel-'+i,'relay-press',u+i*step,v-.18,{...strut(0),scale:.42})
  }
}

export function crossing(root,reg){
  const b=ward(root,reg,'gecko','white','Gecko · White crossing',3192,1496)
  b.m.outage='g-out'
  b.wear(227489,(u,v,n)=>{
    if(v===8||v===14)return 'bars-floor'
    if(v===9||v===13)return 'plates'
    if(v===11)return n>.13?'steel-line':'plates'
    if(v>=10&&v<=12)return 'cement'
    if(v===6||v===16)return 'alloy'
    if(u>6&&u<10)return 'plates'
    if((v===7||v===15)&&u>=-5&&u<17)return 'steel-line'
    return n>.9?'tread':'loam'
  })
  b.m.steam=[{a:point(b,5.1,8.05),b:point(b,5.1,14.97),key:'bank',off:'g-pressure-off'}]
  for(const [v,key] of [[7.26,'west'],[15.64,'east']]){
    b.wall(key,-5,v+(key==='west'?.76:-.68),'u',Array(9).fill('safety-u'))
    bank(b,-5.2,v,20,1.18,key+'-tube')
    for(const u of [-3,1,5,10,15]){
      b.on(key+'-leg-'+(u+3),'standpipe-west',u,v,heavy)
      b.on(key+'-lamp-'+(u+3),'red-column',u+.35,v,{...strut(8),scale:.56,...reserve(111)})
    }
  }
  b.lay([
    ['watch','monitor-wheel',1.89,8.65,{...narrow,landmark:'Watch · three strokes',...cool(205),
      ...use('Return glass','The pressure needle steps twice, then surges hard on the third stroke.','g-observe','Watch')}],
    ['near','field-eye',4.97,8.49,{...narrow,...reserve(168)}],['far','round-grate',5.03,13.57,flat],
    ['fall','intake-housing',2.33,13.14,heavy],['blind','cobalt-case',8.13,9.19,heavy],
    ['dropped','bent-lantern',7.18,9.11,flat],
    ['end','sandbags-v',13.8,13.22,{...low,channels:{cover:.48}}],
    ['cutout','turbine-can',-1,9.07,narrow],['last','drive-light',16.81,9.04,{...narrow,...light()}],
    ['bell','gauge-post',-3.6,13.39,{...low,...light(),...use('Diversion bell','Three signal pipes run east, and one bell cord rings beneath a stack of empty drums.','g-bell','Examine')}],
    ['stairs','sheet-stairs',16.98,11.37,flat]
  ])
  b.floor(7,9,'chipped')
  talk(root,'g-bell','The survey guards have painted their call signs beside each bell rope. Pulling twice will lure them off the crossing and down to a dry culvert where something keeps scratching in the dark.',[
    opt('Pull the cord twice to lure the riflemen down into the culvert.',claim('g-bell',{set:{'g-diversion':true}}),'call',no('work-gecko')),
    leave('Leave the bell cord alone.')],{call:end('“Who’s on relief?” Heavy boots clatter down the lower stairs — then dissolve into a sudden, echoing snarl.'),
    used:end('The diversion bell rope is pulled taut. Nobody answers from the crossing.')},[open(yes('g-diversion'),'used')])
  b.spawn(-3.68,11.4)
  const merc={...weapon('huntingRifle',1,10,53),faction:'survey-guns',reach:8,dir:4,hp:29,xp:32}
  for(const [id,name,u,v,appearance,words] of [
    ['g-ale','Haze',11.43,10.18,'D','“We’re waiting on the company’s signal. You spot anybody who looks like they’re supposed to give one, tell them it’s nearly suppertime.”'],
    ['g-joe','Sedge',14.21,12.81,'A','“Escort duty pays by the hour. I’ve been cradling this rifle since lunch.”']
  ])b.resident(id,name,'Survey escort','Jacket',u,v,words,{...merc,appearance,when:no('g-diversion')})
  return b
}

export function sector(root,reg){
  const b=ward(root,reg,'gecko','sector','Gecko · Sector B and the return lock',2790,1536,-1)
  Object.assign(b.m,{indoor:true,outage:'g-out'})
  b.wear(2274811,(u,v,n)=>{
    if(v===10||v===15)return 'alloy'
    if(v>=4&&v<18&&u>=-4&&u<14)return n<.07?'green':'plates'
    return 'green'
  })
  const lock=b.room('inner',2,4,9,6,{style:'steel',name:'Inner deck',roof:'iron-press',floor:'plates',
    plan:{front:['view-u',door('connector','Inner lock',false,{lock:{key:'g-key',hint:'Pressure lock — only the emergency handwheel outside can release it.'}}),'view-u']}})
  lock.list([
    ['seal','vent-stack',2.22,1.17,roof()],['red','duct',6.74,1.34,roof()],
    ['header','intake-housing',1.55,1.15,heavy],['rack','link-rack',3.4,1,heavy],
    ['bed','spent-fuel',6.88,.91,{...narrow,...reserve(177)}],
    ['rig','pump-other',7.86,3.07,heavy],['flood','spill',6.92,4.17,flat],
    ['saw','shavings',3.39,3.64,flat],['tote','toolchest',1.07,4.9,low]
  ])
  b.wall('rear',-2.47,2.42,'u',['plating','plating','lab-control','plating','rivets'])
  b.wall('west',-5.46,3.01,'v',['plating-v','cross','cross'])
  bank(b,-2.22,16.52,12,1.24,'warm')
  b.wall('lip',-5.25,8,'u',['safety-u','safety-u'])
  b.wall('rail',-3.5,15.6,'u',[...Array(3).fill('safety-u'),2.5,'safety-u','safety-u','safety-u'])
  b.lay([
    ['remote','gauge-post',-.29,13.51,{...narrow,...cool(),landmark:'Listening pipe',...use('Inspection tube','An acoustic pipe carries the overhead steam whistle straight down from the catwalk.','g-remote','Listen at')}],
    ['emitter','heater-grate',6.46,11.39,flat],
    ['glass','control-bed',3.16,10.91,{...low,...cool(),landmark:'Return glass',...use('The glass','Behind the fogged oval window, a worker’s boot sole presses against the pane.','g-valve','Look through')}],
    ['wheel','pilot-valve',6.4,10.88,{...narrow,...reserve(230),landmark:'Handwheel',
      ...use('Emergency handwheel','Its heavy steel shaft runs straight through the bulkhead to the inner lock.','g-emergency','Take')}],
    ['call','callbox',10.39,10.86,{...narrow,...cool(),landmark:'Gang line',...use('Shift line','A green intercom box wired directly to the boilermakers inside.','g-line','Call on')}],
    ['tap','relay-front',8.49,14.89,{...narrow,...light(),landmark:'Tap 01',...use('Brass tap','A fresh company signal wire leads straight into an old cattle scale readout.','g-brass','Read')}],
    ['wheel-base','jet-tile',8.25,14.76,flat],['steps','square-hatch',-3.12,12.77,flat],
    ['wall','beam-stand',13.16,11.21,low],['other','monitor-wheel',11.74,14.94,low],
    ['beacon','alarm-post',-.27,8.42,{...narrow,...reserve(221)}],
    ['valve','turn-elbow',-1.77,16.55,heavy],
    ['red','red-column',11.84,16.46,{...heavy,...reserve()}],
    ['storage','gas-rack',.44,6.44,heavy],
    ['frame','upright-ctl',-2.23,6.24,{...narrow,...cool()}],
    ['plank','old-green',-.36,9.56,low],
    ['return','access-stairs',13.84,7.97,heavy]
  ])
  b.spawn(.26,11.66)
  const death={set:{'g-loss':true}}
  for(const [k,n,s,u,v,text] of [
    ['g-mina','Mina Cho','Vest',5.71,7.11,'“Pull the bottom floor screws first — I bought these boot soles myself, though the company’s still charging me rent on the heels.”'],
    ['g-lip','Birdlip','Peasant',8.05,8.1,'“Unbolting a deck plate won’t fix a leaking pipe, sure — but it’ll give me a hole big enough to crawl out of.”'],
    ['g-vic','Vic Two','Jacket',3.69,6.73,'“There used to be a first Vic. Hot boilers don’t much care how well you know the trade.”']
  ]){
    talk(root,k,text,[leave()],{lease:end('“Guards are marching us out to the Reno truck by the wet stairs. We can already hear the engine idling.”'),free:end('“Don’t tell the others about this back way out — let me be the one to show them.”'),
      work:end('“We’ll run the night shift, long as the turbine trip switch stays on our side of the door.”')},[
      open(yes('g-leased','sold'),'lease'),open(yes('g-leased','paid'),'work'),open(yes('g-letter'),'free')])
    const i=['g-mina','g-lip','g-vic'].indexOf(k)
    const muster=b.cell([5.37,7.1,3.69][i],[12.88,12.62,13.75][i])
    const away=b.cell([.85,1.65,.24][i],[11.37,12.16,12.43][i])
    const go=any(yes('g-leased','sold'),yes('g-leased','free'))
    b.at(k,n,'Leased boilermaker',s,u,v,k,{dir:2,faction:'leases',onDeath:death,ai:'flee',
      when:any({dead:k},no('g-departed')),
      shifts:[
        {kind:'work',at:0,cell:muster,dir:0,when:all(yes('g-letter'),{not:go})},
        {kind:'home',at:1,cell:away,dir:4,when:go}
      ]})
  }
  return b
}
