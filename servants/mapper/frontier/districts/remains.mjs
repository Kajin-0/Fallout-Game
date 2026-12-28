// Out-of-service prewar plants. Work backwards from the main machine,
// or find the attendant's trick first. No current operator, no trip fee.
import {street} from './street.mjs'
import {materials} from './blocks.mjs'
import {way} from '../settlement.mjs'
import {forkChoice} from '../outlying.mjs'
import {flat,low,step,light,use,yes} from '../author.mjs'

const shed={roof:'split-upper-batten'}
const fallen={roof:'puncture'}
const seat={...low,foot:[29,15]},desk={...low,foot:[59,23]}
export function remains(root,reg){
  function plant(id,title,x,y,hint,settings,vista,side){
    const b=street(root,reg,id,'lost-'+id,title,settings)
    root.routes.sites[id]={x,y,title,hint,map:b.m.id,radius:23,hidden:true,find:true,...side&&{side}}
    b.on('road','way-board',vista[0]-1.24,vista[1]-.19,
      way('Back to the trail','Your tracks lead back toward open country.'))
    b.finishStudy=(first,touch,name,examine,prompt,options,changes)=>{
      const [k,label,clue,result,prop]=first
      const note=b.operate(k,label,clue,result,prop)
      note.action.verb='Check · '
      note.action.apply.minutes=3
      const src=b.get(touch),key='lost-'+id
      options.at(-1).push(yes(note.action.apply.once))
      const script=forkChoice(root,key,prompt,options)
      Object.assign(src,use(name,examine,script,'Try'))
      for(const [i,[part,dx,dy,extra]] of changes.entries()){
        b.put('kept-'+i,part,src.x+dx,src.y+dy,{...flat,group:src.group,
          effectFlag:key+'-'+options[i][0],...extra})
      }
      b.finish(...vista)
    }
    return b
  }
  {
    const b=plant('sleeper','Blue Star Rooms',743,416,'A motel sign leans out over the highway. Both NO and VACANCY are still lit.',
      {main:14,cross:3,surface:'ash',spur:'north'},[-6,14.5])
    b.block('clerk','guard',-4,7,{...materials.trade,...fallen})
    b.block('west','lodgings',4,6)
    b.block('east','lodgings',9,6,shed)
    b.block('lot','bolt',-5,18)
    step(b,[['pole','hotel-panel',-4.51,12.12,{...light(.6)}],
      ['lot-car','cabriolet',11.73,11.81],['brake','tyre',10.28,12.35,low],
      ['cup','soft-drink',7.61,10.66],['porch','hall-bench',4.82,10.59,desk],
      ['plant','dry-plant',5.92,10.61,flat],['step','cracked-curb',5,14,flat],
      ['drain','waste-stand',-.94,11.88,low],['porch-light','bent-lantern',8.54,10.02,{...seat,...light(.66)}],
      ['taxi','sunk-car',-2.28,16.26],['wood','lumber',2.2,17.83,low]])
    b.story('east-tray','Cold breakfast','Two tarnished wedding rings sit beside a dusty plate, tucked next to a sugar packet scribbled with a note: “They don’t ask questions here.”')
    b.story('lot-pack','A night bag','A clean change of prewar clothes sits neatly wrapped inside, with a different destination’s bus ticket stuffed into every pocket.')
    b.story('clerk-desk','Desk blotter','Every guest gets a wake-up call at six. The last entry is October 23, 2077.')
    b.finishStudy(['west-bed','Fold-out mattress','A folded motel notepad is tucked beneath the rusted mattress springs.',
      'The note reads: “NIGHT CLERK — DIAL NINE TO PATCH BOTH ROOMS TOGETHER.” A spliced phone wire runs straight through the dividing wall.',['blanket',11,-5,{scale:.77}]],
      'clerk-radio','Wake-up switchboard','Three cracked plugs still sit in a dead motel switchboard.',
      'Two guest rooms have been trying to ring the front desk for nearly two centuries. The backup battery has just enough juice left for one connection.',[
        ['desk','Answer the front-desk phone and play the message.','A crackly recording pleads, “May we stay another day?” The tape loops endlessly until the battery dies.',{minutes:3}],
        ['keys','Pry the silver contacts out of the switchboard for scrap.','You strip out a few caps’ worth of silver contacts. The switchboard’s amber lights flicker out for good.',{minutes:17,caps:5}],
        ['nine','Dial nine and patch the two guest rooms through to each other.','Two ancient answering reels spin at different speeds—and for a couple of haunting seconds, they almost sound like a conversation.',{minutes:7,xp:14}]],
      [['glass-light',35,-29,light(.38)],['shavings',-35,7],['engine-room-cables',26,35,{scale:.61}]])
  }
  {
    const b=plant('vane','Weather School',875,108,'A snapped radio mast leans over a high ridge, beside an old weather observation room facing east.',
      {surface:'ore',cross:6,main:11,via:'west',spur:'north'},[-7,11.2],'below')
    b.block('forecast','weigh',5,5,{roof:'zinc'})
    b.block('class','hearing',-4,5,{...materials.home,...shed})
    b.block('pole','spring',10,15)
    b.wall('parapet',7.94,13.5,'u',Array(5).fill('rail'))
    b.wall('fall',16.94,9.5,'v',['rails','rails','rails'])
    step(b,[['pole-top','bent-mast',13.69,9.3],['brace','reel',13.84,10.73,low],
      ['standing','ballasted-pole',14.4,13.19],['coil','engine-room-cables',9.37,12.44,flat],
      ['rock','loose-ironstone',-4.89,11.7,low],['wind','vent-stack',6.91,15.52],
      ['cross','short-pole',7.33,17.51],['stone','crow-rock',-.24,17.11],
      ['lunch','old-school-desk',2.68,15.72,desk],['seat','ash-chair',2.1,16.58,seat],
      ['drink','amber-flask',3.14,16.4,flat]])
    b.story('class-gallery','Front bench','A crumpled ball of aluminum foil sits on each student bench—every single one scorched and flattened on the side facing east.')
    b.story('forecast-maps','Practice map','A wide stripe of red grease-pencil follows the prevailing wind arrows—a prewar weather drill where trainees had to predict fallout and rain.')
    b.finishStudy(['pole-unit','Weather recorder','The metal tracking arm still rests in the groove of a dusty vinyl disc.',
      'You free the jammed needle. A service card taped inside the lid lists the regional emergency weather frequency.',['reel',9,30,{scale:.55}]],
      'forecast-speaker','Weather radio','A dusty broadcast radio with a cracked hand crank.',
      'A red light blinks beside a plate reading RECORD TOMORROW’S FORECAST. A toggle switch next to it is set to CLASSROOM DRILL.',[
        ['class','Record a sunny classroom forecast just for fun.','A dry automated grading voice deducts three points for “unrealistic optimism.”',{minutes:5}],
        ['hear','Play back the last recorded broadcast.','A nervous teenage cadet reads out the rising wind speed. Halfway through the second reading, he stops and starts to pray.',{minutes:10}],
        ['all','Put the mast on the emergency frequency to warn nearby camps of the next storm.','A rusted wind vane groans into place on the ridge. Across the valley, distant homesteaders start hauling in their wash before the blow hits.',{minutes:27,xp:16,standing:{families:1}}]],
      [['red-pilot-light',18,-19,light(.44)],['tin-horn',-43,19,{scale:.6}],['short-pole',39,12,{scale:.6}]])
  }
  {
    const b=plant('plunge','Mineral Baths',535,392,'A cracked plaster arch looms over a tiled mineral pool that still breathes thin wisps of steam in dry weather.',
      {surface:'public',main:12,cross:2,via:'east',spur:'south'},[16.83,12.41],'below')
    b.paint((u,v)=>{
      if(u>=-5&&u<=11&&v>=4&&v<=20){
        if(v>15&&u>4)return 'cement'
        if(v>=6&&v<=9&&u>=1&&u<=5)return 'tiled'
        return
      }
      if(u>9&&Math.abs(v-12)<2)return 'pavers'
      return (u+2*v)%5===0?'crack':u-v>2?'grit':'loam'
    })
    b.block('bath','guard',6,5,{...materials.civic,stock:[
      ['stall','shower',1.18,.8],['drain','iron-grate',.88,2.11,flat],['lock','locker-with-steel-door',3.38,.87],
      ['mat','long-mat',2.44,2.38,flat]]})
    b.block('heart','waiting',-4,5,{roof:'crimson'})
    b.block('water','spring',7,17,{floor:'tiled'})
    b.wall('rail',4.06,13.74,'u',['rail','rail',1.95,'rail','rail'])
    step(b,[['basin','bathtub',2.08,6.48,desk],['front','salvaged-bath',3.55,7.83,desk],
      ['pipe','standpipe',3.78,6.14],['step','iron-grate',2.3,8.65,flat],
      ['marker','column-stump',4.63,11.49],['post','carved-shaft',1.78,11.81],
      ['west','cracked-curb',-.23,12.61,flat],['west-chair','lounge-chair',-.7,15.7,seat],
      ['east-chair','lounge-chair',.3,15.71,seat],['pool','shallow-chemical-leak',2.33,17.82,flat],
      ['lamp','bent-lantern',6.84,16.45,{...light(.7)}],['bar','iron-spout',5.74,15.64]])
    b.story('bath-lock','Clean locker','A pair of bath slippers sits lined up neatly toe-to-heel inside the locker—except both of them are for the left foot.')
    b.story('heart-queue','Recovery couch','The padded headrest still holds the deep dent of a patient’s skull, along with an ugly electrical scorch mark right where an ear would rest.')
    b.finishStudy(['heart-desk','Attendant’s log','A jammed motor inside the glass ledger box keeps trying to turn a brittle page.',
      'The last bath entry describes a “cold mineral rinse followed by mild electro-therapy.” The safe cold-rinse setting is circled: 4.',['pewter-cup',47,11]],
      'water-valve','Salt water pump','You can still see live pressure trembling behind the glass gauge.',
      'Tiny numbers circle the control dial. When you test the valve handle, it snaps back like a loaded spring.',[
        ['hot','Crack open the hot mineral tap.','Scalding white spray blasts out, etching a salt crust into the plaster and singeing your hair.',{minutes:2,harm:1}],
        ['cold','Set it to four and run the cold mineral rinse.','The electro-shock never fires. Instead, cold mineral water rushes out—sharp enough to ache your teeth, but clean enough to ease your bruises.',{minutes:27,heal:4}]],
      [['splayed-salt-spines',24,16],['basin',51,15,{scale:.72}]])
  }

{
    const b=plant('reelhouse','Three Pines',125,119,'A row of rusted car roofs sits parked in the pines, still facing a blank white drive-in screen.',
      {surface:'ash',main:15,cross:2,via:'west',spur:'north'},[-8,15.27])
    b.block('beam','inverter',10,13,{...materials.trade,...fallen,stock:[
      ['box','instrument-on-plinth',.93,.94,seat],['case','reel',1.28,2.67,low],
      ['seat','office-executive-chair',3.43,2.33,seat],['fan','clad-extractor',3.8,.82]]})
    b.block('candy','grocer',-4,6,shed)
    b.wall('screen',3.52,5.48,'u',Array(4).fill('stonework'))
    b.wall('side',11.52,5.48,'v',['cast-end'])
    step(b,[['truck','truck',-.14,12.91],['top','cabriolet',4.81,12.21],
      ['light','ballasted-pole',2.48,11.66],['red','red-car',7.78,14.19],
      ['rust','sunk-car',5.37,17.43],['booth','comm-box',6.55,13.21,low],
      ['board','fallen-end',3.59,9.11,flat],['lamp','drive-light',10.49,9.51,{...light(.48)}],
      ['gate','yellow-board',-6.55,13.66],['sign','old-logo',-4.74,11.09],
      ['muzzle','tin-horn',3.47,10.39,low],['pine','juniper',-4.22,18.17],
      ['pine-two','juniper',-2.66,19.29],['pine-three','snag',-.93,18.58]])
    b.story('booth','Window speaker','Someone scratched the endings to a dozen prewar movies in tiny letters around the drive-in speaker’s metal rim.')
    b.story('red','The family car','The dashboard clock stopped right on the hour, and four brittle paper straws still stand in one shared soda cup.')
    b.finishStudy(['candy-till','Candy counter','Tucked beneath the snack bar’s cash tray is a yellowed wiring diagram of the drive-in lot.',
      'The chart shows a hidden audio switch for the back row—built so the projectionist could cut the floodlights and run a separate circuit for private screenings.',['amber-flask',31,22]],
      'beam-box','Projector','Only the projector’s tiny exciter bulb has survived intact.',
      'The picture lamp is shattered, but the sound reel still turns. The film canister is labeled COMMUNITY MESSAGE and dated three days before the Great War.',[
        ['house','Play the reel over the main drive-in speakers.','A trembling kid’s voice tries seventeen times to pronounce “inestimable sacrifice” across the empty lot. Take seventeen is almost perfect.',{minutes:14}],
        ['back','Switch to the back row circuit and listen there.','After the rehearsed speech ends, the whole school class lines up at the mic to call home. One parent’s voice promises to come straight over after work.',{xp:12,minutes:29}]],
      [['glass-light',40,-16,{...light(.7)}],['reel',85,36,{scale:.56}]])
  }
  {
    const b=plant('grade','Half Fare',332,221,'Silver rails run straight into a wall of stone. The platform clock has only one hand.',
      {main:12,cross:1,surface:'ore',via:'both',spur:'south'},[-7,12.4])
    b.paint((u,v)=>u>=15&&v>=7&&v<=19?'shale':u>0&&u<15&&v===12?'narrow-tram-channel':undefined)
    b.block('office','weigh',6,5,fallen)
    b.block('lost','bonded',-4,5,{roof:'corrugation'})
    b.wall('slide',16.4,9.23,'v',Array(4).fill('timberless-seam'))
    b.wall('rise',10.35,16.81,'u',['long-basalt-ledge'])
    step(b,[['spoil','mine-rubble-fan',15.53,11.64],['ledge','cone-rock',14.41,10.92],
      ['rock','loose-ironstone',13.71,12.51,low],['baggage','plastic-trolley-chair',-.63,10.87,seat],
      ['first','lounge-seat',-1.66,13.92,desk],['station','town-light',4.65,9.21],
      ['carrier','ore-carrier',8.63,11.79,low],['load','three-cartons',5.23,13.43,low],
      ['ticket','call-bell-standard',7.17,9.34,seat],['fare','shirt-pole',-.5,14.99],
      ['home','bent-lantern',8.76,9.9,{...seat,...light(.51)}]])
    b.story('lost-count','Freight crates','Six heavy crates hold replacement train windows. The glass is so clean someone left a greasy noseprint and a cracked pane trying to step through one.')
    b.story('baggage','Baggage pushcart','Two neat rows of tiny tooth marks are chewed into the rubber grips—some kid rode this backwards all the way down the platform.')
    b.finishStudy(['lost-seal','Checked baggage','It’s the only freight crate that still has a brass padlock hanging on the hasp—and it’s unlocked.',
      'Inside, a rack of railway signal plugs rests in wood shavings. One plug has a thin copper jumper wire soldered across its top.',['relay-cube',46,41,{scale:.42}]],
      'office-speaker','Master relay','A heavy track-signal switch has been wired shut with a scrap of rail iron.',
      'The relay controls the tunnel’s block signal—red for danger, white for clear. A stiff spring holds it on white, even though a rockslide buried the tunnel long ago.',[
        ['stop','Leave the block signal locked on danger.','The red warning lamp flickers twice, and a faint warning bell echoes from somewhere deep beneath the rockslide.',{minutes:8}],
        ['pair','Strip the heavy switch contacts for scrap.','You pry out a handful of good brass parts—along with the rusted nail puller the last scavenger snapped off in the slot.',{caps:4,minutes:14}],
        ['listen','Bridge the switch with the jumper signal plug.','The tunnel circuit closes and the bell rings loud and clear. After a moment, from the far side of the collapsed cut, somebody starts ringing back.',{minutes:9,xp:10}]],
      [['flash-red',14,-13,light(.74)],['halfshaft',-39,16,{scale:.6}],['spark-coils',-31,14,{scale:.61}]])
  }
  {
    const b=plant('recruit','Fit for Life',162,474,'A concrete running track runs in front of two narrow doors. Tall trees are growing out of the bleachers.',
      {main:14,cross:5,surface:'street',via:'east',spur:'south'},[16.71,14.3],'below')
    b.paint((u,v)=>{
      if((v===13||v===14)&&u>=-4&&u<=13)return 'cement'
      if((v===12||v===15)&&u>=-4&&u<=13)return 'crack'
      if(v>=12&&v<=15&&(u===-5||u===14))return 'cement'
    })
    b.block('screen','ward',7,6,{...materials.security,...fallen})
    b.block('coach','lodge',-5,6,shed)
    b.block('track','hearing',-6,16,{...materials.security,stock:[
      ['belt','treadmill',1.67,1.24,desk],['seat','weight-bench',4.44,1.72,desk],
      ['tap','ceramic-sinks',5.07,.69,seat],['pad','long-mat',1.27,3.42,flat],
      ['clock','small-screen',4.59,3.63,seat]]})
    b.wall('view',1,7.75,'u',['round-rail','round-rail',1,'round-rail','round-rail'])
    step(b,[['left','empty-pew',2.29,8.74,desk],['spectator','juniper',3.72,9.17],
      ['right','empty-pew',5.21,8.77,desk],['tall','tree',4.81,10.36],
      ['entry','signal-stack',6.39,10.63],['box','empty-box',11.46,11.82,low],
      ['private','stretcher',13.67,10.51,desk],['fence','smashed-fence-section',7.32,16.82,low],
      ['chalk','earth-line',4.65,13.53,flat],['tape','earth-line',5.96,13.18,flat],
      ['start','bent-lantern',.73,15.8,{...light(.52)}],['shade','juniper',-3.81,11.55]])
    b.story('screen-bedside','Draft-board weigh cot','The built-in scale marks green above a hundred pounds and red below. Someone wedged a heavy lead weight beneath the blanket to push recruits over the line.')
    b.story('coach-meal','Trainer’s lunch','A dusty jar of lard sits beside a spoon stamped GOVERNMENT PROPERTY, with the names of every underweight kid the recruiter pushed through scratched around the rim.')
    b.story('track-belt','Treadmill belt','The treadmill’s heavy rubber belt holds two kinds of dust prints: bare feet trudging forward, and army boots marching back.')
    b.finishStudy(['track-clock','Track clock','One lane counter on the old running-track timer is still blinking red.',
      'A paper tag taped around the bulb notes that every recruit assigned to Lane Six was twelve years old—the lane officially reserved for men over thirty.',['red-pilot-light',22,-3,{...light(.5)}]],
      'screen-monitor','Fitness board','Right beside the power cutoff, somebody carved a tiny school bell into the steel.',
      'One final draft roster sits queued in the computer, every light glowing green. A tinny speaker keeps repeating a request for immediate frontline transfer.',[
        ['halt','Cut the power to the fitness board.','The green roster lights blink out one by one in reverse order. The last one clings on for a long, stubborn minute before dying.',{minutes:5}],
        ['excuse','Strike lane six from the draft roll.','A thin strip of printout paper curls onto the floor: twenty-three recruits officially excused from military service on account of age.',{minutes:16,xp:14}]],
      [['dark-runner',8,31,{scale:.37}],['shavings',-14,37,{scale:.74}]])
  }
}
