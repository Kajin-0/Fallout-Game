const fs=require('fs'),sharp=require('sharp'),assert=require('assert');
process.chdir(__dirname);
(async()=>{
for (const skin of ['Metal','Combat','Leather','T51b','Jacket']){
 let ops=[];
 for(let d=0;d<6;d++)for(let i=0;i<16;i++){
 const input='tmp/'+skin+'/kick'+d+'_'+String(i).padStart(2,'0')+'.png';
 const alpha=await sharp(input).extractChannel(3).raw().toBuffer();
 assert(alpha.length===384*320&&alpha.some(v=>v>200));
 let n=0;for(let x=0;x<384;x++)if(alpha[x]>80||alpha[319*384+x]>80)n++;
 for(let y=0;y<320;y++)if(alpha[y*384]>80||alpha[y*384+383]>80)n++;
 if(n)console.log('edge',skin,d,i,n);
 ops.push({input,left:i*384,top:d*320})
 }
 await sharp({create:{width:6144,height:1920,channels:4,background:'#00000000'}}).composite(ops).webp({quality:95,effort:4}).toFile('art/kick-'+skin+'.webp');
 console.log('packed',skin,ops.length)
}
})()