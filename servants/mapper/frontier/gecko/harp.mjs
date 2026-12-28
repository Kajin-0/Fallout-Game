import {narrow,low,flat,light,lamp,roof,look,door,weapon,use,talk,node,opt,leave,yes,no,flag,strut,stock} from '../author.mjs'
import {ward,heavy,cool,shop,sale,stage,result,open,all,any,none,claim,end} from '../settlement.mjs'

const bought=yes('g-title','empty'),free=yes('g-title','pinned')
export const gone=any({dead:'g-darius'},free)
function payWater(root){
  root.tokens.reno='Reno club pass · survey guest'
  talk(root,'g-darius','The contractor in the crisp survey coat tips half a bottle of clear drinking water into the bartender’s till. “Save me a seat. Beats hauling a chair down here when the reactor blows.”',[
    opt('Who do you work for — the Republic?',null,'coat'),
    opt('Do I get a chair — or a cut of whatever you’re buying?',flag('g-bid'),'terms'),
    opt('Pin the wet pay chits to his fine lapel so the whole bar can see them.',
      claim('g-expose',{xp:92,standing:{gecko:6,export:-9},set:{'g-title':'pinned'}}),'loss',yes('g-pay')),
    leave()],{
    coat:node('“I wear a company survey coat, and my escorts know who signs their pay. Now tell me: who wants to take the blame for leaving civilians sleeping beside a failing reactor?”',
      opt('Fine — tell me what you’re paying.',flag('g-bid'),'terms'),leave()),
    terms:node('“Twelve hundred caps and a Reno club pass. Sign off that these bunkhouses are vacant so we can put the reactor core on standby. Nobody gets hurt if they just pack up and walk.” His thumb taps the map over the workers’ bunks.',
      opt('Sign. Certify the bunks empty and turn them over to his guards.',claim('g-sale',{caps:1200,tokens:{reno:1},standing:{gecko:-15,export:8},
        set:{'g-title':'empty','beds-safe':false}}),'chairs'),
      opt('Where’s the company’s new survey tap?',null,'tap'),leave('I’ll talk to the people living here first.')),
    tap:end('“It’s a catwalk job. Head down through the return yard and follow the white handrail — you’ll see a glass control office at the far end.”'),
    chairs:end('Darius sends a runner to the gate with the eviction roster. The first tenant out the door carries the wooden pole her laundry hung on.'),
    loss:end('Darius can’t explain why the plant crew has gone six weeks without drinking water while he pours it into a bar till. Nobody gives up a chair for him, and his watchmen quietly call off their ambush.'),
    cold:end('“Take your business up with the shop committee.” He’s turned his fine survey coat inside out to hide the emblem.'),
    signed:end('“Looking to hire cheap boilermakers? Try the work pen at the back of Sector B.”')
  },[open(bought,'signed'),open(free,'cold')])
  const invited=all(any(gone,yes('beds-safe')),none(bought,yes('g-leased','sold')))
  talk(root,'g-mort','“How much for eggs?” He asks the question twice, shutting his eyes the second time. Spread across his knee is a charcoal map of the back stairs with every single step numbered.',[
    opt('I’d have guessed twelve caps a dozen.',null,'eggs'),
    opt('The reactor plant’s making a strange rhythm through the pipes.',flag('g-crossout'),'survey'),
    opt('Are you going far once you leave Gecko?',null,'place',invited),
    opt('I could use a surveyor on the road.',null,'queue',{not:invited}),leave()],{
    eggs:end('“Never mind the price. I was just trying to remember how my wife used to ask it.”'),
    survey:end('“One, one, two — three steam strokes per cycle, and that long third blast blinds the guards. Mind if I cross out your street on my chart? I need room to mark the count.”'),
    place:node('“All the way to New Reno, if my knees hold out. I’ve got my shotgun, though I can’t fit in if you’ve already got a full road crew.”',
      {label:'Bring your gun, Mort. Travel with me.',follow:true,apply:flag('g-map')},leave('Hold down the stairs for me.')),
    queue:end('“Folks here need dry beds more than I need another road map. Find shelter for the bathhouse queue, or break that survey contractor’s grip on the bunks first.”'),
    decided:end('He starts renumbering the back stairs in pencil. “No thanks. I’m staying here with the folks you put out by the fence.”')
  },[open(any(bought,yes('g-leased','sold')),'decided')])
  talk(root,'g-lenny','“I’m booked solid till the shift turns over. If you’ve got a loose limb, grab a seat with your name on it — just leave the corner chair alone, that one’s Harold’s.”',[
    opt('Show him the Vault water chip.',null,'chip',yes('road-chip')),
    opt('What’s that stack of papers wedged under the table leg?',flag('g-pay'),'pay'),
    opt('Can you patch up my wounds? ($9)',{caps:-9,heal:26,minutes:30},'care'),sale,leave()],{
    chip:end('“Send that antique back where it came from and tell them we kept their damn reactor running.” His eyes flick down to the foot of the exam table.'),
    care:end('“Keep that bandage dry — and I’ll want my safety pin back when it heals.”'),
    pay:end('“Six weeks of unpaid company power chits. Go ahead, take one. They fold twice before the wet paper tears — about the only strength they’ve got left.”')
  })
  talk(root,'g-bessie','A soaked bundle of company pay chits props up the short table leg. The outside lists a wage, and the inside carries six pay dates — not one of them signed by a cashier.',[
    opt('Slip out a wet pay chit and wedge the table leg with a pebble.',flag('g-pay'),'out',no('g-pay')),leave()],{
    out:end('The exam table wobbles, and Lenny quietly hands you a second pebble. If a contractor in a survey coat bought drinks with clean water at The Harp, this worthless paper is what he paid the workers with.')})
  talk(root,'g-tess','She has laid out four chipped bowls and a single spoon on the bunkhouse sill. “My sister’s got spare blankets to lend, if we just had a dry roof to hang them under.”',[
    opt('Beth’s sending the bathhouse queue over. Can they sleep here?',claim('g-blankets',{xp:16,set:{'g-sheets':true}}),'help',all(yes('beds-safe'),no('g-sheets'))),
    opt('Do you know Mina Cho down in Sector B?',null,'boots'),leave()],{
    help:end('“Sure, long as they leave their boots by the steps. That reactor-yard mud never washes out.”'),
    boots:end('“She’s my sister’s wife. The company issued her work boots on rent — my sister swears they’ll start charging extra for the laces next.”'),
    left:end('“They really are charging her for the bootlaces now, and she wouldn’t let me pay it for her.”'),
    fence:end('She slips the lone spoon into her apron pocket. “I’m leaving the bowls behind — wouldn’t want the landlord claiming I stole my own dishes.”')
  },[open(bought,'fence'),open(yes('g-reactor','vent'),'left')])
  talk(root,'g-jane','“What’ll it be? Please say beer — beer’s about the only thing we’ve got cold.”',[
    opt('Does that contractor always pay in water?',flag('g-bid'),'coat'),sale,leave()],{
    coat:end('“Whose money do you think he’s spending? Go ask Doc Lenny — he’s got a whole stack of the crew’s worthless pay slips propping up his operating table.”'),
    after:node('A woman by the saloon door has set down two empty boiled-leather boots. She pays for her drink with a pair of work bootlaces.',sale,leave())
  },[open(all(yes('g-reactor','vent'),yes('g-cut')),'after')])
}

export function harp(root,reg){
  const b=ward(root,reg,'gecko','harp','Gecko · The Harp and the wash steps',3440,1968)
  payWater(root)
  b.m.outage='g-out'
  b.wear(227488,(u,v,n)=>{
    if(u>=12&&u<17&&v>=15&&v<21)return n<.64?'grit':'loam'
    if(v>=12&&v<=14)return v===13?'cement':n<.1?'grit':'pavers'
    if(u>=3&&u<=6&&v>2&&v<25)return n>.2?'cement':'chipped'
    if(u>=-6&&u<13&&v>=4&&v<12)return n<.16?'rough-tiles':'tread'
    if(u>=-8&&u<11&&v>=15&&v<22)return n>.23?'tread':'grit'
    return n<.72?'loam':n<.93?'grit':'tread'
  })
  const bar=b.room('harp',-5,5,7,6,{style:'board',name:'The Harp',floor:'patchwork',roof:'long-wood',
    plan:{back:['scrap','siding','scrap','scrap'],front:['boards','boards',door('board-door','The Harp'),'boards','boards','boards'],
      right:['boards-end','boards-end',door('door-return','Back stair'),'boards-end','boards-end']}})
  bar.list([
    ['sign','bar',4.95,6,{...strut(120,31),scale:1.14,cutaway:true,landmark:'The Harp',...cool(190)}],
    ['flue','chimney',1.06,.96,roof()],['rain','roof-drum',5.8,1.35,roof()],
    ['back','pub-counter',1.85,1.95,{...low,...light(.84,224)}],['end','pub-end',.7,2.96,low],
    ['bottles','bottles',3.04,.61,low],['juke','jukebox-front',5.85,.95,{...narrow,...cool()}],
    ['green','old-green',5.5,4.67,low],['table','card-table',4.88,3.53,low],['chair','steel-chair',.89,4.82,low],
    ['wool','cocoa-rug',2.5,4.25,flat]
  ])
  const surgery=b.room('care',7,5,6,6,{style:'brick',name:'Lenny’s clinic',floor:'pavers',roof:'cast-path',
    plan:{front:['common-brick-u','common-brick-u',door('brick-entry','Clinic'),'brick-vent','common-brick-u','common-brick-u','common-brick-u']}})
  surgery.list([
    ['duct','vent-stack',4.87,.91,roof({scale:.77})],['sign','clinic-sign',4.65,6,{...strut(112,14),cutaway:true,landmark:'Clinic'}],
    ['edge','clean-bunk',4.51,1.03,low],['jar','steri-bin',.66,1.42,narrow],
    ['desk','prep-table',1.22,2.65,{...low,...use('Short table leg','A soaked stack of pay chits holds up the leg, stamped with a muddy boot print.','g-bessie','Look under')}],
    ['lamp','overhead',1,2.6,{...strut(92),...cool(225,.95)}],
    ['aid','clean-desk',.77,4.73,narrow],['files','files',4.6,3.32,low],
    ['chair','manager',4.98,4.86,{...low,...look('Harold’s chair','One bent fork and the last jar of preserved peaches — two keepsakes nobody in the clinic can bring themselves to throw out.')}]
  ])
  for(const [i,u] of [-8,-2,6].entries()){
    const home=b.room('wash-'+i,u,17,5,4,{style:'tin',name:['Night bunks','A company house','Rigging family'][i],
      floor:['boards-floor','boards-floor','mortar'][i],roof:['zinc','strip-zinc','rib'][i],
      plan:{back:['scrap',door('frame','Washing line'),'tin'],front:i===1?['shutter','scrap','patch']:i===2?['tin','scrap','scrap']:['scrap','tin','scrap']}})
    home.list([
      ['stack','slat-vent',.95,2.9,roof()],
      ['bunk',i?'striped-cot':'bunk',1,2.69,low],
      ['things',i===2?'stove-burn':'blanket',3.89,2.91,{...low,...light(.65)}],
      ['store','slat-case',.78,.98,stock('Foot locker','A pair of darned stockings and the chewed stub of a tobacco plug.',i===1?{bag:{meatJerky:1}}:{})],
      ['seat',i===2?'rack-end':'ash-chair',4.09,1.22,low],
      i===2?['pan','rush-mat',3.1,2.5,flat]:i?['tea','stool',2.23,2.24,narrow]:['cot','bedroll',3.83,2.43,flat]
    ])
  }
  b.lay([
    ['light','town-light',-5.45,11.85,{...light(.9,241),...narrow}],
    ['pole','shirt-pole',-3.01,16.18,narrow],['mat','runner',-6.28,16.48,flat],
    ['sheet','blanket',-1.73,16.07,flat],['wells','bare-fountain',3.47,15.87,low],
    ['wind','downspout',3.21,16.03,narrow],['bench','empty-pew-u',7.59,16.29,low],
    ['firewood','split-wood',11.58,20.45,flat],['heater','boiler',6.01,7.03,heavy],
    ['stair','access-stairs',2.94,6.8,{...heavy,...look('Back stairs','Sixteen wooden steps. Someone crossed out the seventeenth step in charcoal.')}],
    ['lift','sheet-stairs',14.51,12.1,{...flat,...cool(172),landmark:'School steps'}],
    ['lamp','plate-light',12.92,11.53,{...cool(241),...narrow}],
    ['drum','drum',11.43,17.2,low],['step','right-board',15.46,12.22,narrow],['waste','long-drain',2.29,11.44,flat],
    ['sidings','feed-bank',4.76,2.53,heavy]
  ])
  // One fence is a drying rack on the first visit. It becomes an
  // overnight camp on a signed clearance. Keep both service paths open.
  b.wall('laundry',11.6,20.6,'u',['rail','rail','rail'])
  const bedding={...flat,effectFlag:'g-bedded'}
  b.lay([
    ['drip','shirt-pole',12.02,20.47,narrow],
    ['cable','drum',15.89,20.31,low],
    ['soot','camp-coals',14.09,18.69,{...bedding,...lamp(.91,'honey',186,{backup:true,enable:'g-bedded'})}],
    ['roll','bedroll',12.57,15.89,bedding],
    ['cot','mattress',12.55,17.77,bedding],
    ['rag','blanket',13.74,20.05,bedding],
    ['pan','rush-mat',15.3,19.53,bedding]
  ])
  b.spawn(-5.2,13)
  b.at('g-lenny','Lenny','Clinic · ghoul','Peasant',9.68,6.27,'g-lenny',
    {...shop(72,41,{healingPowder:3,shot:2,radAway:1}),appearance:'D'})
  b.at('g-darius','Darius Spangler','Survey contractor','Jacket',-1,7.43,'g-darius',
    {...weapon('pistol',1,7,52),appearance:'A',faction:'export',dir:2,hp:43})
  b.at('g-jane','Janie','Publican · ghoul','Skirt',-3.19,6,'g-jane',{...shop(102,27,{beer:5,meatJerky:3,soda:2}),dir:2})
  b.at('g-tess','Tess','Bunk steward','PrimitiveFemale',-.64,16.43,'g-tess',{dir:0})
  b.at('g-mort','Mort Klein','Clerk · ghoul','Leather',3.52,9.02,'g-mort',{...weapon('combatShotgun',2,13,66),appearance:'D',
    skills:{smallGuns:66,barter:61,repair:59},dir:3,hp:46,bag:{shells12:4}})
  b.resident('g-tod','Toddy','Sleeps days','Jacket',-5.45,18.55,'“If you’re here to read the bunkhouse meter, do it quiet — some of us work nights.”',{appearance:'B'})
  b.resident('g-ruby','Ruby','Fitter’s mother','Vest',7.59,14.7,'“My husband cut that red valve with a wood saw. My daughter can machine a better one — and she’ll bill him for the brass, too.”')
  b.resident('g-poe','Poe','Laundry gang · ghoul','Peasant',5.39,15.97,'“I keep trying to count the shift shirts, and I never get ahead — the crew keeps putting them back on.”',{appearance:'C',dir:4})
  const displaced=[
    ['g-tess',12.27,18.42,'“I brought the spoon. The guards can keep the bowls.”'],
    ['g-tod',12.78,15.97,'“That fence sings in the wind out here. Kept waking up thinking it was the shift bell.”'],
    ['g-ruby',14.33,19.79,'“Brought a cup of water out to my bedroll, and by morning I couldn’t tell it from the mud.”'],
    ['g-poe',15.53,19.34,'“Well, my laundry shirts were sleeping out on this fence long before I was.”']
  ]
  for(const [id,u,v,line] of displaced){
    const a=b.m.actors.find(t=>t.id===id)
    const cell=b.cell(u,v)
    a.shifts=[{kind:'home',cell,at:330,dir:u<14?1:4,when:bought},
      {kind:'sleep',at:1260,cell,dir:u<14?1:4,when:bought}]
    if(id!=='g-tess'){
      const d=root.dialogues[a.dialogue]
      d.nodes.fence=end(line)
      d.opening.unshift(open(bought,'fence'))
    }
  }
  talk(root,'g-buckle','He earns a single spoonful of coffee a day to stand guard over a row of empty drying hooks. “Hands off the bedsheets. The landlord counts every last one.”',
    [leave()],{post:end('“Sure, those evicted folks still have a street address — nobody promised it came with a roof.”'),
      off:end('He blinks down into his empty tin mug. “All right. If they’re allowed to stay in the bunks, I suppose they can keep their own laundry.”')},
    [open(bought,'post'),open(free,'off')])
  b.at('g-buckle','Buckle','Linen watch','Leather',12.39,19.36,'g-buckle',
    {ai:'guard',faction:'export',appearance:'C',dir:5,...weapon('pistol',1,12),
      shifts:[{kind:'work',at:350,cell:b.cell(4.9,16.15),dir:4,when:bought}]})
  return b
}
