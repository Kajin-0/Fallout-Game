import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {talk,node,opt,leave,flag,yes,no} from './frontier/author.mjs'
import {open,end,claim} from './frontier/settlement.mjs'

function makeHarness({intelligence=6,actors=[],dialogues={},flags={},shop=false,charter=false,barterDone=false}={}){
  const root={title:'Test Town',maps:[{id:'town',title:'Test Town',actors}],dialogues,quests:{},tokens:{}}
  const visit={here:'town',seen:{},flags:{...flags},rewards:{},tokens:{},journal:{},standing:{},deaths:{},minute:600}
  const area={memory:{},containers:{},unlocked:{},disarmed:{},fired:{}}
  const state={clockMin:600,caps:100,bag:{},hp:30,maxHP:30,companion:null}
  let current=null,hidden=false,inCombat=false,barterBack=null
  const liveActors=new Map(actors.map(a=>[a.id,{id:a.id,dead:!!a.dead,hostile:!!a.hostile}]))
  const api={
    state,
    actor:id=>liveActors.get(id)||null,
    stat:k=>k==='intelligence'?intelligence:5,
    skill:()=>50,
    hide:()=>{hidden=true;current=null},
    show:(heading,title,copy,choices,kind,back,actor,route)=>{
      hidden=false
      current={heading,title,copy,choices,kind,back,actor,route}
    },
    plate:(plate,choices)=>{hidden=false;current={plate,choices}},
    barter:(key,actor,done)=>{barterBack=done;current={barter:true,key,actor}},
    battle:()=>inCombat,
    fight:actor=>{inCombat=true;if(actor)actor.hostile=true},
    join:(actor)=>{state.companion={id:actor.id}},
    warn:()=>{},
    note:()=>{},
    clock:()=>'Day 1 · 10:00',
    item:id=>id,
    time:m=>{state.clockMin+=m;visit.minute+=m},
    hurt:()=>{},
    xp:()=>{},
    canRest:()=>true,
    free:()=>true,
    map:()=>{},
    party:()=>{},
    storage:()=>{},
    door:()=>{},
    refresh:()=>{},
    distance:()=>0
  }
  const session={root,visit,area,map:root.maps[0],zone:{mapper:{scene:{ids:new Map()}}},api}
  const f=field(session)
  const click=pattern=>{
    assert(current,'No open dialogue')
    const match=current.choices.find(([label])=>typeof pattern==='string'?label.includes(pattern):pattern.test(label))
    assert(match,'Missing choice '+pattern+' in '+JSON.stringify(current.choices.map(c=>c[0])))
    match[1]()
  }
  return {
    session,f,visit,state,liveActors,
    get current(){return current},
    get hidden(){return hidden},
    setCombat(v){inCombat=v},
    closeBarterTalk(){assert(barterBack);const fn=barterBack;barterBack=null;fn()},
    click
  }
}

test('NPC dialogue stays open across multiple questions without re-greeting or inflating visit.seen',()=>{
  const root={dialogues:{}}
  talk(root,'g-lenny','“I’m booked solid till the shift turns over.”',[
    opt('What’s under the table leg?',flag('g-pay'),'pay'),
    opt('Can you patch me up?',{heal:10},'care'),
    {label:'Let’s trade.',trade:true},
    leave()
  ],{
    pay:end('“Six weeks of unpaid company power chits.”'),
    care:end('“Keep that bandage dry.”')
  })
  const lenny={id:'g-lenny',name:'Lenny',role:'Medic',dialogue:'g-lenny',shop:{caps:100,bag:{}}}
  const h=makeHarness({actors:[lenny],dialogues:root.dialogues})
  h.f.talk('g-lenny',lenny)
  assert.equal(h.visit.seen['g-lenny'],1)
  assert(h.current.copy.includes('booked solid'))
  assert(!h.current.choices.some(([l])=>l.includes('something else')))

  h.click('under the table leg')
  assert.equal(h.visit.flags['g-pay'],true)
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Can I ask you something else?','Leave.'])

  h.click('something else')
  assert.equal(h.visit.seen['g-lenny'],1,'Returning to hub must not inflate visit.seen')
  assert.equal(h.current.copy,'“What else?”','Returning to unchanged hub uses concise continuation line')
  assert.equal(h.current.route.quote,'“What else?”')

  h.click('patch me up')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Can I ask you something else?','Leave.'])

  h.click('something else')
  h.click('Let’s trade')
  assert(h.current.barter)
  h.closeBarterTalk()
  assert.equal(h.visit.seen['g-lenny'],1,'Returning from Barter TALK must not inflate visit.seen')
  assert.equal(h.current.copy,'“What else?”')

  h.click('Walk away')
  assert.equal(h.hidden,true)
})

test('Low-INT uses concise More? return label and intermediate branches put continue before exit',()=>{
  const root={dialogues:{}}
  talk(root,'g-darius','“Save me a seat.”',[
    opt('Who do you work for?',null,'coat'),
    opt('Tell me the terms.',null,'terms'),
    leave()
  ],{
    coat:node('“Company survey coat.”',opt('Fine — terms.',null,'terms'),leave()),
    terms:node('“Twelve hundred caps.”',opt('Where’s the tap?',null,'tap'),leave('I’ll think about it.')),
    tap:end('“Down the catwalk.”')
  })
  const darius={id:'g-darius',name:'Darius',role:'Contractor',dialogue:'g-darius'}
  const h=makeHarness({intelligence:2,actors:[darius],dialogues:root.dialogues})
  h.f.talk('g-darius',darius)
  h.click('Tell me the terms')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Where’s the tap?','More?','I’ll think about it.'])
  h.click('Where’s the tap')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['More?','Leave.'])
  h.click('More?')
  assert.equal(h.current.copy,'“What else?”')
})

test('Exhausted hubs, single-option loops, props, alarms, and explicit forced exits do not offer continue',()=>{
  const root={dialogues:{}}
  talk(root,'g-darius','“Save me a seat.”',[
    opt('Who do you work for?',null,'coat'),
    opt('Sign the paper.',claim('g-sale',{set:{'g-title':'empty'}}),'chairs'),
    leave()
  ],{
    coat:end('“Company.”'),
    chairs:end('Darius sends a runner to the gate.'),
    signed:end('“Try the work pen.”')
  },[open(yes('g-title','empty'),'signed')])

  talk(root,'voss','“Lenora Haskell.”',[
    opt('Show carbon.',{set:{'voss-fee':true}},'fitch'),
    leave()
  ],{fitch:end('“Give me Fitch’s address.”')})

  talk(root,'ambusher','“Hand over your pack.”',[
    opt('Ask who sent them.',null,'who'),
    opt('Kick the lamp.',{alarm:'ambush'},'fight'),
    opt('Insult them.',null,'dismiss'),
    leave()
  ],{
    who:end('“None of your business.”'),
    fight:end('The gunner opens fire!'),
    dismiss:{...end('“Get out of my sight.”'),forceExit:true}
  })

  talk(root,'table-leg','A soaked bundle of chits.',[
    opt('Pull a chit.',flag('chit'),'out',no('chit')),
    opt('Count the dates.',null,'dates'),
    leave()
  ],{
    out:end('The table wobbles.'),
    dates:end('Six pay dates.')
  })

  const darius={id:'g-darius',name:'Darius',dialogue:'g-darius'}
  const voss={id:'voss',name:'Lenora Haskell',dialogue:'voss'}
  const ambusher={id:'ambusher',name:'Gunner',dialogue:'ambusher'}
  const prop={id:'table-leg',label:'Short table leg'}

  const h=makeHarness({actors:[darius,voss,ambusher],dialogues:root.dialogues})
  h.session.alarm=()=>{}

  // 1. Darius signing shifts hub to 'signed' (only Leave.) -> no continue button!
  h.f.talk('g-darius',darius)
  h.click('Sign the paper')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Leave.'])

  // 2. Lenora only has 'fitch' at start -> no pointless self-loop!
  h.f.talk('voss',voss)
  h.click('Show carbon')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Leave.'])

  // 3. Alarm choice -> forced exit!
  h.f.talk('ambusher',ambusher)
  h.click('Kick the lamp')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Leave.'])

  // 4. Node with forceExit -> forced exit!
  h.f.talk('ambusher',ambusher)
  h.click('Insult them')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Leave.'])

  // 5. Non-actor prop -> no continue button!
  h.f.talk('table-leg',prop)
  h.click('Count the dates')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Leave.'])
})

test('Returning to a hub whose opening state shifted shows the new opening text',()=>{
  const root={dialogues:{}}
  talk(root,'g-tess','“My sister has spare blankets.”',[
    opt('House the queue.',flag('housed'),'help',no('housed')),
    opt('Know Mina?',null,'mina'),
    leave()
  ],{
    help:end('“Sure, leave boots by the steps.”'),
    mina:end('“She’s my sister’s wife.”'),
    settled:node('“Everyone has a dry cot now.”',opt('Know Mina?',null,'mina'),leave())
  },[open(yes('housed'),'settled')])

  const tess={id:'g-tess',name:'Tess',dialogue:'g-tess'}
  const h=makeHarness({actors:[tess],dialogues:root.dialogues})
  h.f.talk('g-tess',tess)
  h.click('House the queue')
  assert.deepEqual(h.current.choices.map(c=>c[0]),['Can I ask you something else?','Leave.'])
  h.click('something else')
  assert.equal(h.current.copy,'“Everyone has a dry cot now.”','New opening state text must be shown instead of What else?')
})
