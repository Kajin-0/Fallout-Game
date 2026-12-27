'use strict';
// Check decoded channel bytes by cue ID. Parallel decode completion order
// is observable in Map iteration and carries no sound identity.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {createReadStream,mkdirSync,writeFileSync}=require('node:fs');
const {basename,join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');

async function pcm(){
  async function fingerprint(a){
    const digest=await crypto.subtle.digest('SHA-256',a);
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  }
  const sets={};
  for(const [group,key,field] of [['main','LAST_DRAW_BAKED_SFX','clips'],['extras','LAST_DRAW_BAKED_EXTRAS32','extras32']]){
    const raw=window[key]||{},bank=audio.bank[field]||new Map();
    const ids=Object.keys(raw).sort(),active=Array.from(bank.keys()).sort();
    if(JSON.stringify(ids)!==JSON.stringify(active))throw Error('Bank membership mismatch');
    const records=[];
    for(const id of ids){
      const b=bank.get(id);
      if(!b.rate||!b.channels.length||b.channels.length>2)throw Error('Malformed buffer');
      const hashes=[];
      const samples=b.channels[0].length;
      for(const c of b.channels){
        if(!(c instanceof Float32Array)||!samples||c.length!==samples||!c.every(Number.isFinite))
          throw Error('Invalid decoded channel');
        hashes.push(await fingerprint(c));
      }
      records.push({id,rate:b.rate,samples,channels:hashes});
    }
    sets[group]=records;
  }
  return sets;
}

async function examine(file,expected){
  const digest=createHash('sha256');
  for await(const chunk of createReadStream(file))digest.update(chunk);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
    args:['--disable-dev-shm-usage','--autoplay-policy=user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},offline:true});
    const url=pathToFileURL(resolve(file)).href,problems=[];
    page.on('pageerror',e=>problems.push(e.name));
    page.on('request',r=>{
      if(r.url()===url)return;
      if(r.resourceType()==='image'&&r.url().startsWith('blob:')&&new URL(r.url()).origin==='null')return;
      problems.push(r.resourceType());
    });
    await page.goto(url,{timeout:180000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:150000});
    const data=await page.evaluate(pcm);
    assert.deepEqual(problems,[]);
    assert.equal(data.main.length,expected?78:0);
    assert.equal(data.extras.length,expected?4:0);
    return {file:basename(file),sha256:digest.digest('hex'),data};
  }finally{await browser.close()}
}

async function main(out,baseline,candidate,extracted,standard){
  mkdirSync(out,{recursive:true});
  const sets={};
  for(const [role,file] of Object.entries({baseline,candidate,extracted,standard})){
    const result=sets[role]=await examine(file,role!=='standard');
    writeFileSync(join(out,role+'.json'),JSON.stringify(result,null,2)+'\n');
    console.log(role,result.data.main.length,result.data.extras.length,'verified buffers');
  }
  assert.equal(sets.candidate.sha256,sets.extracted.sha256);
  assert.deepEqual(sets.candidate.data,sets.extracted.data);
  assert.deepEqual(sets.candidate.data,sets.baseline.data);
  const tracks=Object.values(sets.candidate.data).flat();
  const result={matches:true,ids:tracks.length,channels:tracks.reduce((n,q)=>n+q.channels.length,0),
    channelSamples:tracks.reduce((n,q)=>n+q.channels.length*q.samples,0),
    proof:'Equal ID, sample rate, channel count, sample count and SHA-256 of each decoded Float32 channel'};
  writeFileSync(join(out,'complete.json'),JSON.stringify(result,null,2)+'\n');
  console.log(result);
}

if(require.main===module)main(...process.argv.slice(2)).catch(e=>{
  console.error(e.name,e.code||'',e.stack.split('\n').filter(x=>x.includes(' at ')).slice(-3).join('\n'));
  process.exitCode=1;
});
