'use strict'
// Compare a private installation against the author's assembly path.
// No developer profile, writes to the campaign, or bypass of validation.
const {boot}=require('./checks.cjs')
boot(async({p,assert,pass})=>{
  await p.locator('#starting').waitFor({state:'hidden',timeout:75000})
  // The clock's first 250 resource entries can fill up before the
  // second read. Observe subsequent requests at the browser boundary.
  let stockReads=0
  p.on('request',q=>{if(q.url().includes('/kit/charter-'))stockReads++})
  const result=await p.evaluate(async()=>{
    const [X,W,M,K]=await Promise.all(['project','world','frontier/world','frontier/prepared'].map(s=>import('./'+s+'.mjs')))
    const root=new URL('kit/',location.href)
    const catalog=await (await fetch(new URL('catalog.json',root))).json()
    const reg=W.prototypes(catalog)
    const generated=await M.project(reg,null,'f06')
    const source=X.encode(generated.root,reg)
    K.preparedKit(reg,root,catalog.charterHash)
    const packed=await M.project(reg,null,'f06')
    const actual=X.encode(packed.root,reg)
    const edited=JSON.parse(actual)
    edited.maps.find(m=>m.id==='escrow').actors.find(a=>a.id==='voss').role='On duty'
    const old=await M.project(reg,JSON.stringify(edited),'f06')
    const prev=await M.project(reg,null,true)
    return {
      chars:actual.length,rows:packed.root.maps.length,stock:source===actual,
      original:X.encode(prev.root,reg).length,
      selected:X.page(old.root,'escrow').actors.find(a=>a.id==='voss').role,
      bank:X.page(packed.root,'escrow').actors.find(a=>a.id==='voss').name,
      charter:prev.root.charter||null,checksum:catalog.charterHash,
      title:old.root.title
    }
  })
  assert.equal(result.stock,true)
  assert(result.original<result.chars&&result.rows>300)
  assert.equal(result.selected,'On duty')
  assert.equal(result.bank,'Lenora Haskell')
  assert.equal(result.charter,null)
  assert.equal(stockReads,1)
  assert.match(result.checksum,/^[a-f0-9]{64}$/)
  pass('Byte-identical unvisited project, explicit local project wins, original four-town stock unaffected',result)
  await p.route('**/kit/charter-*.json',route=>route.fulfill({json:{format:'damaged'}}))
  const message=await p.evaluate(async hash=>{
    const {preparedKit,readStock}=await import('./frontier/prepared.mjs')
    const reg=new Map()
    preparedKit(reg,new URL('kit/',location.href),hash)
    try{await readStock(reg)}catch(e){return e.message}
  },result.checksum)
  assert.match(message,/Damaged starting project/)
  pass('Mismatched package bytes rejected before decoding')
},'frontier.html?f06=1')
