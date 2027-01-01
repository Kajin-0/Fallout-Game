import fs from 'node:fs'
const {M,K,E}=process.env
const {cameraFence}=await import(M+'/survey/camera.mjs')
const read=f=>JSON.parse(fs.readFileSync(f))
const rows=[]
for(const [layer,{file,index,points}]of Object.entries(read(E+'/metrics/camera.json'))){
 if(!points.length)continue
 const map=read(file).maps[index],bound=cameraFence(map)
 for(const p of points){
  const q=bound?.(p.x,p.y)
  rows.push({layer,...p,scroll:map.survey.scroll.length,offset:q?Math.round(Math.hypot(q.x-p.x,q.y-p.y)):null})
 }
}
const live=[]
for(const m of read(K+'/survey/bound.json').pages)for(const e of m.exits||[])
 live.push({map:m.id,source:m.survey?.source,level:m.survey?.level,to:e.to,gate:e.when||null})
fs.writeFileSync(E+'/metrics/limits.json',JSON.stringify(rows))
fs.writeFileSync(E+'/metrics/bound.json',JSON.stringify(live))
console.log(rows.length,rows.filter(x=>x.offset>0).length,rows.filter(x=>x.offset===null).length,live.length,live.filter(e=>e.gate).length)
console.log(live.filter(r=>['heaps','sort'].includes(r.map)).map(e=>[e.map,e.to,e.gate]))
