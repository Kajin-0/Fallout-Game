// Run in the public story job without game art or browser dependencies.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const read=file=>readFileSync(root+file,'utf8')
const production=['engine','data','mapper'].flatMap(folder=>
  readdirSync(root+folder,{recursive:true}).filter(p=>/\.(?:m?js|html|css)$/.test(p)&&
    !/(^|\/)(test[_-]|qa_)/.test(p)).map(p=>folder+'/'+p))

// A generic system prompt is an exception. Require review of the actual
// operation when one is added, even inside an existing file.
const tools={
  'engine/core.js':[/show\('Character   \/   Perks','Confirm perk'/,/show\('Servants of the Gate','Difficulty'/,/Reserve regulator/,/Restart Act I\?/,/class="keys"/,/Restore defaults\?/,/Restore default score/],
  'engine/modules.js':[/Restore defaults\?/,/Companion Gear/,/Companion Armor/,/Tactical Orders/,/The clock is stopped while this panel is open/,/Keep carrying\./,/Choose 10–180 seconds of game time/,/class="auto16"/],
  'mapper/runtime.js':[/Area survey/,/Field notes/,/Field menu/],
  'mapper/field.mjs':[/Field log/,/Field log/,/Wait without leaving/]
}
function check(file,src){
  assert.doesNotMatch(src,/\btalkrow\b|speakerPortrait\s*\(|#speaker\b|\bid\s*=\s*["']speaker["']|class=["']radio["']/i,file)
  if(file!=='engine/core.js')assert.doesNotMatch(src,/class=["']th-stage\b|dialogueFrame2274\s*\(/,file)
  if(!/\.[mj]*js$/.test(file))return
  const allowed=[...(tools[file]||[])]
  for(const hit of src.matchAll(/,\s*['"`]system['"`]/g)){
    const pre=src.slice(0,hit.index)
    const call=pre.slice(Math.max(pre.lastIndexOf('show('),pre.lastIndexOf('tell(')))
    const i=allowed.findIndex(re=>re.test(call))
    assert(i>=0,file+' generic panel needs review: '+call.slice(0,100))
    allowed.splice(i,1)
  }
  if(file!=='engine/core.js'&&file!=='engine/modules.js')
    assert.doesNotMatch(src,/\b(?:pane\.innerHTML\s*=|modal\.(?:showModal\(|className\s*=))/,file)
}
test('one campaign speech surface, no legacy branch or silent system bypass',()=>{
  for(const file of production)check(file,read(file))
  const core=read('engine/core.js')
  assert.match(core,/pane\.innerHTML\s*=\s*dialogue\s*\?\s*dialogueFrame2274/)
  assert.match(core,/if \(dialogue\) mountDialogue2274/)
  assert.match(core,/th-world/)
  assert.match(core,/plate.onerror = loadFrame/)
  assert.match(read('data/dialogs.js'),/still.onerror = scene/)
  assert.match(read('mapper/frontier/districts/council-services.mjs'),/'terminal'/)
  for(const [file,n] of [['engine/core.js',1],['engine/modules.js',2]])
    assert.equal(read(file).match(/pane\.innerHTML\s*=/g)?.length,n,file)
  console.log('Presentation sources checked:',production.length)
})
test('reject recreated portraits, second stages and generic NPC prompts',()=>{
  for(const src of ['<div class="talkrow">','speakerPortrait(skin)','<canvas id="speaker">',
    '<div class="th-stage">','modal.showModal()',"api.show('Town',npc,line,choices,'system')",
    "show('Court',speaker,words,choices,'','system')"])
    assert.throws(()=>check('data/dialogs.js',src),assert.AssertionError)
  check('data/dialogs.js',"show(title,name,words,choices,'','dialogue')")
})
