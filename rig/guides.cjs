'use strict';
// Arrange the unmodified Blender exposures in pose order on transparent cards.
const sharp=require('sharp'),path=require('node:path'),fs=require('node:fs');
const source=path.resolve(process.env.OUTPUT||'build');
const headings=['ne','e','se','sw','w','nw'];
const plates={
  march:[0,1,2,3,4,5,6,7,8,35,9,10,11,12,13,14,15,16,17,18],
  pivot:[19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,0]
};
async function make(row,name){
  const cols=name==='march'?5:4,rows=20/cols;
  const width=cols===5?320:352,height=300;
  const cells=await Promise.all(plates[name].map(async (offset,j)=>{
    const index=row*38+1+offset,file=path.join(source,String(index).padStart(4,'0')+'.png');
    const input=await sharp(file).extract({left:(448-width)/2,top:13,width,height}).png().toBuffer();
    return {input,left:j%cols*width,top:Math.floor(j/cols)*height};
  }));
  const folder=path.resolve(process.env.GUIDES||path.join(__dirname,'build','new-guides'));fs.mkdirSync(folder,{recursive:true});
  await sharp({create:{width:cols*width,height:rows*height,channels:4,background:'#0000'}})
     .composite(cells).png().toBuffer().then(buf=>sharp(buf).resize({width:cols===5?960:800}).png()).then(im=>im.toFile(path.join(folder,headings[row]+'-'+name+'.png')));
}
async function run(){
  for(const row of [2,1,0,3,4,5])for(const name in plates)await make(row,name);
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
module.exports={plates,headings,make};
