import {groups,prepare,demonstrate,place} from './library.mjs'
import {sourceLevel} from '../survey/load.mjs'
import {confirmForm,select,num,value,number,$} from '../forms.mjs'
import {validate} from '../project.mjs'

export function chooseEnvironment(api,beginAssembly){
  const {doc,kit,root}=api.state()
  const detached=doc.survey&&!doc.district&&!root.m01&&!root.survey&&!root.edition
  const targets=[['yard','Open a new practice yard']]
  if(detached)targets.unshift(['stamp','Place on this floor'])
  confirmForm(api,'Environment groups',
    select('envKind','Composition',groups.map(d=>[d.id,d.family+' · '+d.name]))+
    '<p id="envOrigin"></p>'+num('envSeed','Seed',24,0,4294967295)+
    select('envTarget','Destination',targets)+
    '<p>A practice yard opens a separate editable project. Use Ctrl to pick one part. F5 plays your draft.</p>',
    'Prepare group',async()=>{
      const d=groups.find(x=>x.id===value('envKind')),seed=number('envSeed')
      const fresh=value('envTarget')==='yard'
      const src=await sourceLevel({source:d.site,level:d.level})
      if(!$('dialog').open||api.state().doc!==doc)return 'keep'
      const recipe=prepare(kit.reg,d.id,src)
      if(fresh){
        const {root}=demonstrate(kit.reg,recipe,seed)
        validate(root,kit.reg)
        api.replace(root,'')
      }else await beginAssembly(recipe.generate(seed),place)
    })
  const update=()=>{
    const d=groups.find(x=>x.id===value('envKind'))
    $('envOrigin').textContent=d.site.toUpperCase()+' · elevation '+d.level+' · hex '+d.pin+
      ' · '+d.surface+' ground. '+d.side
  }
  $('envKind').onchange=update
  update()
}
