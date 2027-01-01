import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {measure} from '../gen02/modular/native.mjs'
import {exportStudy} from '../gen02/modular/cli.mjs'
import {neighbourhood} from './site.mjs'
const [kit,manifest,kind,seed,out,...rest]=process.argv.slice(2)
assert(!rest.length&&out&&/^\d+$/.test(seed),'Use locations.mjs build site/SETTING SEED NEW_FOLDER')
const raw=process.stdin.isTTY?'':readFileSync(0,'utf8')
const result=neighbourhood(measure(kit,manifest))(kind,Number(seed),raw?JSON.parse(raw):undefined)
exportStudy(out,result)
console.log(kind,result.metrics.site,result.metrics.stats.parts,'outdoor pieces')
