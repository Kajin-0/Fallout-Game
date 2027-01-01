import {test} from 'node:test'
import assert from 'node:assert/strict'
import {artwork} from './render.mjs'
import {facingPlayer,foreground} from './survey/foreground.mjs'
import {surveyRoofKey,address} from './world.mjs'

// Independent source projection. Column 199 is the western origin. The
// constant camera translation cancels in the two CE comparisons.
function source(n){
  const column=199-n%200,row=Math.floor(n/200),pairs=column>>1
  return [48*pairs+32*(column%2)+16*row,12*(row-pairs)]
}
function pin(n){
  const [x,y]=source(n)
  return {x:411+x*84/32,y:3584+y*32/12}
}
test('paired MAP rows and columns, including eastern overhangs',()=>{
  for(let n=0;n<40000;n++){
    const u=99-Math.floor(n%200/2),v=Math.floor(n/400)
    assert.equal(surveyRoofKey(pin(n)),[u,v].join())
  }
})
test('side, return and excluded transparency cases in source pixels',()=>{
  const front=([x,y],[u,v])=>u-x<=-4*(v-y)
  const right=([x,y],[u,v])=>u-x<=1.3333333333333335*(v-y)
  for(const a of [17488,15288,20101,20100])for(let b=14800;b<20600;b+=4){
    const A=source(a),B=source(b)
    const f=front(A,B),r=right(B,A)
    const expected=[r,f,f||r,f&&r,r&&!front(B,A),f&&!right(A,B),f||r,f&&r]
    for(const [i,want]of expected.entries())assert.equal(facingPlayer(i,pin(a),pin(b)),want)
    assert(!facingPlayer(-1,pin(a),pin(b)))
  }
})

test('translated native cap retains the jamb in play and still cuts in the editor',()=>{
  const map={origin:[327,3589],survey:{},landscapeInput:{},spatial:1}
  const cell=pin(198),group='store',actor={...cell,cell}
  assert.notEqual(address(map,actor),surveyRoofKey(cell))
  const scene={map,roofCells:new Map([['0,0',group]]),
    roofs:[{p:{survey:true,id:'cap'},o:{id:'store-cap-80'},group}],
    groundObjects:[{o:{id:'edge',x:495,y:3584,cutaway:true},anchor:cell,
      rect:{x:452,y:3312,w:50,h:280},p:{survey:true,id:'j',layer:'walls'},group}]}
  let input
  const art=new Map([['j',{image:{},visibility:(_e,_i,_p,m)=>{input=m}}]])
  const view=artwork(scene,art,{base:{},roofs:new Map([[group,{}]])})
  function sample(person,cut=false){
    const g={globalAlpha:1,drawImage(){},save(){},restore(){}},list=[]
    view.enqueue(list,g,person,1,cut)
    list.find(q=>q.entry).draw()
    return [view.reveal.get(group),g.globalAlpha]
  }
  assert.deepEqual(sample(actor),[1,1])
  assert.equal(input.tile,cell)
  assert.deepEqual(sample({...actor,x:actor.x+70}),[1,1])
  assert.deepEqual(sample({...actor,cell:pin(197)}),[0,1])
  assert.deepEqual(sample(null,true),[1,0])
})

test('mask tracks offset feet, side uses tile, placed end overrides the default',t=>{
  const calls=[],prior=globalThis.document
  t.after(()=>{globalThis.document=prior})
  globalThis.document={createElement(){
    const canvas={}
    const g={canvas,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData(q){canvas.alpha=q.data[3]},clearRect(){},drawImage(...args){calls.push(args)}}
    canvas.getContext=()=>g
    return canvas
  }}
  const mask=btoa(String.fromCharCode(64)+'\0'.repeat(129*98-1))
  const paint=foreground({x:0,y:25,w:129,h:98,mask,defaults:{wall:1},exceptions:{original:{j:5}}})
  const e={o:{id:'j',x:0,y:0},p:{id:'wall',layer:'walls'},rect:{x:0,y:-120,w:100,h:120}}
  const img={width:100,height:120},tile={x:-84,y:0}
  const show=(x,source)=>paint(e,img,()=>{},{actor:{x,y:12},tile,source})
  assert(show(10)&&show(20))
  assert.equal(calls[0][0],paint.egg.mask)
  assert.equal(calls[0][0].alpha,128)
  assert.deepEqual(calls.map(a=>a.slice(1,3)),[[-158,-60],[-148,-60]])
  assert.equal(show(10,'original'),undefined)
  assert.equal(calls.length,2)
})
