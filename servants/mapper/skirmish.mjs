// Summarize any two qa_skirmish runs with the same starting situations.
// Usage: node skirmish.mjs BEFORE/engagements.json AFTER/engagements.json
import fs from 'node:fs'
import assert from 'node:assert/strict'

const read=name=>JSON.parse(fs.readFileSync(name,'utf8'))
const files=process.argv.slice(2)
if(files.length!==2)throw Error('Supply two engagements.json paths')
const [before,after]=files.map(read)
assert.equal(before.policy,after.policy)
const key=r=>[r.map,...r.from,r.seed,r.id,r.suit,r.startRange,r.openingWall]
const cases=rows=>rows.map(key).map(x=>JSON.stringify(x)).sort()
assert.deepEqual(cases(before.rows),cases(after.rows))
assert.equal(new Set(cases(before.rows)).size,before.rows.length)
function stats(rows){
  const sums={},results={cleared:0,down:0}
  for(const row of rows){
    for(const k of ['dead','collateral','bystandersLost','rounds','attackAP','moveAP','guard','enemyAP','used',
        'shots','jamLost','fills','tries','hits','enemyShots','moves','covered','badShots','pressed',
        'protect','screen','evade','flank','fired','issued','spentGun','hold','simulated','elapsedMs'])
      sums[k]=(sums[k]||0)+(row[k]||0)
    results[row.result]=(results[row.result]||0)+1
  }
  assert.equal(sums.used,sums.shots+sums.jamLost)
  assert(!sums.badShots)
  const rt=rows.map(r=>r.simulated/r.rounds).sort((a,b)=>a-b)
  const quant=p=>+rt[Math.ceil(p*rt.length)-1].toFixed(3)
  const cpu=+(sums.elapsedMs/sums.rounds).toFixed(3)
  return {n:rows.length,...results,...sums,simulated:+sums.simulated.toFixed(2),elapsedMs:+sums.elapsedMs.toFixed(1),
    medianRoundSeconds:quant(.5),p95RoundSeconds:quant(.95),loopMsPerRound:cpu}
}
function compare(rows){
  const group=f=>Object.fromEntries(Object.entries(Object.groupBy(rows,f)).map(([k,set])=>[k,stats(set)]))
  return {total:stats(rows),places:group(r=>r.map),armor:group(r=>r.suit),weapons:group(r=>r.id),
    builds:group(r=>r.id+'/'+r.suit),positions:group(r=>r.map+'/'+r.pos)}
}
console.log(JSON.stringify({policy:before.policy,before:compare(before.rows),after:compare(after.rows)},null,2))
