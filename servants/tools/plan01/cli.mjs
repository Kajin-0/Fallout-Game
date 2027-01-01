import assert from 'node:assert/strict'
import * as P from '../../mapper/project.mjs'
import {measure} from '../gen02/modular/native.mjs'
import {exportStudy} from '../gen02/modular/cli.mjs'
import {hash} from '../gen01/stop.mjs'
import {briefs} from './network.mjs'
import {study} from './study.mjs'
import {avenue,vertical} from './block.mjs'

const [kit,file,id,arg,out,...other]=process.argv.slice(2)
assert(out&&!other.length&&/^\d+$/.test(arg)&&[...Object.keys(briefs),'street','ladder','stairs'].includes(id),
  'node cli.mjs KIT P10_MANIFEST A|B|C|D|home|shop|workshop|street|ladder|stairs SEED NEW_PRIVATE_DIRECTORY')
const lib=measure(kit,file),seed=Number(arg),reg=lib.ctx.reg
assert(Number.isSafeInteger(seed))
try{
  const {root,metrics}=id==='street'?avenue(lib,seed):
    ['ladder','stairs'].includes(id)?vertical(lib,seed,id):study(lib,id,seed)
  const text=P.encode(root,reg)
  assert.equal(P.encode(P.decode(text,reg),reg),text)
  exportStudy(out,{text,metrics})
  console.log({id,seed,attempt:metrics.attempt,mask:metrics.mask,route:metrics.route,sha:hash(text)})
}catch(error){
  if(error.rejected)console.error(error.rejected)
  throw error
}
