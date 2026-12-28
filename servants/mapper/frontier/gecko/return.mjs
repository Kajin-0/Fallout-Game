import {narrow,low,flat,light,roof,look,door,weapon,use,talk,node,opt,leave,yes,no,flag,stock} from '../author.mjs'
import {ward,heavy,cool,reserve,shop,sale,stage,open,all,any,none,claim,end} from '../settlement.mjs'

function informer(root){
  talk(root,'g-gull','He’s crouched tying his boot; a half-moon notch is bitten out of the right toe. “Up the yellow pipe, straight across the rail, easy as you please. Need a guide into the plant?”',[
    opt('Whose turn is it to cut the pin on the reactor lock?',null,'pin',any(yes('g-shoes'),yes('g-saw'))),
    opt('Why is your trouser cuff dusted with fresh brass shavings?',flag('g-saw'),'saw',{stats:{perception:7}}),
    {label:'Pin him against the guard rail. [Fight]',fight:true},leave()],{
    saw:end('“Brass pipe yard, isn’t it?” The curls of brass stuck to his cuff end in three sharp points, like hacksaw teeth.'),
    pin:node('“If you know about the sawed pin, the crew downstairs is going to want a warning before the pressure spikes. Running that signal wire costs fifty caps.”',
      opt('Send the warning down. Pay $50.',{caps:-50,set:{'g-warn':true}},'paid'),
      opt('Point out the boot reflection you spotted in the gauge glass.',flag('g-warn'),'paid',yes('g-shoes')),
      opt('Charge it to Darius — the contractor in the survey coat.',flag('g-warn'),'paid',any(yes('g-bid'),{skills:{speech:54}})),
      leave('I’ll find my own way to warn them.')),
    paid:end('He ties three warning knots into a hanging signal rope and drops it down the drain hatch. Up on the catwalk, the hired gunmen hold their fire.'),
    too:end('He’s already scraped the brass dust clean off the sole of his boot.')},
    [open(any(yes('g-warn'),yes('work-gecko')),'too')])
  talk(root,'g-brake','At one end of the steel workbench sits a pile of green copper filings; at the other end, someone has been practicing a fine saw cut into a brand-new brass lock pin.',[
    opt('Rub a little of the brass dust onto my sleeve for comparison.',flag('g-saw'),'show'),leave()],{
    show:end('The fine brass dust clings like pollen. Watch for matching dust on someone’s boots in the yard.')})
}
export function yard(root,reg){
  informer(root)
  const b=ward(root,reg,'gecko','return','Gecko · Return yard',3176,1890)
  b.wear(4928,(u,v,n)=>{
    if(v===11||v===14)return 'cement'
    if(v===12||v===13)return n<.19?'chipped':'road'
    if(v>=4&&v<=10&&u>=0&&u<=11)return 'plates'
    if(u>-4&&u<8&&v>14&&v<22)return n>.12?'tread':'grit'
    return n>.84?'shale':'loam'
  })
  const brakes=b.room('brake',-4,5,6,5,{style:'tin',roof:'rib',floor:'cement',name:'Brake testers',plan:{
    front:['tin',door('freight','Inspection shed'),'scrap'],right:['braced','rust','braced'],left:['rust','braced','braced']}})
  brakes.list([
    ['flue','chimney',5,1,roof()],['stand','tool-bench',1.86,1.09,{...low,...light(),landmark:'Brake bench',
      ...use('Brake bench','A freshly sawed brass test pin is still clamped in the vise jaws.','g-brake','Inspect')}],
    ['wear','tester',4.24,1.18,low],['rail','wheel-set',4.98,3.82,low],
    ['saw','axle',1.18,2.89,low]
  ])
  const stores=b.room('stores',6,5,6,5,{style:'hall',roof:'strip-zinc',floor:'cement',name:'Service stores',plan:{
    front:['tin','tin',door('shutter-door','Night supply'),'scrap'],right:['rust','braced','braced'],left:['braced','braced','rust']}})
  stores.list([
    ['fan','duct-left',1.12,1.42,roof()],['rack','stock',2.05,1,{...narrow,...cool()}],['tally','sacks',1.36,3.07,low],
    ['odds','trunk',.74,1.01,stock('Unclaimed tools','Left here for pickup before the relief shift comes through.',{bag:{wrench:1}})],
    ['store','racks',4.7,.87,heavy],['cover','crate',4.95,3.46,low]
  ])
  b.lay([
    ['throat','square-hatch',4.04,18.78,{...flat,landmark:'Wet drain · Sector B'}],
    ['pump','feed-bank',3.01,18.77,heavy],['heat','shutoff',3.94,17.64,narrow],
    ['amber','alarm-post',5.48,17.99,{...narrow,...reserve()}],
    ['spill','spill',3.46,18.81,flat],['iron','hopper',-.98,17.72,heavy],
    ['waste','halfshaft',-.23,18.56,flat],['trailer','wreck-cart',-3.51,17.28,low],
    ['wagon','tanker',5.32,5.06,{...heavy,scale:.83}],
    ['cart','toolchest',4.27,9.06,{...low,landmark:'Repair cart',...light(),
      ...use('Repair cart','A chalk sign reads “Gaskets wanted.” Flaking old seal rings hang on a wooden peg.','g-cart','Inspect')}],
    ['lamp','yard-beacon',2.73,10.43,{...narrow,...light(.73,229)}],['path','right-board',15.43,11.72,narrow],
    ['blue','gas-rack',-4.17,10.81,low]
  ])
  b.wall('toe',2.08,20.34,'u',['safety-u','safety-u'])
  b.wall('dump',-6.39,19.13,'u',['rail','rail','rail'])
  b.spawn(-6.87,12.79)
  b.at('g-gull','Gull','Contract guide','Leather',.37,14.8,'g-gull',{appearance:'B',faction:'survey-guns',...weapon('pistol',1,15),dir:0,
    onDeath:flag('g-warn')})
  b.resident('g-lin','Lin','Service stores · ghoul','Peasant',9.81,6.97,'“Your caps’ll buy you half a wrench. Bring me the broken half off the floor, and I’ll let you have a whole one cheap.”',
    {appearance:'D',...shop(81,43,{wrench:2,leather:1,radX:1,shot:1,shells12:4})})
  b.resident('g-cole','Joe Cole','Rigging hand','Jacket',6.28,17.56,'“That wet drain hatch drops straight down to the Sector B listening tube. You can count the three steam strokes down there just as well as on the catwalk.”',{appearance:'C',dir:4})
  b.resident('g-hedge','Hedge','Brake fitter · ghoul','Peasant',-2.45,7.19,'“I test wagon brakes, not brass lock pins. Those fine jeweler’s saws cut straight through wire and brass — and the last brass wagon I saw was sitting in a museum.”',{appearance:'B'})
  b.resident('g-ram','Ramie','Committee runner','Skirt',4.24,11.29,'“Check the repair cart before you sign on for reactor work. There’s more than one way to get burned in this yard.”',{dir:4})
  return b
}
