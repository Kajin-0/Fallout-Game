// Supply a new output directory. Partial studies cannot replace a saved project.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,rmdirSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {measure} from './native.mjs'
import {studies} from './courses.mjs'
import {draw,build} from './build.mjs'
import {hash} from '../../gen01/stop.mjs'

export function exportStudy(out,result){
  const {text,metrics}=result
  const writes=[['project.json',text],['evidence.json',JSON.stringify({...metrics,sha:hash(text)},null,2)]]
  mkdirSync(out)
  const created=[]
  try{
    for(const [file,data] of writes){
      const dest=join(out,file)
      writeFileSync(dest,data,{flag:'wx',mode:0o600})
      created.push(dest)
    }
  }catch(error){
    for(const dest of created)unlinkSync(dest)
    rmdirSync(out)
    throw error
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [kit,manifest,brief,seed,out,...extra]=process.argv.slice(2)
  assert(out&&/^\d+$/.test(seed)&&!extra.length&&studies.includes(brief),
    'node cli.mjs KIT MANIFEST '+studies.join('|')+' SEED NEW_DIRECTORY')
  const result=build(measure(kit,manifest),draw(brief,Number(seed)))
  exportStudy(out,result)
  const {plan,shape,proof}=result.metrics
  console.log({plan,shape,rooms:proof.rooms,stations:proof.visits.length,sha:hash(result.text)})
}
