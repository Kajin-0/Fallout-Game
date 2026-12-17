const {chromium}=require('../../lastdraw-15-build/node_modules/playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
const bin=process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
module.exports=async(file,out,fn)=>{
 const b=await chromium.launch({executablePath:fs.existsSync(bin)?bin:undefined,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const errors=[];
 try {
 const p=await b.newPage({offline:true,viewport:{width:1280,height:864}});
 p.on('pageerror',e=>{console.error(String(e).slice(0,220));errors.push(String(e).slice(0,200))});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,150))});
 p.setDefaultTimeout(4500);
 await p.goto(pathToFileURL(path.resolve(file)).href,{timeout:30000});
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:18000});
 const ev=(f,v)=>p.evaluate(f,v),key=k=>p.keyboard.press(k),loc=q=>typeof q==='string'?p.locator(q):q,click=(q,opts)=>loc(q).click(opts);
 const snap=name=>p.screenshot({path:out+'/'+name+'.png'});
 async function point(q){
  const l=loc(q);await l.evaluate(e=>e.scrollIntoView({block:'nearest'}));
  const r=await l.boundingBox();return [r.x+r.width/2,r.y+r.height/2]
 }
 async function drag(a,z,release=true){
  const pt=await point(a),dest=await point(z);
  await p.mouse.move(...pt);await p.mouse.down();await p.mouse.move(...dest,{steps:6});if(release)await p.mouse.up();
 }
 await fn({p,ev,key,loc,click,snap,point,drag,errors});
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
};
