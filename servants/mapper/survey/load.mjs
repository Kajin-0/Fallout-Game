// Developer visits always have a separate project and save namespace.
export async function readSite(request) {
  if(!/^survey-[a-z0-9-]{1,35}$/.test(request))throw Error('Unknown survey sheet')
  const response=await fetch(new URL('../kit/survey/sites/'+request+'.json',import.meta.url))
  if(!response.ok)throw Error('Missing survey sheet. Reinstall this private kit.')
  return response.text()
}
