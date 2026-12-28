const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),{createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
const html=fs.readFileSync('T51b_Compare.html','utf8');
for(const [a,b] of [['panel','Panel'],['crt','Mono']])GlobalFonts.registerFromPath('fonts/'+a+'.ttf',b);
const element=()=>({children:[],appendChild(b){this.children.push(b)},replaceChildren(){this.children=[]},setAttribute(a,v){this[a]=v},click(){this.onclick()}});
const elements=Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(m=>[m[1],element()]));
elements.modes.children=['cadence','source','form'].map(mode=>({...element(),dataset:{mode}}));
elements.screen=createCanvas(1440,810);
elements.rate.value=1;
const scope={console,Image,matchMedia:()=>({matches:true}),addEventListener(){},document:{fonts:{load(){return Promise.resolve()}},getElementById(id){return elements[id]},createElement:element},requestAnimationFrame(fn){scope.tickFn=fn}};
const ctx=vm.createContext(scope),run=src=>vm.runInContext(src,ctx);
run(html.split('<script>')[1].split('</script>')[0]);
(async()=>{
 for(let i=0;i<100;i++){if(scope.tickFn)break;await new Promise(r=>setTimeout(r,100))}
 assert.ok(scope.tickFn,elements.status.textContent||'Viewer did not start');
 assert.equal(run('Object.keys(images).length'),200);
 elements.key.click();assert.equal(elements.time.value,4);
 elements.back.click();assert.equal(elements.time.value,3);
 elements.rate.value=.25;elements.rate.onchange();elements.play.click();
 scope.tickFn(100);scope.tickFn(420);elements.play.click();assert.equal(elements.time.value,7);
 const sha=()=>require('crypto').createHash('sha256').update(elements.screen.data()).digest('hex');
 const hash=new Set();
 for(const m of elements.modes.children){
  m.click();
  for(const button of [...elements.angles.children]){
    button.click();
    if(m.dataset.mode==='form'){
     assert.ok(elements.time.disabled);hash.add(sha());continue;
    }
    assert.ok(!elements.time.disabled);
    for(let i=0;i<32;i++){elements.next.click();hash.add(sha())}
    assert.equal(elements.time.value,7);
  }
 }
 assert.equal(hash.size,386);
 console.log('PASS • Standalone HTML script, embedded asset decode, 200 images, frame, key, playback, speed and angle controls, 386 distinct canvases. Node canvas test with simulated DOM.');
})().catch(e=>{console.error(e);process.exitCode=1});
