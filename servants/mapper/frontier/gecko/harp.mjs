import {narrow,low,flat,light,lamp,roof,look,door,weapon,use,talk,node,opt,leave,yes,no,flag,strut,stock} from '../author.mjs'
import {ward,heavy,cool,shop,sale,stage,result,open,all,any,none,claim,end} from '../settlement.mjs'

const bought=yes('g-title','empty'),free=yes('g-title','pinned')
export const gone=any({dead:'g-darius'},free)
function payWater(root){
  root.tokens.reno='Reno club pass · survey guest'
  talk(root,'g-darius','The man in a survey coat tips a half bottle of clear water into the till. “Save me a chair. Saves you carrying a chair down here when the plant blows.”',[
    opt('You work for the Republic?',null,'coat'),
    opt('Do I get a chair?',flag('g-bid'),'terms'),
    opt('Pin the wet pay chits to his good lapel. Let the room add them up.',
      claim('g-expose',{xp:92,standing:{gecko:6,export:-9},set:{'g-title':'pinned'}}),'loss',yes('g-pay')),
    leave()],{
    coat:node('“I have a very good coat. My men know the difference. Who’ll take the blame for leaving civilians on a working reactor?”',
      opt('Tell me what it pays.',flag('g-bid'),'terms'),leave()),
    terms:node('“Twelve hundred and a club pass. Certify the houses empty. We can keep the core on standby. Nobody gets hurt moving if they walk.” His thumb rests on your bunkhouse.',
      opt('Sign. Give his guards the bunks.',claim('g-sale',{caps:1200,tokens:{reno:1},standing:{gecko:-15,export:8},
        set:{'g-title':'empty','beds-safe':false}}),'chairs'),
      opt('Where’s the new tap?',null,'tap'),leave('I’ll ask the occupants.')),
    tap:end('“A catwalk job. Down the return yard and follow the white handrail. There’s a glass office at the end.”'),
    chairs:end('He sends a boy to the gate with the household names. The first person out carries the pole the washing hangs on.'),
    loss:end('He can’t explain why the service men go six weeks without water while he drinks it. Nobody gets out of his chair for him. The watch calls off the ambush.'),
    cold:end('“Take your business to the committee.” He has turned his coat inside out.'),
    signed:end('“You know anybody looking for boilermakers? Try the pen at the back of B.”')
  },[open(bought,'signed'),open(free,'cold')])
  const invited=all(any(gone,yes('beds-safe')),none(bought,yes('g-leased','sold')))
  talk(root,'g-mort','“How much for eggs?” He asks it twice. The second time he closes his eyes. There’s a map of the back stairs on his knee. Every step has a number.',[
    opt('I’d have guessed twelve.',null,'eggs'),
    opt('The plant makes a peculiar noise.',flag('g-crossout'),'survey'),
    opt('Are you going far?',null,'place',invited),
    opt('I could use a surveyor.',null,'queue',{not:invited}),leave()],{
    eggs:end('“Never mind the price. I was trying to hear how my wife used to say it.”'),
    survey:end('“One, one, two. The long one’s the blind. Mind if I cross out your street? I need somewhere to mark it.”'),
    place:node('“As far as Reno if my knees keep up. I have my gun. I haven’t room for that poor chap if there’s two of us going already.”',
      {label:'Bring your gun, Mort.',follow:true,apply:flag('g-map')},leave('Hold the stairs for me.')),
    queue:end('“People need beds more than maps. Find room for the bath queue or break that surveyor’s hold on this place.”'),
    decided:end('He numbers the stairs again. This time in pencil. “I’ll stay with the people at the fence.”')
  },[open(any(bought,yes('g-leased','sold')),'decided')])
  talk(root,'g-lenny','“I’m booked till the shift turns over. If the limb’s loose, take a seat with your name on it. The chair in the corner belongs to Harold.”',[
    opt('Show him the water chip.',null,'chip',yes('road-chip')),
    opt('What’s under the table?',flag('g-pay'),'pay'),
    opt('Could you dress a wound? $9.',{caps:-9,heal:26,minutes:30},'care'),sale,leave()],{
    chip:end('“Send it back. Tell them we got their damn reactor.” His eyes go to the foot of the table.'),
    care:end('“Bandage stays on. I’ll want the safety pin back.”'),
    pay:end('“Pay for six weeks. Keep it. They fold twice before they tear. About the only value they’ve held.”')
  })
  talk(root,'g-bessie','The bundle under the leg has a price on the outside. On the inside there are six dates. No cashier has signed across them.',[
    opt('Take a pay chit. Wedge the leg with a pebble.',flag('g-pay'),'out',no('g-pay')),leave()],{
    out:end('The table rocks. Lenny hands you a second pebble. If a man in a survey coat bought a glass, this is what he should have paid with.')})
  talk(root,'g-tess','She has set out four bowls and one spoon. “My sister has blankets to lend. She just needs a dry place to hang them.”',[
    opt('Beth’s sending the queue. Can they stay?',claim('g-blankets',{xp:16,set:{'g-sheets':true}}),'help',all(yes('beds-safe'),no('g-sheets'))),
    opt('Do you know Mina?',null,'boots'),leave()],{
    help:end('“If they leave their boots by the steps. That plant mud never comes out.”'),
    boots:end('“My sister’s wife. They gave her new shoes on hire. My sister says they’ll charge for the laces.”'),
    left:end('“They’re charging for the laces. She wouldn’t let me pay.”'),
    fence:end('She puts the spoon in her pocket. “I’ll leave the bowls. I wouldn’t want anybody to think I stole my own bowls.”')
  },[open(bought,'fence'),open(yes('g-reactor','vent'),'left')])
  talk(root,'g-jane','“What’s your pleasure? Please say beer. We’ve got beer.”',[
    opt('Does he always pay in water?',flag('g-bid'),'coat'),sale,leave()],{
    coat:end('“Whose money’s he spending? Ask the doctor. He’s got a stack of pay slips supporting the operating table.”'),
    after:node('A woman by the door has set out two boiled leather boots. They’re empty. She pays for a drink with a pair of laces.',sale,leave())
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
    ['desk','prep-table',1.22,2.65,{...low,...use('Short table leg','The papers have soaked up a boot print.','g-bessie','Look under')}],
    ['lamp','overhead',1,2.6,{...strut(92),...cool(225,.95)}],
    ['aid','clean-desk',.77,4.73,narrow],['files','files',4.6,3.32,low],
    ['chair','manager',4.98,4.86,{...low,...look('Harold’s chair','One bent fork. The last jar of peaches. Two things nobody can bring themselves to throw out.')}]
  ])
  for(const [i,u] of [-8,-2,6].entries()){
    const home=b.room('wash-'+i,u,17,5,4,{style:'tin',name:['Night bunks','A company house','Rigging family'][i],
      floor:['boards-floor','boards-floor','mortar'][i],roof:['zinc','strip-zinc','rib'][i],
      plan:{back:['scrap',door('frame','Washing line'),'tin'],front:i===1?['shutter','scrap','patch']:i===2?['tin','scrap','scrap']:['scrap','tin','scrap']}})
    home.list([
      ['stack','slat-vent',.95,2.9,roof()],
      ['bunk',i?'striped-cot':'bunk',1,2.69,low],
      ['things',i===2?'stove-burn':'blanket',3.89,2.91,{...low,...light(.65)}],
      ['store','slat-case',.78,.98,stock('Foot locker','A pair of darned stockings and the end of a tobacco plug.',i===1?{bag:{meatJerky:1}}:{})],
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
    ['stair','access-stairs',2.94,6.8,{...heavy,...look('Back stairs','Sixteen steps. Somebody has crossed out the seventeenth in charcoal.')}],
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
  b.resident('g-tod','Toddy','Sleeps days','Jacket',-5.45,18.55,'“If you’ve come to read the meter, read it quietly.”',{appearance:'B'})
  b.resident('g-ruby','Ruby','Fitter’s mother','Vest',7.59,14.7,'“My old man cut the red valve with a wood saw. My girl can make a new one. Charge him for it, too.”')
  b.resident('g-poe','Poe','Laundry gang · ghoul','Peasant',5.39,15.97,'“I keep counting shirts, I never get ahead. They put them back on.”',{appearance:'C',dir:4})
  const displaced=[
    ['g-tess',12.27,18.42,'I brought the spoon. They can have the bowls.'],
    ['g-tod',12.78,15.97,'That fence sings in the wind. I thought it was the shift bell.'],
    ['g-ruby',14.33,19.79,'Brought a little water to bed. Hard to find it again in the morning.'],
    ['g-poe',15.53,19.34,'My shirts were sleeping out here long before I was.']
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
  talk(root,'g-buckle','He gets paid a spoonful of coffee a day to watch a row of empty hooks. “No stealing the sheets. The landlord counts them.”',
    [leave()],{post:end('“They got a street address. Doesn’t say they got a roof.”'),
      off:end('He blinks at his empty mug. “All right. If they’re living here I suppose they can have the washing.”')},
    [open(bought,'post'),open(free,'off')])
  b.at('g-buckle','Buckle','Linen watch','Leather',12.39,19.36,'g-buckle',
    {ai:'guard',faction:'export',appearance:'C',dir:5,...weapon('pistol',1,12),
      shifts:[{kind:'work',at:350,cell:b.cell(4.9,16.15),dir:4,when:bought}]})
  return b
}
