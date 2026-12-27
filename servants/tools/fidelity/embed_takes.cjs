'use strict';
// Add the staged banks to a pair of independently named Act I HTML files.
// The regional game uses the original WebP files and never needs this step.
// Unpack an optional bank on a real equipment request, not at script parse.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {checkPayload}=require('../check_release.cjs');
const {encodePages}=require('../page_transport.cjs');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const begin=Buffer.from('unpackGateWebP("');
const end=Buffer.from('</script>\n');

function stages(folder){
 const reg=JSON.parse(fs.readFileSync(path.join(folder,'build.json')));
 const root=path.join(folder,'servants');
 const original=fs.readFileSync(path.join(root,'engine/male.js'));
 assert.equal(digest(original),reg.runtime);
 const files=new Map();
 const code=original.toString('utf8').replace(/"src":"(art\/takes\/[\w-]+\/[\w-]+\.webp)"/g,(_,name)=>{
  assert(Object.hasOwn(reg.takes,name));
  const src=path.join(root,name),{sha256}=reg.takes[name];
  if(!files.has(sha256))files.set(sha256,{id:'take-'+files.size,src,name,sha256,bytes:fs.statSync(src).size});
  const {id,bytes}=files.get(sha256);
  return 'get src(){return unpackGateWebP(document.getElementById("'+id+'").textContent,'+bytes+')}';
 });
 assert(!code.includes('art/takes/'));
 assert(files.size&&files.size<=Object.keys(reg.takes).length);
 for(const name in reg.takes)assert(files.has(reg.takes[name].sha256));
 return {original,code,files};
}
function writeAll(fd,chunk){
 let n=0;
 while(n<chunk.length){
  const written=fs.writeSync(fd,chunk,n,chunk.length-n);
  if(written<=0)throw Error('Short write');
  n+=written;
 }
}
function buildFragment(stage,folder){
 const {original,code,files}=stages(stage);
 const fragment=path.join(folder,'take-data.part');
 const fd=fs.openSync(fragment,'wx',0o600);
 const report=[];
 try{
  for(const {id,src,name,sha256,bytes} of files.values()){
   const raw=fs.readFileSync(src);
   assert.equal(raw.length,bytes);
   assert.equal(digest(raw),sha256);
   assert.equal(raw.toString('ascii',8,12),'WEBP');
   checkPayload(raw);
   const encoded=encodePages(Buffer.from('"data:image/webp;base64,'+raw.toString('base64')+'"'));
   const tail=Buffer.from('",'+bytes+')');
   assert(encoded.subarray(0,begin.length).equals(begin)&&encoded.subarray(-tail.length).equals(tail));
   const text=encoded.subarray(begin.length,encoded.length-tail.length);
   assert(!text.includes('<')&&!text.includes('\n')&&!text.includes('\r'));
   writeAll(fd,Buffer.from('<script type="application/octet-stream" id="'+id+'">'));
   writeAll(fd,text);
   writeAll(fd,end);
   report.push({id,name,sha256,bytes,encoded:text.length});
  }
  writeAll(fd,Buffer.from('<script>\n'+code+'\n</script>'));
 }finally{fs.closeSync(fd)}
 return {original:Buffer.from('<script>\n'+original.toString('utf8')+'\n</script>'),fragment,report};
}
function join(source,dest,{original,fragment}){
 const bytes=fs.readFileSync(source);
 const checksum=fs.readFileSync(source+'.sha256','utf8').split(' ')[0];
 assert.equal(digest(bytes),checksum);
 const at=bytes.indexOf(original);
 assert(at>0&&bytes.indexOf(original,at+original.length)<0,'Staged actor code missing or repeated');
 assert(bytes.includes('const unpackGateWebP='));
 const tail=bytes.subarray(at+original.length);
 assert(!tail.includes('art/takes/')&&!bytes.subarray(0,at).includes('art/takes/'));
 const sha=crypto.createHash('sha256');
 const fd=fs.openSync(dest,'wx',0o600);
 const append=b=>{writeAll(fd,b);sha.update(b)};
 try{
  append(bytes.subarray(0,at));
  const data=fs.openSync(fragment,'r');
  try{
   const chunk=Buffer.alloc(2**20);
   let n;
   while((n=fs.readSync(data,chunk,0,chunk.length,null)))append(chunk.subarray(0,n));
  }finally{fs.closeSync(data)}
  append(tail);
 }finally{fs.closeSync(fd)}
 const sha256=sha.digest('hex');
 fs.writeFileSync(dest+'.sha256',sha256+'  '+path.basename(dest)+'\n',{flag:'wx'});
 return {input:checksum,sha256,bytes:fs.statSync(dest).size};
}
function main(args){
 if(args.length!==4)throw Error('Usage: node embed_takes.cjs STAGE STANDARD PRIVATE FRESH_DIRECTORY');
 const [stage,standard,sfx,folder]=args.map(a=>path.resolve(a));
 const inside=p=>p.startsWith(path.resolve(__dirname,'../../..')+path.sep);
 assert(![stage,standard,sfx,fs.realpathSync(path.dirname(folder))].some(inside));
 assert(!fs.existsSync(folder)&&standard!==sfx);
 fs.mkdirSync(folder,{mode:0o700});
 const data=buildFragment(stage,folder);
 const a=join(standard,path.join(folder,'Act-I.html'),data);
 const b=join(sfx,path.join(folder,'Act-I-Private.html'),data);
 const info={standard:a,private:b,takes:data.report};
 fs.writeFileSync(path.join(folder,'embedded.json'),JSON.stringify(info,null,1)+'\n',{flag:'wx'});
 console.log('Act I',a,b,'verified optional pages',data.report.length);
 // This file is a disposable stream of the bytes now in both editions.
 fs.unlinkSync(data.fragment);
}
if(require.main===module)main(process.argv.slice(2));
