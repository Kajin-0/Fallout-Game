// Local browser QA via a private pipe, without a server.
import {spawn} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const tmp=process.env.TMPDIR
const app=spawn(process.env.CHROME,[...process.argv.slice(2),'--remote-debugging-pipe','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-sync','--headless','--disable-dev-shm-usage','--user-data-dir='+tmp+'/review-profile','--host-resolver-rules=MAP * ~NOTFOUND','about:blank'],{stdio:['ignore','ignore','inherit','pipe','pipe']})
let id=0,sessionId,buffer=''
const waits=new Map(),errors=[]
app.stdio[4].setEncoding('utf8')
app.stdio[4].on('data',s=>{
 buffer+=s
 while(buffer.includes('\0')){
    const split=buffer.indexOf('\0'),msg=JSON.parse(buffer.slice(0,split))
    buffer=buffer.slice(split+1)
    if(msg.id)waits.get(msg.id)?.(msg)
    if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params)
 }
})
const send=(method,params={})=>new Promise((ok,no)=>{
 const key=++id
 waits.set(key,msg=>{waits.delete(key);if(msg.error)no(msg.error);else ok(msg.result)})
 app.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')
})
async function evaluate(expression){
 const msg=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
 if(msg.exceptionDetails)throw Error(JSON.stringify(msg.exceptionDetails))
 return msg.result.value
}
try{
 const {targetId}=await send('Target.createTarget',{url:'about:blank'})
 sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId
 await send('Page.enable');await send('Runtime.enable')
 await send('Emulation.setDeviceMetricsOverride',{width:1366,height:942,deviceScaleFactor:1,mobile:false})
 await send('Page.navigate',{url:pathToFileURL(resolve(process.env.REVIEW07??'review','index.html')).href})
 for(let t=0;t<100&&!(await evaluate("!!document.getElementById('steps')?.children.length"));t++)await new Promise(r=>setTimeout(r,40))
 const q=await evaluate(`(async()=>{
    if(playing)id('toggle').click()
    const pics=await Promise.all(['art','06','07'].map(async tag=>{const img=new Image();img.src='atlas-'+tag+'.png';await img.decode();return img.naturalWidth}))
    let n=0
    for(let i=0;i<6;i++){
        id('bearings').children[i].click()
        for(let j=0;j<9;j++){
           const ctrl=j?id('steps').children[j-1]:id('rest')
           ctrl.click()
           if(view!==i||pose!==j||id('time').textContent.indexOf(dirs[i]+(j||''))!==0)throw Error('cell')
           n++
        }
    }
    id('bearings').children[2].click();id('steps').children[3].click()
    id('slow').click();id('slow').click();id('rest').click()
    return [n,...pics,document.documentElement.scrollWidth]
 })()`)
 assert.deepEqual(q,[54,2880,2880,2880,1366])
 writeFileSync(tmp+'/browser.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
 await evaluate("id('toggle').click()")
 await new Promise(r=>setTimeout(r,275))
 assert.ok((await evaluate('pose'))>1)
 assert.equal(errors.length,0)
 console.log('All 54 cells, three decoded atlases, width and playback passed.')
}finally{app.kill('SIGTERM')}
