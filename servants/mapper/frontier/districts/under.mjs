import {street,cut} from './street.mjs'
import {step,low,flat,light,leave,talk,yes,node} from '../author.mjs'
import {open} from '../lines.mjs'

// Same gold bearing strike, three workings. A ladder at the bottom of
// the old escape raise comes out by the cage on the first level.
export function under(root,reg,path){
  const b=street(root,reg,'redding','turnout','Redding · The empty tram',{
    level:-1,main:11,cross:2,surface:'sub',spur:'south'})
  cut(b,[[-4,6.16],[12,6.16],[14,9],[13,15],[7,17],[-3,17],[-5,13]])
  b.wall('top',-4,6.12,'u',Array(3).fill('long-basalt-ledge'))
  b.wall('mid',-4,9.41,'u',['long-basalt-ledge',2.37,'long-basalt-ledge'])
  b.wall('end',8.83,9.37,'v',['basalt-spandrel','cavern-end','hewer-seam'])
  b.wall('wall',13.48,8.16,'v',['hewer-seam','crosscut-joint','timberless-seam','cavern-end','timberless-seam'])
  b.wall('face',-.78,12.98,'v',['timberless-seam','cavern-end','crosscut-joint'])
  b.wall('foot',-3.45,16.78,'u',['long-basalt-ledge','long-basalt-ledge'])
  b.wall('off',6.92,13.04,'u',['long-basalt-ledge'])
  step(b,[['lunch','empty-box',-3.45,7.37,low],['dry','bedroll',-.8,7.07,flat],
    ['pulley','reel',5.58,7.31,low],['tow','halfshaft',7.23,7.27,low],
    ['wheel','ore-carrier',7.62,12.22,low],['boot','coal-spall',8.27,11.97,flat],
    ['staple','jack',-.18,12.44,low],['stop','tip-wagon',-2.52,14.53,low],
    ['hole','stair-hole',3.04,16.11,flat],['rim','safety-v',4.1,15.33],
    ['map','field-telephone',4.94,14.75,low],['car','tip-wagon',10.34,10.83,low]])
  for(let j=-3;j<10;j++)b.on('track-'+(j+3),j===2?'switch-cut':'tied-track',j+.4,11.65,flat)
  b.story('dry','Sleeping bag','The red light falls on a patch worn bare by one shoulder. The left boot is under it.')
  b.story('wheel','Ore cart','The lining is made out of feed sacks. It’s good ore if they worry about losing dust.')
  b.lamp('stopper',11.34,11.54,'red-pilot-light')
  b.lamp('cage',1.89,15.47,'oil-light')
  b.operate('map','Hand crank phone','The cord runs down the hole. The number on the plate has a little drawing of a fish beside it.',
    'Someone breathes at the far end. “All right. I’ll take the kid.” The line goes dead and a flag drops.',['red-pilot-light',27,-21,light(.6)])
  b.finish(2,11)

  const c=street(root,reg,'redding','tailrace','Redding · Below the waterline',{
    level:-2,main:8,cross:4,surface:'sub',via:'east'})
  cut(c,[[.47,4.21],[8.29,4.21],[10.27,7.92],[10.27,19.91],[4.29,22.77],[-3.82,20.5],[-4.21,12.1]])
  c.wall('toe',1,4.27,'u',['long-basalt-ledge'])
  c.wall('cut',-.17,6.44,'v',['timberless-seam','timberless-seam','cavern-end'])
  c.wall('rib',1.21,10.06,'u',['long-basalt-ledge'])
  c.wall('neck',6.45,10.06,'v',['crosscut-joint','timberless-seam','basalt-spandrel'])
  c.wall('side',10.25,8.12,'v',Array(6).fill('timberless-seam'))
  c.wall('pumpline',-3.97,14.17,'u',['long-basalt-ledge'])
  c.wall('face',4.92,16.88,'v',['hewer-seam','timberless-seam','cavern-end','basalt-spandrel'])
  c.wall('bar',-2.32,20.75,'u',['long-basalt-ledge'])
  step(c,[['stile','ladder',3.85,4.74,low],['rope','reel',5.91,5.58,low],
    ['call','field-telephone',6.11,9.02,low],['cold','dripping-ore-shelf',9.66,13.36,low],
    ['wet','oil',8.85,14.26,flat],['pool','oil',8.15,14.82,flat],
    ['run','feed-pipe',1.06,15.28,low],['drain','reciprocating-pump',-.47,16.88,{foot:[126,49]}],
    ['kink','intake-elbow',-.75,18.32,low],['pan','basin',2.21,17.73,low],
    ['tub','bathtub',-2.45,19.43,low],['float','iron-grate',6.57,17.75,flat],
    ['spur','loose-ironstone',4.73,14.82,low],['heat','heater',1.28,7.82]])
  c.story('call','Field phone','A rubber sleeve keeps the damp out of the mouthpiece. Somebody has chewed through it.')
  c.story('tub','Tin bath','A piece of hose makes a fine fishing pole. A rat skull makes a very poor fish.')
  c.operate('drain','Mine pump','A canvas strap holds the inlet clear of the bottom. The little priming cup is brimming.',
    'The pump catches. Clots of grey mud splash up through the grate.',['coal-spall',130,23,{scale:.76}]).action.apply.minutes=3
  c.lamp('ladder',3.16,5.57,'oil-light')
  c.lamp('sump',1.45,16.94,'glass-light')
  const answer=talk(root,'night-drain','“They can’t get me a second man. So they’re trying to get me half a one.”',[leave()],{
    switch:node('“I said I’d take the kid. He’s twelve. Up there he’d still be twelve, but he’d be hungry.”',leave())
  },[open(yes('turnout-map'),'switch')])
  c.at('night-drain','Virginia','Sump watch','Vest',3.28,15.83,answer)
  c.finish(3.71,7.43)

  const d=street(root,reg,'redding','raise','Redding · Blind raise',{
    level:-2,main:13,cross:7,surface:'sub',via:'west',spur:'north'})
  cut(d,[[-4.11,9.17],[6.33,4.91],[14.34,6.23],[14.5,13.19],[13.44,17.12],[-4.2,17.12]])
  d.wall('top',5.91,4.91,'u',['long-basalt-ledge'])
  d.wall('bore',-4.17,9.42,'u',['long-basalt-ledge','long-basalt-ledge'])
  d.wall('blade',6.32,7.88,'v',['timberless-seam','crosscut-joint','hewer-seam','basalt-spandrel'])
  d.wall('tip',9.27,6.58,'v',Array(4).fill('timberless-seam'))
  d.wall('rock',-.72,12.4,'u',['long-basalt-ledge'])
  d.wall('turn',7.78,14.97,'u',['long-basalt-ledge'])
  d.wall('salt',14.49,7.29,'v',Array(4).fill('timberless-seam'))
  d.wall('base',-4.05,17.12,'u',['long-basalt-ledge','long-basalt-ledge'])
  step(d,[['skip','mine-rubble-fan',.18,11.11,{scale:.69,foot:[98,39]}],
    ['cream','crystalline-slab',3.94,10.31,low],['leak','mineral-flue-mouth',13.93,9.22],
    ['tooth','forked-ore-seam',13.24,10.16,low],['lamp','bent-lantern',10.21,12.84,{...low,...light(.6)}],
    ['fuse','reel',12.32,8.38,low],['loose','coal-spall',11.73,8.41,flat],
    ['plug','caved-hole',11.61,6.84,flat],['strap','halfshaft',5.27,11.96,low],
    ['back','ladder',7.56,5.41],['bags','sacks',3.72,16.23,low],
    ['shade','blanket',3.3,15.43,flat],['old','bottles',2.51,16.02,low]])
  d.lamp('up',8.46,6.44,'oil-light')
  d.lamp('lunch',2.31,15.82)
  d.story('plug','Blown roof','The timbers have been chopped from this side. The last few strokes mark the floor.')
  d.story('bags','Lunch sacks','Each bag holds a smaller bag sewn from the same cloth. Big sandwich, little sandwich.')
  d.operate('fuse','Signal line','The wire runs over the rubble into a clean bore just big enough for a fist.',
    'One tug brings out the whole wire. Someone at the other end made a loop and slipped a key ring over it.',['rim',31,22,{scale:.57}])
  d.finish(6.6,13.71)
  path('drift',[-4.12,11.31,2.89],'turnout',[12.28,11.13,-.29],3,{out:'Follow the tram line',back:'Back toward the hoist'})
  path('turnout',[2.54,15.84,.59],'tailrace',[3.59,5.95,-2.17],2,{out:'Down to the sump',back:'Up to the tram'})
  path('tailrace',[8.6,18.63,.67],'raise',[-3.13,13.88,2.84],3)
  path('raise',[7.37,6.32,-2.13],'drift',[-2.51,14.01,.62],4,{out:'Climb the escape ladder',back:'Descend the old escape shaft'})
}
