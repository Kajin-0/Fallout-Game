// Extra local replies on the live ward. The host owns approach, portraits,
// actor eligibility, the merchant books and all story choices.
const shopIds=new Set(['shops-clerk','shops-bar','shops-starch'])
export function supply(id){
  if(id==='shops-clerk')return {healingPowder:1,flare:2}
  if(id==='shops-starch')return {jacket:1}
  return {}
}
export function stall(id,shop,book){
  const key='booth-'+id
  return book(key,()=>({...structuredClone(shop.work.shop),name:shop.name,actorKey:'vcDowntown:'+id}))
}
export function counterGoods(a){
  if(a.work&&a.id==='shops-starch')a.work.shop={barter:55,caps:28,bag:{}}
  if(a.work?.shop)Object.assign(a.work.shop.bag,supply(a.id))
}
export function options(ctx){
  const {id,s,shop,low,skill,stat,blue,say,close,minutes,refresh,consume}=ctx
  if(s.story.imprisoned||s.story.vcLockdown||s.ending)return []
  const flags=s.story.townWorks??={}
  const note=s.story.citizenNotes??={}
  const list=[],done=['Thanks.',close]
  const ask=(label,text,choices=[done])=>list.push([label,()=>say(text,choices)])
  const spend=(caps,time,flag,value,reply)=>{
    if(note[flag]||s.caps<caps)return say(note[flag]?'That slip’s already stamped.':'Count it again. I can wait.',[done])
    s.caps-=caps
    note[flag]=value
    if(flag==='delivered')note.coat='returned'
    if(time)minutes(time)
    refresh()
    say(reply,[done])
  }
  const t=s.clockMin%1440
  const timer=flags['gardens-watering']
  const shopClosed=shopIds.has(id)&&(id==='shops-bar'?t<660||t>=1380:t<480||t>=1140)
  if(shopClosed)return []
  switch(id){
    case 'appeals':
    case 'copyHand':
      list.push([low?'My number?':'Where do I look up a bond?',()=>{
        s.story.registryKnown=true
        say(s.story.patronCharterFound?'Keep the original flat. Clerks here can make a whole week out of a missing corner.':
          'Here in the Commission building. Brass kiosk by the front wall. Your collar says nine. Try Drawer 09. The deputy takes statements, I take carbon copies.',[done])
      }])
      break
    case 'dutyWatch':
      ask('Where do I take a complaint about a patrol?', 'Commission office, up the avenue past Maintenance. Tell Castellano I sent you. He likes to think we get along.')
      break
    case 'cellWatch':
      ask('Who signs for the things you take?', 'Barkus signs the receipt. The green locker holds the gear. Dropping a field and opening a locker are two different switches.')
      break
    case 'supplyRunner':
      ask('Does a day pass cover deliveries?', 'Gets you up to my desk. The guard at Eight wants a medical badge. Try Hollis before you haul anything up there.')
      break
    case 'shops-clerk':{
      const stock=shop()
      const fruit=stock.bag.mutatedFruit||0
      ask(low?'Got food?':'What’s left today?',
        (fruit?'I’ve got '+fruit+' pieces of fruit. Once those go, that’s it for this crate.':'No more fruit in this crate. Winifred watches the trees along the Walk.')+
        (stock.bag.healingPowder?' One powder left. Don’t put it in the soup.':' Sold the last powder.')+
        (note.hem?' Nice cuffs. Still the side window for household rations.':' Gordon does alterations in back.'))
      break
    }
    case 'shops-starch':{
      const fee=skill('barter',40)||note.pattern?1:3
      if(note.hem)ask('How’s the new seam holding?', 'Still straight. If anybody asks, you paid for the thread. I did the rest on my own time.')
      else ask(low?'Fix sleeve?':'Citizen Material. Can you make me look the part?',
        (blue?'Blue like that shows up a block away.':'Good. Your coat covers the blue.')+
        ' I can turn the frayed cuff. I can’t turn your number into a birth certificate.',[
        ['Turn the cuff. '+fee+(fee===1?' cap':' caps')+', ten minutes.',()=>spend(fee,10,'hem',true,
          'There. Double stitch. Show that seam to the mender across the lane. She taught me before they moved her into house service.')],['I’ll keep the fray.',close]])
      break
    }
    case 'shops-bar':{
      const counter=shop()
      const price=skill('barter',45)||note.round?3:5
      ask(low?'Pop?':'The Proper Drink. What’s in the tall glass?',
        !counter.bag.soda?'Last bottle went out. If you’ve brought your own I’ll look the other way.':
        'Nuka-Cola. Let it stand three minutes and it’s a malt. Let it stand four and the head clerk calls it spoilage.',
        [...(counter.bag.soda>0?[[`Pour one now. ${price} caps.`,()=>{
          if(!counter.bag.soda||s.caps<price)return say('You’re short. Water’s free out on the Walk.',[done])
          --counter.bag.soda
          counter.caps+=price;s.caps-=price
          const hp=s.hp
          s.hp=Math.min(s.maxHP,hp+ctx.soda)
          note.round=true
          refresh()
          say('Cold enough to hurt your teeth. '+(hp<s.hp?'You recover '+(s.hp-hp)+' HP. ':'')+
            'Lyle hangs the cap on a nail. “Now I know you. Ask the grain buyer what a bottle costs out on the road.”',[done])
        }]]:[]),
        ...(s.bag.soda?[[ 'Open my own bottle.',()=>{const text=consume(s,'soda');refresh();say(text,[done])}]]:[]),
        ['Keep the glass.',close]])
      if(note.round)ask('What passes for a round here?', 'Last night a fellow stood drinks for the night shift. Ordered four glasses. One bottle. Management material.')
      break
    }
    case 'tapBuyer':
      ask('What are they charging out on the road?',note.round?
        'Two caps at the well. Eight at the crossing. Somebody says NCR wagons are taking all the water. My driver says the man at the crossing bought a second hat.':
        'Order first. Lyle can read lips, and I still owe him for Tuesday.')
      break
    case 'tapDriver':
      ask('How’s the south road?', 'Depends which end. Here they tell me the NCR needs wagons. Down there a man in a fine hat wants me to pay for standing still.')
      break
    case 'permitClerk':
      ask(low?'Medicine here?':'Where can a bonded worker get ordinary care?',
        'Lin sees people outside the Inner Gate. I account for sealed lots. Neither a counter receipt nor my good opinion gets you through the blast door.',
        [[skill('firstAid',35)||skill('doctor',25)?'What if the cold seal has lifted?':'What does the stripe mean?',
          ()=>say(skill('doctor',25)?'Exactly. A refrozen vial can look perfectly clear. Send it back. Sign your own name, not mine.':
            'If the stripe’s gone pink, leave the box shut and tell Lin. Don’t pay anybody to rub the color off.',[done])],done])
      break
    case 'assignments-relief':
      ask(low?'Whose coat?':'What happens to a coat left in the queue?',
        note.coat==='returned'?'She got her letter. Marcella kept the empty envelope. Says I can file that.':
        'Unclaimed clothing goes in the wash at six. Marcella handles pockets. She’s the one with the dry hands.')
      break
    case 'assignments-coat':
      if(t<420||t>=1080)ask('Still issuing effects?', 'Seven tomorrow. I’ve turned the pockets out for today.')
      else if(note.coat)ask('The grey coat?',note.coat==='returned'?
        'She read it twice. Then she asked me for an envelope. That’s a good sign.':'You signed for the letter. The kitchen applicant’s still waiting. Ask about the lining.')
      else ask('The Last Personal Effect. Why leave that coat out?',
        'There’s a letter sewn in the lining. The kitchen applicant says it’s hers. I have a queue, an empty inkpot and no witness. Will you ask her what color the thread is?',[
        ['I’ll carry it over, sealed.',()=>spend(0,0,'coat','held','Ask before you hand it over. The last man who claimed it said he was the coat.')],
        ['No. Keep it dry.',close]])
      break
    case 'waitingDetail':
      if(note.coat==='held')ask(low?'What thread?':'Tell me about the lining.',
        'Red thread under the left arm. My brother put the letter there. Only place I ever owned with a lock on it.',[
        ['Return the sealed letter.',()=>spend(0,0,'delivered',true,'“He got the kitchen job too.” She presses the fold flat on her knee. “Same shift. We’ll eat together.”')],
        ['Ask me again later.',close]])
      else ask('Did the assignment come through?',note.coat==='returned'?'We start together Monday. I’ve got his address now.':'No word yet. The effects clerk has my coat. I’m more worried about the pocket.')
      break
    case 'gardens-fruit':
      if(!note.fruit)ask('Fallen Fruit. Which side is public?',
        'On the bricks, it’s yours. In the flower bed, it’s mine. The kitchen girl asked for this windfall before you came along.',[
        ['Leave it for the kitchen.',()=>spend(0,0,'fruit','given','Winifred slips the fruit into a flour sack. “Go ask the cook by the garden what she makes with one apricot.”')],
        ['Take the one on the bricks.',()=>{
          if(note.fruit)return close()
          if(!ctx.carry('mutatedFruit'))return say('Put something down first. It’ll keep.',[done])
          s.bag.mutatedFruit=(s.bag.mutatedFruit||0)+1
          spend(0,0,'fruit','taken','One bruised fruit. Mind the stone. And leave my branches alone.')
        }],['Leave it there.',close]])
      else ask('Any more on the bricks?',note.fruit==='given'?'I saved her the good half. She saved me the stone.':'You got the last one. I said fallen, not shaken.')
      break
    case 'gardens-wait':
      if(s.story.murderStage===1)ask('Who keeps the gate book?', 'No book. A wire runs from the reader down to Maintenance. Ask Valerie where it ends.')
      else if(!s.story.murderOutcome&&(s.story.day>=2||s.story.metMarsh||s.story.patronCharterFound&&s.story.vault8Access))
        ask('Why leave this stretch unwatered?', 'Someone’s down by the clipped hedge. I shut the water off before it washed the tracks away.')
      ask('Why’s the path wet?',timer?'You got the ring out. My shoes and I thank you.':
        'See the short pipe between the trees? The timer’s stuck open. Pull the brass ring free before the roots drown.')
      if(timer)ask('The water’s off. What now?',note.repair==='beds'?'That new spindle clicks like a clock. I can put my bucket away.':
        'The timer needs a spindle. Ask Valerie down the hatch at Maintenance. Tell her I’ve been working nights with a bucket.')
      break
    case 'gardens-canal':
      ask('Municipal History. Was it always this tidy?',
        'In ’41 I measured the walk from the tap to the gate. They put the wall farther out in my ledger so the public side looked bigger.',[
        ['What changed?',()=>{note.past=true;say('A tap at every corner now. Same woman hauling the buckets. Ask the retired pump tender how many times we replaced that main.',[done])}],
        ['Did Gecko keep the lights on?',()=>say('I read the meters. Power came up from Gecko. Who got credit depended on which office sent the forms. Ask a caravan man who owns the road today. You’ll get two answers.',[done])],done])
      break
    case 'pumpTenant':
      ask(note.past?'Alfonso says you replaced the main.':'Did you keep the city running?',
        note.past?'We replaced the brass plate four times. You could put your ear to the same pipe today and hear Dale cursing at the timer.':
        'I kept the pumps running. Alfonso kept the figures running. He’s on the Walk, if you want the official version.')
      break
    case 'familyCook':
      ask('What’s in the pot?',note.fruit==='given'?'Apricot pudding. One fruit, twelve bowls. You can have the one where it landed.':'Water and yesterday’s crumbs. If Winifred has any windfalls, think of us.')
      break
    case 'teaHand':
      ask('Who gets the first cup?',note.repair==='wash'?'Me. With the boiler back, I can do the sheets before breakfast.':'Whoever rings first. Cold tea today. The boiler’s waiting on a part.')
      break
    case 'familyParent':
      ask('Do children choose their work here?', 'Of course. My daughter picked records over water testing. The woman who raised her asked for a transfer last spring. We’re still considering it.')
      break
    case 'tailor':
      if(note.hem)ask('Recognize the double stitch?', 'Gordon. Still pulls the second loop too tight. He’d have been a fine mender if they hadn’t made him a Citizen.')
      else ask('Can you mend a cuff?', 'Take it to Gordon. Say to turn it in twice. He gives a better price to people who know how little thread it takes.',
        [['Remember the stitch.',()=>{note.pattern=true;close()}],done])
      break
    case 'shopFitter':
      ask('Is there a repair queue?',note.repair?'Valerie’s signed the slip. It’s in the book downstairs.':'Check the diagnostic terminal downstairs. One spindle, two orders. I’m glad it’s her bench.')
      break
    case 'valerieMech':
      if(s.story.murderStage===1 && !s.story.murderClues?.doorLog)
        ask('Can you read the punch marks on this pass?', 'Four. The park reader stamps the hour. My diagnostic console keeps the other half. Pull the door log yourself. I like having a job.')
      if(note.repair)ask('How did that spindle hold?',note.repair==='beds'?'Beds are getting water by the minute again. Laundry’s still boiling shirts in pots.':'Boiler holds pressure. Dale still has the bucket shift. I owe him one.')
      else ask('Preventive Maintenance. What’s on the bench?',
        !note.scan?'Two work orders, one spindle. Read the load test on the terminal behind me. I’m not picking by the color of the paper.':
        'The Citizen beds get automatic watering or the wash crew gets hot water. One spindle. You decide whose hand turns the wheel tonight.',
        !note.scan?[done]:['wash','beds'].map(key=>[key==='wash'?'Put the wash boiler first.':'Honor the garden order.',()=>{
          const can=skill('repair',40)||!!s.bag.wrench
          say(can?'You can seat it yourself. Keep the jaws square.':'Let me do the fitting. Four caps, parts included.',[
            [can?'Fit the spindle. Fifteen minutes.':'Pay four caps for fitting. Ten minutes.',
              ()=>spend(can?0:4,can?15:10,'repair',key,key==='wash'?'The boiler gauge holds. The housekeeper gets her hot water. Tell Dale to keep the bucket.':'A neat little click. Dale’s off nights. The laundry crew will have to wait for the next casting.')],
            ['Leave the part here.',close]])
        }]).concat([['I’m not choosing.',close]]))
      break
    case 'maintTerminal':
      ask(skill('science',40)||stat('PE',7)?'Compare the paired load traces.':'Read the two outstanding work orders.',
        note.repair?'CLOSED — '+(note.repair==='wash'?'Laundry pressure normal. Garden on manual.':'Garden timer normal. Laundry on manual.'):
        'Garden timer, Citizen priority. Wash boiler, third request. Both specify spindle 4B. Stores on hand, one.',
        note.repair?[done]:[[skill('science',40)?'Isolate the stalling cycle.':'Run the bench test. Five minutes.',()=>{
          if(!note.scan){note.scan=true;if(!skill('science',40))minutes(5)}
          say('Both actuators pass. The common fault is the worn spindle. Give Valerie the two orders together.',[done])
        }],done])
      break
  }
  return list
}
