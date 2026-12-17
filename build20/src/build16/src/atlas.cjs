'use strict';
const sharp=require('sharp'),fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict');
sharp.concurrency(1);sharp.cache(false);
const dirs=['NE','E','SE','SW','W','NW'];
const skins=['Vault','T51b','Leather','Jacket','Combat'];
const line=fs.readFileSync('../lastdraw-15-build/Last_Draw_15.html','utf8').split('\n')[1060];
const sources=JSON.parse(line.slice(line.indexOf('{'),-1));
const old=name=>Buffer.from(sources[name+'.webp'].split(',')[1],'base64');
async function sheet(skin,kind,cells,w,h){
 const layers=[],results=[];
 for(const [row,d] of dirs.entries())for(const [col,id] of cells.entries()){
  const name=id.replace('@',d);
  const img=sharp('art/'+skin+'/'+name+'.png');
  const {data,info}=await img.clone().extractChannel(3).raw().toBuffer({resolveWithObject:true});
  const W=info.width,H=info.height;
  let left=W,top=H,right=0,bottom=0;
  for(let i=0;i<data.length;i++)if(data[i]>65){
    const x=i%W,y=Math.floor(i/W);left=Math.min(x,left);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const margin=Math.min(left,top,W-1-right,H-1-bottom);
  assert(right>left && margin>=1,skin+' '+name+' empty or clipped. Margin '+margin);
  // Down was exposed at 416 px with an origin at 283. Pad to match the 480 px cells.
  const down=name.startsWith('down');
  let input=await img.resize(w,down?260:h,{fit:'fill'}).png().toBuffer();
  layers.push({input,left:w*col,top:h*row+(down?20:0)});
  results.push({name,left,right,top,bottom,W,H,margin,sha:crypto.createHash('sha256').update(input).digest('hex')});
 }
 const stem=kind+'-'+skin;
 await sharp({create:{width:w*cells.length,height:h*6,channels:4,background:'#0000'}}).composite(layers).webp({quality:95,alphaQuality:100}).toFile('art/'+stem+'.webp');
 fs.writeFileSync('proof/'+stem+'.json',JSON.stringify(results));
 console.log(stem,results.length,'min margin',Math.min(...results.map(r=>r.margin)));
}
async function build(skin){
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f+i);
 await sheet(skin,'kick',seq(16,'kick@'),320,300);
 await sheet(skin,'react',[...seq(4,'hit@'),'down@0',...seq(8,'dodge@')],320,300);
 if(skin==='Leather'){
  await sheet(skin,'shift',['idle@0',...seq(17,'walk@').slice(1)],200,230);
  await sheet(skin,'punch',seq(9,'punch@').slice(1),320,260);
 }else{
  // Copy the original eight punch exposures without the retired kick bank.
  const b=old('strike-'+skin),layers=[];
  for(let j=0;j<6;j++)layers.push({input:await sharp(b).extract({left:0,top:j*520,width:2560,height:260}).png().toBuffer(),top:260*j,left:0});
  await sharp({create:{width:2560,height:1560,channels:4,background:'#0000'}}).composite(layers).webp({lossless:true}).toFile('art/punch-'+skin+'.webp');
 }
}
(async()=>{
 fs.writeFileSync('proof/old-leather.webp',old('shift-Leather'));
 for(const s of skins)fs.writeFileSync('proof/base-'+s+'.webp',old('shift-'+s));
 for(const s of process.argv.length>2?process.argv.slice(2):skins)await build(s);
})().catch(e=>{console.error(e);process.exitCode=1});
