// Bind only the surveyed Courtyard. The fixture owns its inventory even if
// the display label, sprite, door state or the district's live grid changes.
import {occupancy,paths} from '../../world.mjs'
import {integer,object,counts} from '../../content.mjs'

// Offsets are working sides relative to a fitting on the 84 x 32 grid.
// A table supports its contents. Ignore only that table on the final ray.
// The two renamed fixtures keep the smaller story target on their face.
const shelf=[[0,64],[42,32],[-84,64]]
const book=[[-42,32],[0,64],[-84,0]]
const locker=[[42,32],[0,64],[84,64]]
const units=new Map()
function unit(key,proto,name,sides,extra={}){
  const id=typeof key==='number'?'survey-'+key:key
  units.set(extra.alias||id,{key:'outer-court/0/'+id,proto,name,sides,...extra})
}
unit(56056,'sv-i75-152','Wooden shelves',shelf)
unit(56672,'sv-i75-152','Wooden shelves',shelf)
// Each pair has a continuous surface. Use a single marker and stock key.
// The display end of the shelf is already within the main shelf silhouette.
unit(59516,'sv-i78-155','Wooden shelves',book,
  {end:['survey-65184','sv-i79-156'],hit:[.54,.5,.88,.7]})
unit(57112,'sv-s406-404','Computer desk',[[84,0],[126,32],[126,-32]],
  {end:['survey-61972','sv-s407-405'],hit:[1,.77,1.46,.56]})
unit(57640,'sv-i58-132','Locker',locker,{lid:true})
unit(62236,'sv-i58-132','Locker',locker,{lid:true})
unit(65716,'sv-i84-169','Table supplies',[[42,32],[0,64],[-42,32]],
  {support:'survey-65628',hit:[.5,.52,.68,.34]})
unit(79552,'sv-i85-170','Table supplies',[[-84,0],[-42,32],[0,64]],
  {support:'barracks-lucky',hit:[.34,.32,.5,.24]})
unit(74956,'sv-i102-187','Desk',[[-84,0],[-126,32]],
  {alias:'barracks-cot-a',detail:'berth',hit:[.17,.45,.26,.36]})
unit(121472,'sv-i18-66','Wooden desk',[[42,32],[-84,64]])
unit(126316,'sv-i10-63','Bookcase',book)
unit(145400,'sv-i10-63','Bookcase',book)
unit(145928,'sv-i19-67','Wooden desk',[[-42,32],[-84,0],[0,64]])
unit(182032,'sv-i58-132','Locker',locker,
  {alias:'field-plant',detail:'badge',lid:true,hit:[.54,.29,.56,.26]})
unit(182392,'sv-i101-186','Desk',[[-42,32],[-84,64],[84,0]])
unit(184124,'sv-i56-130','Footlocker',[[-42,32],[-84,0],[42,32]],{lid:true,low:true})
unit(196740,'sv-i61-135','Locker',[[-84,0],[-42,-32]],{lid:true})
unit('petition','clean-steel-desk','Steel desk',[[-42,64],[-84,32]],{hit:[.42,.5,.62,.48]})

unit('shared','sv-i58-132','Bunkhouse locker',locker,{lid:true})
const keys=new Set([...units.values()].map(u=>u.key))
export function validCourtyard(book,items){
  return book===undefined||object(book)&&Object.entries(book).every(([key,stock])=>
    keys.has(key)&&object(stock)&&integer(stock.caps,0,1000000)&&counts(stock.bag,Object.keys(items)))
}

function available(o,u){
  return o?.proto===u.proto&&o.detail===u.detail&&(!u.alias||u.key==='outer-court/0/'+o.sourceId)&&
    !o.door&&!o.counter&&!o.action&&!o.container&&!o.contents&&!o.lock&&!o.locked&&!o.jammed&&
    !o.trap&&!o.owner
}

function faces(m,o,u){
  if(!available(o,u))return []
  const result=[]
  for(const [dx,dy] of u.sides){
    const x=o.x+dx,y=o.y+dy,c=m.scene.at({x,y})
    if(c&&c.x===x&&c.y===y&&c.near.length&&!m.trace(c,o,'interact',u.support||o.id))result.push(c)
  }
  return result
}
export function fitCourtyard(z,m,ordinary=m){
  const {map,ids}=m.scene
  if(z.id!=='outerCourtyard'||map.id!=='outer-court'||map.elevation!==0||map.survey?.source!=='vctyctyd')return
  for(const [id,u] of units){
    const e=ids.get(id),o=e?.o
    if(!available(o,u))continue
    if(u.end){
      const [id,proto]=u.end,end=ids.get(id)?.o
      if(!available(end,{proto})||end.x!==o.x+84||end.y!==o.y+64)continue
    }
    if(u.support){
      const base=ids.get(u.support)?.o
      if(base?.x!==o.x||base.y!==o.y)continue
    }
    const key='part-'+id,r=e.rect
    const [x,y,w,h]=u.hit||[.5,.5,.78,.7]
    const sides=faces(m,o,u)
    if(!sides.length)continue
    z.zoneProps[key]={...z.zoneProps[key],name:u.name,label:'Search '+u.name,
      examine:o.examine||'You see a '+u.name.toLowerCase()+'.',look:false,
      x:r.x+r.w*x,y:r.y+r.h*y,hit:[r.w*w,r.h*h],subject:id,
      reach:u.low?'pickup':'use',anchor:[sides[0].x,sides[0].y],goal:{x:o.x,y:o.y,id},courtyard:u.key}
  }
  // Always delegate to the original methods, including after a door rebuild.
  const {approach,closeTo}=ordinary
  m.approach=(item,start)=>{
    if(!item.courtyard)return approach(item,start)
    const occupied=occupancy(m.scene,m.actors())
    const sides=faces(m,ids.get(item.subject).o,units.get(item.subject)).filter(c=>!occupied.has(c))
    if(sides.includes(start))return start
    const {cost}=paths(start,{occupied})
    return sides.filter(c=>cost.has(c)).sort((a,b)=>cost.get(a)-cost.get(b))[0]
  }
  m.closeTo=(item,p)=>item.courtyard
    ?faces(m,ids.get(item.subject).o,units.get(item.subject)).includes(p.cell)
    :closeTo(item,p)
}

// Stage all changes before applying a stack or Take All. Do not run
// corpse, skill, merchant, cache or first-opening reward callbacks.
export function transfer(s,stock,selection,deposit,pack){
  const from=deposit?s:stock,to=deposit?stock:s
  const rows=selection?[selection]:Object.entries(from.bag).map(([key,n])=>({kind:'bag',key,n}))
  if(!selection&&from.caps)rows.push({kind:'caps',key:'caps',n:from.caps})
  const bag={...to.bag}
  for(const {kind,key,n} of rows){
    if(!integer(n,1,1000000))return 'Invalid quantity.'
    if(kind==='caps'){
      if(n>from.caps||to.caps+n>1000000)return 'Cannot move that much money.'
    }else{
      if(kind!=='bag'||!Object.hasOwn(pack.items,key)||!Object.hasOwn(from.bag,key)||
         n>from.bag[key]||!integer((bag[key]||0)+n,1))return 'Cannot move that stack.'
      if(deposit){
        if(n>pack.loose(s,key))return 'That item is in use.'
        const item=pack.items[key]
        if(['Access','Papers'].includes(item.kind)||key==='key'||key==='tag'||key==='wrench'&&!s.story.toolIssued)
          return 'Keep that with you.'
        if(s.weapons?.[key]?.rounds||key==='pistol'&&s.rounds)return 'Unload the weapon first.'
      }
      bag[key]=(bag[key]||0)+n
    }
  }
  if(!deposit&&pack.weight({...s,bag})>Math.max(pack.limit(s),pack.weight(s)))return 'That is too heavy to carry.'
  for(const {kind,key,n} of rows){
    if(kind==='caps'){from.caps-=n;to.caps+=n}
    else{
      from.bag[key]-=n
      if(!from.bag[key])delete from.bag[key]
      to.bag[key]=bag[key]
    }
  }
}

export function searchCourtyard(z,m,item){
  const u=units.get(item.subject),key=item.courtyard,owner=state
  const canUse=()=>state===owner&&window.ACTIVE_ZONE_ID===z.id&&z.mapper===m&&
    !state.story.imprisoned&&!inBattle()&&z.zoneProps[item.id]?.courtyard===key&&
    key===u?.key&&!m.hidden(item)&&m.closeTo(item,player)
  if(!canUse())return warn('Move close to the clear side first.')
  const book=state.story.courtyardStorage??={}
  const stock=book[key]??={bag:{},caps:0}
  const pack={items:goods,loose:loose16,weight:totalWeight21,limit:carryWeight21}
  const move=(selection,deposit)=>{
    storage.error=canUse()&&state.story.courtyardStorage?.[key]===stock
      ?transfer(state,stock,selection,deposit,pack)
      :'You cannot reach that now.'
    return !storage.error
  }
  const storage={
    image:m.fixtureImage(item.subject),
    take:selection=>move(selection,false),deposit:selection=>move(selection,true),
    lid(open){
      if(!u.lid){if(open)audio.play('lootOpen');return}
      const motion=m.container(item.subject,open)
      audio.play(open?'lockerOpen':'lockerClose')
      renderScene16()
      return motion
    }
  }
  loot22(key,u.name,stock.bag,false,stock,{storage})
}
