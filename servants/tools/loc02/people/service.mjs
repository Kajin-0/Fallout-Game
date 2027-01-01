import assert from 'node:assert/strict'

const end={label:'Goodbye.'}
function bind(root,a,text,choices,nodes){
  assert(!root.dialogues[a.id],'Duplicate service '+a.id)
  root.dialogues[a.id]={nodes:{start:{text,choices:[...choices,end]},...nodes}}
  a.dialogue=a.id
}

function clearance(root,a,unit,map){
  const counter=map.objects.find(o=>o.id===unit.visits[0].id)
  const lock=map.objects.find(o=>o.id===unit.mounts.find(m=>m.label==='LOCKER6')?.id)
  assert(counter?.action?.apply?.tokens?.['caravan-key']&&lock?.fitting,'No register and locker on the freight desk')
  root.tokens['freight-slip']='Signed waybill'
  counter.action={verb:'Sign waybill',apply:{once:'waybill',issue:'freight-slip',
    note:'Take the waybill to the stock guard outside for the cage key.'}}
  const hint='The stock guard needs a signed waybill. Try the front table.'
  for(const o of map.objects)if(o.lock?.key==='caravan-key')o.lock.hint=hint
  delete lock.action
  Object.assign(lock,{label:'Freight locker',container:true,examine:'A freight seal hangs over the latch.',
    lock:{key:'caravan-key',scripted:true,hint},contents:{bag:{meatJerky:2},caps:3}})
  bind(root,a,'Cage, locker, loading bay. One key and my neck if you lose it.',[
    {label:'Can I get the freight key?',test:{tokens:{'freight-slip':1}},fail:'denied',
      when:{not:{claimed:'cage'}},apply:{once:'cage',issue:'caravan-key',note:'The guard hands over the freight key.'}}
  ],{denied:{text:'Sign the waybill first. Front table, just inside the trading post.',choices:[end]}})
  return {locker:lock.id,counter:counter.id,key:'caravan-key'}
}

function repair(root,a,unit,map){
  const locker=map.objects.find(o=>o.id===unit.mounts.find(m=>m.label==='LOCKER6')?.id)
  assert(locker?.fitting,'No parts locker at the machine shop')
  root.tokens['split-wrench']='Wrench with a split handle'
  delete locker.action
  Object.assign(locker,{container:true,label:'Returns',examine:'A note reads “Leave broken tools here.”',
    contents:{tokens:{'split-wrench':1}}})
  bind(root,a,'I can weld a new handle on that wrench in the returns locker. Six caps.',[
    {label:'Fix the wrench. ($6)',when:{not:{claimed:'weld'}},apply:{once:'weld',caps:-6,minutes:10,
      tokens:{'split-wrench':-1},bag:{wrench:1},note:'A sound wrench. The handle is still warm.'}}
  ])
  return {locker:locker.id}
}

export function services(root,m,d){
  const work=[]
  for(const a of m.actors){
    const service=a.workPlan?.service
    if(!service)continue
    const unit=d.units.find(u=>a.workPlan.post.startsWith(u.lot+'-'))
    assert(unit,'No site for service '+a.id)
    let fixture
    switch(service){
      case 'food':
      case 'trade':
        a.shop={bag:service==='food'?{soda:3,beer:2,iguanaOnAStick:4}:{mutatedFruit:8,healingPowder:2,rope:1},caps:49,barter:31}
        bind(root,a,service==='food'?'Cold drink? Hot lunch? Pick one.':'We have fruit, rope and powder.',[
          {label:'Let me see your stock.',trade:true}])
        break
      case 'care':
        bind(root,a,'I can patch you up for eight caps. Sit down and roll up your sleeve.',[
          {label:'Treat my wounds. ($8)',apply:{caps:-8,heal:30,minutes:12,note:'The stitches pull when you move.'}}])
        break
      case 'gate':
        fixture=clearance(root,a,unit,m)
        break
      case 'repair':
        fixture=repair(root,a,unit,m)
        break
      case 'permit':{
        const desk=m.objects.find(o=>o.id===unit.visits[0].id)
        assert(desk.action?.apply?.tokens?.['sheriff-key'])
        desk.action={verb:'Read',apply:{note:'Ask the duty officer for a search permit. A freight key is required.'}}
        for(const o of m.objects)if(o.lock?.key==='sheriff-key')o.lock.hint='Get a permit from the duty officer.'
        bind(root,a,'Here about that missing cargo? I need to see your freight key.',[
          {label:'Let me search the evidence room.',when:{not:{claimed:'permit'}},
            test:{tokens:{'caravan-key':1}},fail:'denied',apply:{once:'permit',issue:'sheriff-key'}}
        ],{denied:{text:'The stock guard issues the key at the caravan stop.',choices:[end]}})
        break
      }
      default:assert.fail('Unsupported service '+service)
    }
    work.push({id:a.id,lot:unit.lot,service,...fixture})
  }
  return work
}
