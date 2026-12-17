const fs=require('fs'),assert=require('assert/strict')
process.chdir(__dirname)
fs.mkdirSync('proof',{recursive:true})
const start=require('./browser.cjs')
start('../Last_Draw_22.html','proof',async({p,ev,key,loc,click,snap,drag,errors})=>{
 const ok=async(fn,name)=>{const result=await ev(fn);assert(result,name);console.log('PASS',name)}
 const wait=fn=>p.waitForFunction(fn,null,{timeout:9000})
 const size=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(160)}
 if(process.env.QUICK){await size(1280,720);await ev(()=>inspectCache())}else{
 await size(1600,900)
 await snap('yard')
 await ev(()=>{state.combat.foe.hp=0;go('cache')});await wait(()=>modal.open&&modal.classList.contains('loot22')&&!motion20)
 await snap('supply')
 for(const [w,h] of [[1920,1080],[1440,900],[1024,768],[2560,1080],[3840,1080],[1280,720]]){
  await size(w,h)
  const status=await ev(()=>{
   const m=modal.getBoundingClientRect(),f=field.getBoundingClientRect(),r=world.getBoundingClientRect(),b=$('#deck').getBoundingClientRect();
   return [r.left,r.right-innerWidth,r.top,r.bottom-f.bottom,m.left,m.top,f.bottom-m.bottom,innerHeight-b.bottom,innerWidth-b.right]
  })
  console.log(w,h,status.map(Math.round).join(','))
  assert(status[0]<1&&status[1]>-1&&status[2]<1&&status[3]>-1&&status.slice(4,7).every(n=>n>=-1)&&status.slice(7).every(n=>Math.abs(n)<1))
  if(w===2560)await snap('wide')
 }
 }
 const src='.well.right ',left='.well:not(.right) ',item=k=>'[data-loot="'+k+'"]'
 await ok(()=>!$('.well [data-loot=power]')&&$('.well.right [data-loot=ammoAP]'),'equipped gear protected, four supply stacks')
 await drag(src+item('wrench'),left.trim())
 await ok(()=>state.bag.wrench===1&&!state.cacheBag.wrench,'drag takes one')
 await click(src+item('ammoAP'))
 await loc('.amount input[type=number]').fill('4');await key('Enter')
 await ok(()=>state.cacheBag.ammoAP===8&&state.bag.ammoAP===4,'split quantity')
 await click('.scroll.down:not(.right)')
 await ev(()=>{const b=$('.well');b.focus()});await key('End')
 await drag(left+item('wrench'),src.trim())
 await ok(()=>state.cacheBag.wrench===1&&!state.bag.wrench,'drag back to container')
 await click(src+item('ammoAP'));await key('Escape')
 await ok(()=>modal.open&&!$('.amount')&&state.cacheBag.ammoAP===8,'cancel quantity')
 await ev(()=>$('.well').focus());await key('Home');await click(left+item('caps'))
 await loc('.amount input[type=number]').fill('13');await key('Enter')
 await ok(()=>state.caps===137&&state.cacheBag.caps===13,'stored caps')
 await click('.take')
 await ok(()=>state.caps===150&&!modal.open&&state.searched&&state.bag.ammoAP===12&&state.bag.wrench===1,'take all once')
 await ev(()=>inspectCache());await ok(()=>$('.take').disabled,'empty persists');await key('Escape')
 await ev(()=>{restart();state.combat.foe.hp=0;state.combat.foe.loot={tail:1};go('enemy')});await wait(()=>modal.open&&modal.classList.contains('loot22'))
 await snap('corpse');await click(src+item('tail'));await click('.done')
 await ev(()=>{saveSlot21(0);loadSlot21(0);openLoot()})
 await ok(()=>state.bag.tail===1&&!state.combat.foe.loot.tail&&$('.take').disabled,'corpse saved and restored')
 await key('Escape');await ev(()=>restart());await key('3')
 await click('.choices button:has-text("Dottie")')
 await wait(()=>modal.open&&modal.classList.contains('loot22'))
 await snap('steal')
 await ok(()=>!$('.take')&&!!$('.lock'),'no theft bulk bypass')
 await ev(()=>{window.r22=Math.random;Math.random=()=>0})
 await click(src+item('soda'));await ev(()=>{$('.well').focus()});await key('End')
 await click(left+item('soda'))
 await ok(()=>!state.bag.soda&&state.pockets22.cook.soda===1,'steal and plant')
 await ev(()=>{Math.random=()=>.9999})
 await click(src+item('soda'));await ev(()=>{Math.random=window.r22})
 await ok(()=>!modal.open&&state.pockets22.cook.soda===1&&!state.bag.soda,'caught transfer leaves both inventories intact')
 for(const id of ['keeper','fitter','clerk','walker21']){
    await ev(id=>{restart();state.combat.foe.hp=0;approach22(id)},id)
    await wait(()=>modal.open&&modal.classList.contains('loot22'))
    console.log('target',id,await loc('.stamp').textContent());if(id==='keeper'){
     await ok(()=>state.merchants.keeper.caps===500&&!!$('.well.right [data-loot=caps]'),'barter wallet')
    }
    await key('Escape')
 }
 await ev(()=>restart());await key('f');await p.waitForTimeout(300)
 await ok(()=>!!document.fullscreenElement,'fullscreen entry')
 await key('f');await p.waitForTimeout(200);await ok(()=>!document.fullscreenElement,'fullscreen exit')
 await ev(()=>{restart();state.active=1;const f=state.combat.foe;const n=player.cell.near.find(o=>o.y===player.y&&o.x>player.x);Object.assign(f,{cell:n,x:n.x,y:n.y});positionFoe();renderSlot()})
 await click('#enemy');await wait(()=>state.combat.action?.kind==='kick')
 await wait(()=>state.combat.action?.t>=.34);await snap('attack')
 await wait(()=>!state.combat.action)
 await ok(()=>state.combat.attacks>0||state.combat.ap<10,'scorpion attack consumes AP')
 const shot=await ev(()=>{
  const cv=document.createElement('canvas');cv.width=1440;cv.height=6*205;const g=cv.getContext('2d')
  g.fillStyle='#393a39';g.fillRect(0,0,1440,1230);g.font='19px monospace'
  let count=0
  for(const [j,k] of [null,'leather','combat','metal','jacket','power'].entries()){
   restart();wear(state,k);state.active=1;const f=state.combat.foe,skin=playerSkin()
   g.fillStyle='#eee5cb';g.fillText(skin,12,100+j*205)
   for(let d=0;d<6;d++){
    const r=[150,90,30,-30,-90,-150][d]*Math.PI/180;
    f.x=player.x+90*Math.sin(r);f.y=player.y+Math.round(55*Math.cos(r))
    const c=state.combat;c.active=true;c.action={kind:'kick',t:0,span:1,wind:6.5/16}
    for(let i=0;i<16;i++){
     c.action.t=(i+.5)/16
     const pose=pose18(player,c,playerCell(skin,poseFor(player,c)))
     if(pose!==119+i||strikeView()!==d)throw Error('frame '+skin+' '+d+' '+i)
     count++
     if(i===6)castFrame(g,skin,d,pose,210+d*217,170+j*205,155*(k==='power'?1:.94))
    }
   }
  }
  restart();return [count,cv.toDataURL().split(',')[1]]
 })
 console.log('poses',shot[0]);assert.equal(shot[0],576)
 fs.writeFileSync('proof/kicks.png',Buffer.from(shot[1],'base64'))
 console.log('errors',errors)
}).catch(e=>{console.error(e);process.exitCode=1})