'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
function compile(dir,details=false,subset=()=>true){
 const root=path.join(dir,'atlases'),manifest=read(path.join(root,'manifest.json'));
 const index={},art={};
 for(const [id,item] of Object.entries(manifest.strips)){
   if(!subset(item.clip))continue;
   const data=read(path.join(root,id+'.json'));
   art[id]=fs.readFileSync(path.join(root,item.file),'base64');
   const m=data.frames.map(f=>{
     const {soles,joints}=f.markers;
     const out=[];
     for(const k of ['L','R'])out.push(...soles[k].heel,...soles[k].toe,...soles[k].zMeters);
     if(details)for(const k of ['pelvis','head','hipL','kneeL','ankleL','hipR','kneeR','ankleR','shoulderL','elbowL','wristL','shoulderR','elbowR','wristR'])out.push(...joints[k]);
     return out.map(v=>Math.round(v*10000)/10000);
   });
   index[id]={w:item.width,h:item.height,cols:item.cols,b:item.boxes,dt:item.clip.dt,m};
 }
 return {index,art};
}
const source=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function writeHtml(file,html,compiled){
 const parts=html.split('<!--RIG02_DATA-->');
 if(parts.length!==2)throw Error('Missing slot');
 const fd=fs.openSync(file+'.tmp','w');
 try{
   const append=s=>fs.writeFileSync(fd,s);
   append(parts[0]);append('<script>const rigIndex=');append(JSON.stringify(compiled.index));
   append(';const rigArt={\n');
   for(const [key,val] of Object.entries(compiled.art))append('"'+key+'":"'+val+'",\n');
   append('};<\/script>\n<script>');append(source('runtime.js'));append('</script>\n');append(parts[1]);
 }finally{fs.closeSync(fd)}
 fs.renameSync(file+'.tmp',file);
 console.log(file,fs.statSync(file).size);
}
module.exports={source,compile,writeHtml,read};
