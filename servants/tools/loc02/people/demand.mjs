import assert from 'node:assert/strict'

// A shift is a commitment of one person, including a relief when two
// people share a position. Never count a patient cot as a residence.
export const roster={
  caravan:[
    ['Factor','counter','trade'],['Accounts clerk','records'],['Teamster','delivery'],['Stock guard','watch','gate']],
  saloon:[['Barkeep','bar','food'],['Cook','kitchen'],['Cellar hand','delivery']],
  clinic:[['Medic','triage','care'],['Orderly','ward'],['Supply runner','delivery']],
  repair:[['Machinist','bench','repair'],['Estimator','office'],['Hauler','delivery'],['Yard guard','watch']],
  cut:[['Assayer','assay'],['Driller','receiving'],['Pit clerk','office'],['Ore carrier','delivery']],
  scales:[['Weigher','dispatch'],['Timekeeper','records'],['Wagon hand','delivery']],
  store:[['Storekeeper','counter','trade'],['Stocker','delivery']],
  sheriff:[['Duty officer','intake','permit'],['Records deputy','office'],['Day watch','watch'],['Night watch','watch','relief']],
  lodging:[['Caretaker','lobby'],['Cleaner','delivery'],['Boarding agent','yard']],
  house:[['Baker','kitchen'],['Water carrier','delivery'],['Well tender','yard']],
  salvage:[['Salvager','bench'],['Dispatcher','dispatch'],['Picker','yard'],['Cart hand','delivery'],['Scrap guard','watch']]
}

export function jobs(lots,policy=roster){
  const out=[],posts=new Set(),actors=new Set()
  for(const lot of lots){
    const table=policy[lot]
    assert(table?.length,'Missing labor brief for '+lot)
    for(const [i,[title,role,service]]of table.entries()){
      const post=lot+'-'+role,id='crew-'+post+(service==='relief'?'-late':'')
      assert(!actors.has(id)&&posts.has(post)===(service==='relief'),'Duplicate job or absent relief at '+post)
      out.push({lot,post,id,title,role,service,order:i})
      actors.add(id)
      posts.add(post)
    }
  }
  return out
}

export function demand(graph,requested,policy=roster){
  const wards=graph.wards.map(w=>({id:w.id,jobs:jobs(w.uses.filter(u=>u!=='shed'),policy)}))
  const people=wards.flatMap(w=>w.jobs)
  assert(Number.isSafeInteger(requested)&&requested>0,'Population must be a positive whole number')
  assert.equal(new Set(people.map(a=>a.id)).size,people.length,'A worker cannot be in two districts')
  assert(requested===people.length,'The duties provide '+people.length+' places for '+requested+' people. Revise staffing before building.')
  return {count:people.length,positions:new Set(people.map(a=>a.post)).size,wards}
}
export function bedding(units){
  const result=[]
  for(const u of units){
    if(!u.interior)continue
    for(const {use,active} of Object.values(u.interior.roles)){
      if(use!=='lodging')continue
      for(const o of active)if(['BED5','BED6'].includes(o.art))result.push({lot:u.lot,id:o.id})
    }
  }
  return result
}
