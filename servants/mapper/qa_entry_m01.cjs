'use strict'
// Test launch routing without the fixture adapters in checks.cjs. The
// full boot, creation and restart test lives in qa_current_m01.cjs.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const root=new URL(process.argv[2])
assert(['127.0.0.1','localhost'].includes(root.hostname))
const entry=new URL('/mapper/frontier.html?m01=1',root).href
async function routes(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
  try{
    for(const path of ['/','/index.html','/mapper/game.html','/mapper/frontier.html',
      ...['f05=1','f06=1','pilot=1','dev=1&m01=1'].map(q=>'/mapper/frontier.html?'+q)]){
      const p=await browser.newPage()
      await p.goto(new URL(path,root).href,{waitUntil:'commit'})
      await p.waitForURL(entry,{waitUntil:'domcontentloaded',timeout:20000})
      assert.equal(p.url(),entry)
      assert(!await p.evaluate(()=>window.__mapperFixture||'frontierTrial' in window))
      console.log('PASS',path)
      await p.close()
    }
  }finally{await browser.close()}
}
routes().catch(err=>{console.error(err);process.exitCode=1})
