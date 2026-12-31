import {integer} from './content.mjs'

// Shared two-way storage. Validate the complete transaction before writing.
export function transfer(s,stock,selection,deposit,pack){
  const exchange=pack.exchange||globalThis.planGoods2274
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
        if(!exchange&&(s.weapons?.[key]?.rounds||key==='pistol'&&s.rounds))return 'Unload the weapon first.'
      }
      bag[key]=(bag[key]||0)+n
    }
  }
  if(exchange){
    const items=Object.fromEntries(rows.filter(r=>r.kind==='bag').map(r=>[r.key,r.n]))
    const cash=rows.find(r=>r.kind==='caps')?.n||0
    const commit=exchange(s,stock,deposit?items:{},deposit?{}:items,deposit?cash:0,deposit?0:cash)
    if(!commit)return 'Check the quantity and carry weight.'
    return commit()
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
