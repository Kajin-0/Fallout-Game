// Only names from the local index are accepted. A developer inspection
// never launches the campaign, imports an actor record, or sets a permit.
const safe=id=>/^survey-[a-z0-9-]{1,35}$/.test(id)
async function data(name){
  const res=await fetch(new URL('../kit/survey/'+name+'.json',import.meta.url))
  if(!res.ok)throw Error('Missing survey sheet. Reinstall this private kit.')
  return res.json()
}
export async function appointments(){
  const {areas=[]}=await data('index')
  if(!Array.isArray(areas)||areas.some(m=>!/^([a-z][a-z0-9-]{0,55})$/.test(m.id)||
    typeof m.title!=='string'||m.source&&!safe(m.source)))throw Error('Invalid field index')
  return areas
}
export async function registry(){
  const {sites,version,studies=[]}=await data('index')
  if(version!==1||!Array.isArray(sites)||sites.some(s=>!safe(s.id)))throw Error('Invalid survey index')
  if(!Array.isArray(studies)||studies.some(s=>!safe(s.id)||sites.some(a=>a.id===s.id)))throw Error('Invalid study')
  return sites.concat(studies.map(({id,title})=>({id,title,study:true,levels:[],codes:[],linked:[]})))
}
export async function readSite(request) {
  const sites=await registry()
  const site=sites.find(s=>s.id===request)
  if(!site)throw Error('Unknown survey sheet')
  const names=[request,...site.linked||[]]
  if(names.some(id=>!safe(id))||names.length>32)throw Error('Invalid survey connection')
  const [root,...neighbors]=await Promise.all(names.map(id=>data('sites/'+id)))
  if(root.id!==request||!root.survey)throw Error('Unexpected survey identity')
  for(const n of neighbors)root.maps.push(...n.maps)
  return JSON.stringify(root)
}

// Do not fetch adjacent districts for a comparison, or use arbitrary paths
// from an imported document. A title or shared map ID alone is not a match.
export async function sourceLevel({source,level}){
  const key='survey-'+source
  if(!safe(key)||!Number.isInteger(level)||level<0||level>2)throw Error('Invalid survey level')
  const id=key+'-'+level
  const listed=(await registry()).find(site=>site.id===key)
  if(!listed?.levels.includes(id))throw Error('No installed source for this floor.')
  const root=await data('sites/'+key)
  const page=root.maps.find(m=>m.id===id)
  if(root.id!==key||page?.survey?.source!==source||page.survey.level!==level)throw Error('Survey level mismatch')
  return page
}
