'use strict';
// Run the installed issue suit in the actual attack dispatcher. The
// short dossier fixture controls only initial inventory, aim and dice.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {field}=require('../coverage/field.cjs')
const {register}=require('../coverage/qa_arsenal.cjs')
field(async({page,save,args})=>{
  await page.evaluate(register)
  const weapons=await page.evaluate(()=>Object.entries(goods).filter(([,v])=>v.weapon)
    .map(([id,v])=>[id,castMotion.family(id),v.weapon.burst?3:0]))
  // Run each series on a clean clock, preserving the proximity fidget
  // and its pre-attack sound on precisely the same timeline.
  const control=args[0]&&args[0]!=='-'?JSON.parse(fs.readFileSync(args[0])):null
  const cases=[],failures=[]
  // Cover optional @ flashes too. Those pages belong to the worn
  // equipment, even when the blue character paints her own upper body.
  const fitted=args[1]==='fitted'
  const trials=fitted?['Metal','Leather','Jacket','Combat'].flatMap(skin=>
    [['pistol','pistol',1,skin],['smg10','smg10',3,skin],
     ['huntingRifle','huntingRifle',0,skin],['m60','heavy',3,skin]]):weapons
  for(const [id,group,mode,skin='Vault'] of trials){
    const hz=20
    const input={skin,id,mode,d:cases.length%6,hz,look:'',seed:.08,fieldTest:true}
    async function attempt(body){
      return page.evaluate(async spec=>{
        await loadArms(spec)
        for(let n=0;n<Math.ceil(4.15*spec.hz);n++)nextArms()
        return endArms()
      },{...input,body,dossier:true})
    }
    if(!control){
      const male=await attempt(null)
      cases.push(male.rules)
      save('control.json',cases)
      continue
    }
    const female=await attempt('VaultFemale')
    const names=[...new Set(female.frames.map(row=>row[2].split(':')[0]))]
    console.log(id,group,names.join(' '))
    cases.push({id,skin,group,names,mode,contact:female.rules.contact,markers:female.markers.length})
    save('weapons.json',cases)
    try{
    assert.deepEqual(female.rules,control[cases.length-1],id)
    assert.equal(female.rules.contact.length,1,id)
    assert(female.frames.every(row=>row[6]==='VaultFemale'),id)
    assert(female.frames.every(([n,,pose])=>pose.startsWith(group+'/')||
      (/^free\/(Idle|Ready):/.test(pose)&&(n<1.04*hz||n>=3.1*hz||female.rules.state.filter(row=>row[0]<=n).at(-1)?.[5]!==id))),id)
    assert(names.some(k=>/\/(High|Low|Fire|Launch|Cast|Burst|Single|Snap|Near|Thrust|Slash|Flame|Throw|Punch)/.test(k)),id)
    }catch(e){failures.push([id,e.stack.split('\n').slice(0,2)])}
  }
  assert.deepEqual(failures,[])
  if(control)console.log('PASS',cases.length,fitted?'armored attack controls':'actual equippable weapons with matched control actions')
}).catch(e=>{console.error(e);process.exitCode=1})
