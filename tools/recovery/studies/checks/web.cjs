'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {web}=require('../tools/web.cjs');
const {dist}=require('../tools/build.cjs');
const {version}=require('../package.json');

// Run the published script through startup and the two deferred animation
// callbacks. Keep the page hidden so no drawing loop is needed.
async function requests(js,background,{unavailable=()=>false}={}){
  const urls=[],errors=[],warnings=[],queue=[];
  const noop=()=>{};
  const ctx={
    createImageData:()=>({data:new Uint8Array(4)}),putImageData:noop,
    translate:noop,clip:noop,drawImage:noop,
    getImageData:()=>({data:new Uint8Array(8*6*4).fill(255)})
  };
  const element=()=>({
    clientWidth:1280,clientHeight:720,style:{setProperty:noop},dataset:{},
    append:noop,addEventListener:noop,setAttribute:noop,replaceWith:noop,
    classList:{add:noop,toggle:noop,remove:noop},querySelector:element,
    getContext:()=>ctx,toDataURL:()=>'data:,'
  });
  const plate={...element(),src:background},loading=element(),status=element();
  loading.querySelector=selector=>selector==='[role=status]'?status:element();
  const window={addEventListener:noop};
  const game={
    window,document:{hidden:true,documentElement:element(),createElement:element,
      querySelector:id=>id==='#plate'?plate:id==='#loading'?loading:element()},
    Image:class{
      // A 4×3 grid of opaque 2×2 cells exercises the scorpion splitter.
      width=8;height=6;naturalWidth=2560;naturalHeight=2176;
      set src(url){
        if(url.endsWith('Male_Enclave_Ref_trans.webp')){this.naturalWidth=256;this.naturalHeight=2048}
        urls.push(url);unavailable(url)?this.onerror():this.onload()}
    },
    Path2D:class{},ResizeObserver:class{observe(){}},matchMedia:()=>({matches:false}),
    console:{error:e=>errors.push(String(e)),warn:e=>warnings.push(String(e))},
    setTimeout:noop,clearTimeout:noop,performance:{now:()=>100},
    requestAnimationFrame:fn=>queue.push(fn)
  };
  vm.runInNewContext(js,game,{filename:'yard.js'});
  await new Promise(resolve=>setImmediate(resolve));
  const beforeWarm={count:urls.length,ready:!!loading.hidden};
  for(let i=0;i<2;i++)await Promise.all(queue.splice(0).map(fn=>fn(100+i*16)));
  return {urls,music:window.LAST_DRAW_MUSIC,beforeWarm,warnings,errors,message:status.textContent};
}

test('hosted game publishes a single matching release and retains the previous Play bookmark',async t=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'last-draw-web-'));
  t.after(()=>fs.rmSync(out,{recursive:true,force:true}));
  const {key,entry,scripts,styles}=web(out);
  const read=file=>fs.readFileSync(path.join(out,file),'utf8');
  const html=read('index.html'),js=read(key+'/yard.js'),css=read(key+'/yard.css');
  const source=fs.readFileSync(path.join(dist,'index.html'),'utf8');
  const refs=(s,pattern)=>Array.from(s.matchAll(pattern),m=>m[1]);
  const script=/<script\b[^>]*\bsrc="([^"]+)"/g;
  const style=/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g;
  assert.match(key,/^station-[a-f0-9]{16}$/);
  assert.equal(entry,'play-'+version.replaceAll('.','')+'.html');
  assert.equal(read(entry),html);
  assert.equal(read('play-071.html'),html);
  assert.equal(scripts,refs(source,script).length);
  assert.equal(styles,refs(source,style).length);
  assert.deepEqual(refs(html,script),[key+'/yard.js']);
  assert.deepEqual(refs(html,style),[key+'/yard.css']);
  const [background]=refs(html,/<img\b[^>]*id="plate"[^>]*src="([^"]+)"/g);
  assert.equal(background,key+'/art/station.png');

  // Compare every resolved asset to the exact source bytes, including CSS
  // backgrounds and fonts, which resolve relative to yard.css.
  function copied(url){
    assert.ok(url.startsWith(key+'/'),url);
    const relative=url.slice(key.length+1);
    const actual=fs.readFileSync(path.join(out,url));
    assert.ok(actual.equals(fs.readFileSync(path.join(dist,relative))),url);
  }
  const {urls,music,beforeWarm,errors,warnings}=await requests(js,background);
  assert.deepEqual(beforeWarm,{count:5,ready:true});
  assert.deepEqual([errors,warnings],[[],[]]);
  const images=['station.png','scorpion.png','scorpion-walk.webp','T-51b.webp','Enclave.webp','Male_Enclave_Ref_trans.webp',
    ...['ne','e','se','sw','w','nw'].map(d=>'courier-'+d+'.webp')];
  assert.deepEqual(urls.sort(),images.map(file=>key+'/art/'+file).sort());
  assert.equal(music,key+'/audio/gold-slouch.mp3');
  for(const url of [...urls,music])copied(url);
  const textures=refs(css,/url\(\s*['"]?([^)'"]+)['"]?\s*\)/g);
  assert.ok(textures.includes('art/metal.png')&&textures.includes('art/skill-art.webp'));
  for(const file of textures){
    if(/^(data:|#)/.test(file))continue;
    assert.match(file,/^art\//);
    copied(path.posix.join(key,file));
  }
  assert.equal(web(out).key,key,'unchanged inputs should retain the same release URL');
});

test('an outage on all five deferred views still leaves a playable yard',async t=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'last-draw-outage-'));
  t.after(()=>fs.rmSync(out,{recursive:true,force:true}));
  const {key}=web(out);
  const js=fs.readFileSync(path.join(out,key,'yard.js'),'utf8');
  const run=await requests(js,key+'/art/station.png',{
    unavailable:u=>u.includes('courier-')&&!u.includes('courier-se.')
  });
  assert.deepEqual(run.beforeWarm,{count:5,ready:true});
  assert.equal(run.urls.length,17);
  assert.equal(run.warnings.length,5);
  assert.deepEqual(run.errors,[]);
});

test('a required artwork outage leaves the error visible and names the file',async t=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'last-draw-required-'));
  t.after(()=>fs.rmSync(out,{recursive:true,force:true}));
  const {key}=web(out);
  const js=fs.readFileSync(path.join(out,key,'yard.js'),'utf8');
  const run=await requests(js,key+'/art/station.png',{unavailable:u=>u.includes('scorpion.png')});
  assert.deepEqual(run.beforeWarm,{count:6,ready:false});
  assert.equal(run.errors.length,1);
  assert.match(run.message,/scorpion\.png could not be read/);
});

test('keeper retains the original portrait and standing fallback on a turnaround outage',async t=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'last-draw-keeper-'));
  t.after(()=>fs.rmSync(out,{recursive:true,force:true}));
  const {key}=web(out);
  const run=await requests(fs.readFileSync(path.join(out,key,'yard.js'),'utf8'),key+'/art/station.png',{
    unavailable:u=>u.includes('Male_Enclave_Ref_trans.webp')
  });
  assert.deepEqual(run.beforeWarm,{count:5,ready:true});
  assert.equal(run.warnings.length,1);
  assert.ok(run.urls.includes(key+'/art/Enclave.webp'));
  assert.deepEqual(run.errors,[]);
});
