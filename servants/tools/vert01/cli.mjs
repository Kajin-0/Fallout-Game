// A new destination directory is mandatory. Reuse the modular export transaction.
import assert from 'node:assert/strict'
import {measure} from '../gen02/modular/native.mjs'
import {exportStudy} from '../gen02/modular/cli.mjs'
import {generate} from './workshop.mjs'
const [kit,manifest,type,seed,out,...extra]=process.argv.slice(2)
assert(out&&!extra.length&&['ladder','stairs'].includes(type)&&/^\d+$/.test(seed),
  'node cli.mjs KIT MANIFEST ladder|stairs SEED NEW_PRIVATE_DIRECTORY')
const {text,proof}=generate(measure(kit,manifest),Number(seed),type)
exportStudy(out,{text,metrics:proof})
console.log(type,seed,proof.sha)
