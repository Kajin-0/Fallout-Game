import * as X from '../project.mjs'

// Compose editable maps from independent, immutable region documents.
// The older game and editor continue to open the four-site source directly.
export function compose(dry){
  const root=structuredClone(dry)
  Object.assign(root,{id:'frontier',revision:1,title:'The Northern Frontier'})
  return root
}
export async function project(reg,local){
  const source=await fetch(new URL('../dry-wells.json',import.meta.url))
  const dry=X.decode(await source.text(),reg)
  const root=local?X.decode(local,reg):compose(dry)
  X.validate(root,reg)
  X.ensure(root.id==='frontier','This is not the regional project.')
  return {dry,root}
}
