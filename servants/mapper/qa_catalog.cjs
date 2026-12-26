'use strict'
// Exercise the actual runtime wall/leaf registrations at joined corners.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=new URL(process.argv[2]||'http://127.0.0.1:8174/mapper/')
const proof=path.resolve(process.env.GATE_PROOF||'.')
assert(root.hostname==='127.0.0.1'&&process.env.GATE_PROOF&&!proof.startsWith(path.resolve(__dirname,'../..')+path.sep))
fs.mkdirSync(proof,{recursive:true})
async function main(){
  const br=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
  const errors=[]
  try{
    const page=await br.newPage()
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(root+'kit/catalog.json')
    const report=await page.evaluate(async root=>{
      const W=await import(root+'world.mjs'),R=await import(root+'render.mjs')
      const kit=await R.loadKit({lazy:true}),map=W.blank(kit.reg,2300,1300)
      const rows=[
        ['Triage','common-brick-u brick-entry brick-vent common-brick-u','common-brick brick-vent-v common-brick','ochre-row'],
        ['Lift','siding-black-u slide-u service-window','shadow-v open-frame','steel-line'],
        ['Machinery','column-u pump-entry-u column-u','rivet-v','diamond-cast'],
        ['Service gallery','post-u vault-beam post-u','post-v post-v','pavers'],
        ['Works access','clay-cap lit-portal-u clay-cap','lit-portal-v','rough-tiles'],
        ['Valve room','cable-u connector level-u','cable-v cable-v cable-v','grid-rib'],
        ['Pen','wire-corral round-rail wire-corral','split-corral twin-rail','stamp'],
        ['Bridge','clay-cap viaduct-u clay-cap','viaduct-v','cinder-apron'],
        ['Railings','net-u net-u gate-u net-u','net-v net-v net-v','rut'],
        ['Control booth','plank-u office-gap-u plank-u','timber-side office-gap-v','terracotta'],
        ['Steel bay','bay-rib track-portal bay-rib','plating-v','scoured'],
        ['Warehouse','boards board-door boards','boards-end door-return','boards-floor']
      ]
      const ids=rows.flatMap(([,a,b,ground])=>[...a.split(' '),...b.split(' '),ground])
      const portals=[...kit.reg.values()].filter(p=>p.opening)
      for(const p of portals)ids.push(p.id,W.leafId({door:{}},p))
      await kit.prepare?.(ids)
      const boards=[]
      const checks=[]
      function board(w,h){
        const sheet=R.surface(w,h),g=sheet.getContext('2d')
        g.fillStyle='#232a29';g.fillRect(0,0,w,h)
        boards.push(sheet)
        return g
      }
      for(const closed of [false,true]){
        const g=board(1650,1480)
        for(const [i,[name,along,back,ground]] of rows.entries()){
          const entries=[]
          let u=0,v=0
          for(const [axis,ids] of [['u',along],['v',back]])for(const key of ids.split(' ')){
            const p=kit.reg.get(key)
            if(p?.axis!==axis)throw Error(key)
            const o={proto:key,id:'wall-'+entries.length,...W.project(map,axis==='u'?u:0,v)}
            if(p.opening)o.door={open:!closed}
            entries.push(o)
            if(axis==='u')u+=p.span;else v+=p.span
          }
          const scene=W.compile({...map,objects:entries,spatial:1},kit.reg)
          g.save()
          g.translate(i%3*550,Math.floor(i/3)*370)
          g.beginPath();g.rect(2,2,546,366);g.clip()
          g.fillStyle='#97856f';g.fillRect(0,0,550,370)
          const zoom=Math.min(.92,482/(96*u),322/(194+24*u+48*v))
          g.save()
          g.translate(25,16+zoom*(194+24*u));g.scale(zoom,zoom);g.translate(-map.origin[0],-map.origin[1])
          for(let a=-5;a<12;a++)for(let b=-6;b<9;b++)R.tile(g,kit.art.get(ground).image,W.project(map,a,b))
          for(const e of scene.groundObjects)R.drawPiece(g,e,kit.art)
          g.restore()
          g.fillStyle='#142322ec';g.fillRect(2,330,546,38)
          g.fillStyle='#e9cf99';g.font='bold 16px sans-serif';g.fillText(name,12,355)
          g.fillStyle='#d5dcd5';g.font='12px sans-serif';g.fillText(along,187,355)
          g.restore()
        }
      }
      for(const p of portals){
        const o={id:'door',proto:p.id,x:842,y:660,door:{open:false}}
        const e=W.describe(o,kit.reg),a={x:o.x+e.dx*(p.opening[0]+p.opening[1])/2,y:o.y+e.dy*(p.opening[0]+p.opening[1])/2}
        const width=p.width*(p.opening[1]-p.opening[0])
        const open=W.compile({...map,objects:[{...o,door:{open:true}}]},kit.reg)
        const closed=W.compile({...map,objects:[o]},kit.reg)
        const clear=open.allCells.some(c=>c.near.some(b=>W.blocker(closed.solids,c,b)))
        let thin=0
        for(let j=-4;j<=4;j++){
          const x=a.x+j*width/10,y=a.y+(x-a.x)*e.dy/e.dx-70
          const ink=k=>kit.art.get(k.p.id).alpha((x-k.rect.x)/k.rect.w,(y-k.rect.y)/k.rect.h)
          if(!ink(e)&&!ink(e.leaf))thin++
        }
        checks.push({id:p.id,width:Math.round(width),leaf:e.leaf.p.id,clear,thin})
      }
      return {boards:boards.map(img=>img.toDataURL().split(',')[1]),checks,assets:kit.art.size}
    },root.href)
    for(const [i,plate] of report.boards.entries())
      fs.writeFileSync(path.join(proof,'joints-'+(i?'shut':'open')+'.png'),Buffer.from(plate,'base64'))
    delete report.boards
    fs.writeFileSync(path.join(proof,'portals.json'),JSON.stringify(report,null,2))
    console.log('Review thresholds',report.checks.filter(t=>!t.clear||t.thin))
    assert(report.checks.every(c=>c.clear&&!c.thin))
    assert.deepEqual(errors,[])
    console.log('PASS',report.checks.length,'working entrances on a registered lattice and',report.assets,'local pieces')
  }finally{await br.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
