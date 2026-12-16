'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Each test owns its image events and clock. No network, decoder or real wait.
const turn=()=>new Promise(resolve=>setImmediate(resolve));
function harness(immediate=false){
  const attempts=[],timers=new Map();
  let id=0;
  class Image {
    naturalWidth=0;
    naturalHeight=0;
    width=640;
    height=480;
    get src(){return this.url}
    set src(url){
      this.url=url;
      if(!url)return;
      const {onload,onerror}=this;
      assert.equal(typeof onload,'function','load handler must precede src');
      assert.equal(typeof onerror,'function','error handler must precede src');
      const attempt={
        image:this,url,
        load:(w=640,h=480)=>{
          this.naturalWidth=w;this.naturalHeight=h;
          onload.call(this,{type:'load',target:this});
        },
        fail:()=>onerror.call(this,{type:'error',target:this})
      };
      attempts.push(attempt);
      if(immediate)attempt.load();
    }
  }
  const sandbox={
    Image,URL,
    setTimeout(fn,delay){timers.set(++id,{fn,delay});return id},
    clearTimeout(key){timers.delete(key)}
  };
  sandbox.window=sandbox;
  const code=fs.readFileSync(require.resolve('../dist/startup.js'),'utf8');
  vm.runInNewContext(code,sandbox,{filename:'startup.js'});
  function expire(ms){
    assert.equal(timers.size,1);
    const [[key,{fn,delay}]]=timers;
    assert.equal(delay,ms);
    timers.delete(key);fn();
  }
  return {load:sandbox.loadImage,attempts,timers,expire};
}
const name='courier-se.webp',src='art/'+name;

test('an immediate load resolves to the original image without decode()',async()=>{
  const {load,attempts,timers}=harness(true);
  const result=await load(name,src);
  assert.equal(attempts.length,1);
  assert.equal(result,attempts[0].image);
  assert.equal(timers.size,0);
});

test('a failed request retries once with a fresh URL and identifies the failed file',async()=>{
  const {load,attempts,timers}=harness();
  const failure=assert.rejects(load(name,src),err=>err.message.includes(name));
  attempts[0].fail();await turn();
  assert.equal(attempts.length,2);
  assert.equal(attempts[0].url,src);
  assert.ok(attempts[1].url.startsWith(src+'?'));
  attempts[1].fail();await failure;
  assert.equal(attempts.length,2);
  assert.equal(timers.size,0);
});

test('timeout retries and a late first load cannot replace the second image',async()=>{
  const {load,attempts,timers,expire}=harness();
  const versioned=src+'?v=7';
  const pending=load(name,versioned,37);
  expire(37);await turn();
  assert.equal(attempts.length,2);
  assert.equal(attempts[0].url,versioned);
  assert.ok(attempts[1].url.startsWith(versioned+'&'));
  attempts[0].load();
  attempts[1].load();
  assert.equal(await pending,attempts[1].image);
  assert.equal(timers.size,0);
});

test('two stalled attempts honor the default timeout and reject with the filename',async()=>{
  const {load,attempts,expire,timers}=harness();
  const failure=assert.rejects(load(name,src),err=>err.message.includes(name));
  expire(15000);await turn();
  expire(15000);await failure;
  assert.equal(attempts.length,2);
  assert.equal(timers.size,0);
});

test('load events with zero natural width or height cannot pass as valid textures',async()=>{
  const {load,attempts,timers}=harness();
  const failure=assert.rejects(load(name,src),err=>err.message.includes(name));
  attempts[0].load(0,480);await turn();
  attempts[1].load(640,0);await failure;
  assert.equal(timers.size,0);
});

test('a failed embedded image is neither modified nor retried',async()=>{
  const {load,attempts,timers}=harness();
  const url='data:image/webp;base64,AAAA';
  const failure=assert.rejects(load(name,url),err=>err.message.includes(name));
  attempts[0].fail();await failure;
  assert.deepEqual(attempts.map(a=>a.url),[url]);
  assert.equal(timers.size,0);
});

test('an absent source reports the missing file before starting an image request',async()=>{
  const {load,attempts,timers}=harness();
  await assert.rejects(load(name,undefined),err=>err.message.includes(name));
  assert.equal(attempts.length,0);
  assert.equal(timers.size,0);
});

test('all ten startup images have intact containers and the expected dimensions',()=>{
  const assets=[
    ['station.png',1672,941],['scorpion.png',1448,1086],
    ['T-51b.webp',2048,2048],['Enclave.webp',2048,2048],
    ...['ne','e','se','sw','w','nw'].map(d=>['courier-'+d+'.webp',2560,2176])
  ];
  for(const [file,w,h] of assets){
    const b=fs.readFileSync(require.resolve('../dist/art/'+file));
    if(file.endsWith('.png')){
      assert.equal(b.toString('hex',0,16),'89504e470d0a1a0a0000000d49484452',file);
      assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[w,h],file);
      assert.equal(b.toString('hex',b.length-12),'0000000049454e44ae426082',file);
    }else{
      assert.equal(b.toString('ascii',0,4),'RIFF',file);
      assert.equal(b.readUInt32LE(4)+8,b.length,file);
      assert.equal(b.toString('ascii',8,16),'WEBPVP8X',file);
      assert.deepEqual([b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1],[w,h],file);
    }
  }
});
