// Predeclared before fitting. Never import this file from generation or ranking.
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
export const holdouts=Object.freeze(['Redding','Modoc','New Reno'])
export const benchmarks=Object.freeze([
  'dusthaven','blackpit','red_junction','ashford','the_hollows','ironworks',
  'fort_mercer','old_providence','station_twelve'
])
export const adversarial=Object.freeze([
  'unknown-field','negative-population','missing-destination','duplicate-district',
  'no-public-path','shifted-shaft','occupied-arrival','broken-reciprocal',
  'locked-replacement','blocked-work-face'
])
// Distinct, permanently reserved development primaries. The trio is consecutive.
// Primary 271101 is the continuing Blackpit control through all checkpoints.
export function qualification(){
  const used=new Set()
  function choose(id,n){
    const value=n??createHash('sha256').update('LOC02-v1/'+id).digest().readUInt32LE()
    if(used.has(value))throw Error('Qualification collision '+value)
    used.add(value)
    return value
  }
  const rows=[]
  for(const [place,site] of benchmarks.entries())for(let index=0;index<100;index++){
    const id=site+'/'+index
    rows.push({site,index,seed:choose(id,index<3?271001+100*place+index:undefined),
      split:index<80?'development':'validation',film:index===0?'primary':index<3?'alternative':null,
      expected:'accept'})
  }
  for(let n=0;n<100;n++){
    const fault=adversarial[n%10]
    // Shaft damage and a closed underground return use a fixture with real levels.
    const site=fault==='shifted-shaft'?['blackpit','station_twelve'][Math.floor(n/10)%2]:
      benchmarks[(n+Math.floor(n/10))%benchmarks.length]
    rows.push({site,index:n,seed:choose('negative/'+n),split:'adversarial',fault,expected:'refuse'})
  }
  return {version:1,holdouts,rows}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  process.stdout.write(JSON.stringify(qualification())+'\n')
