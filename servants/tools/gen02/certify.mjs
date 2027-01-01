import {reviews,planKey} from './digest.mjs'
import {hash} from '../gen01/stop.mjs'
import {join} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {read} from './scan.mjs'
import {version,context,options,pad,qualify} from './library.mjs'
const [kit,out]=process.argv.slice(2)
const ctx=context(kit),{list}=read(join(out,'scan.json')),manifest=[],rejections=[]
mkdirSync(join(out,'projects'),{recursive:true})
const old=new Set(list.filter(d=>d.old).map(d=>d.geometry))
for(const d of list){
  const {ref,roof,geometry}=d
  const fail=(stage,reason)=>rejections.push({ref,roof,geometry,stage,reason})
  if(!d.old){
    if(d.conflict){fail('survey','Overlapping roof');continue}
    if(d.walls<4||d.area<9||d.width<3||d.height<3||d.width>40||d.height>40){fail('survey','Outside whole course limits');continue}
    if(old.has(geometry)||manifest.some(x=>x.geometry===geometry)){fail('alias','Repeated geometry');continue}
  }
  const ids=d.old?[]:options(ctx,d)
  const trials=ids.length?[ids,[]]:[[]]
  for(const fit of trials){
    try{
      const entry={...d,fit}
      const {text,root,proof}=qualify(ctx,pad(ctx,d),entry)
      const key=d.old||geometry
      const tier=d.old?'R03':(proof.rooms?'closed':'open')+(fit.length?'-fitted':'-shell')
      const review=reviews[key]
      const plan=planKey(root.maps[0],ctx.reg)
      const accepted=review?.ref===ref&&review.review==='approved'&&review.sha===hash(text)&&!manifest.some(x=>x.accepted&&x.plan===plan)
      manifest.push({...entry,key,tier,proof,plan,accepted,review:review?.review||'unreviewed',role:review?.role||'candidate',sha:hash(text)})
      writeFileSync(join(out,'projects',key+'.json'),text)
      console.log(key,tier,ref,proof.rooms,proof.faces.length)
      break
    }catch(e){
      const reason=e.message.split('\n')[0].slice(0,120)
      fail(d.old?'R03':fit.length?'fitted':'shell',reason)
      if(d.old)console.error(d.old,reason)
    }
  }
}
writeFileSync(join(out,'manifest.json'),JSON.stringify({version,manifest,rejections}))
console.log('certified',manifest.filter(x=>x.accepted).length,'incl',manifest.filter(d=>d.old).length,'inherited')
