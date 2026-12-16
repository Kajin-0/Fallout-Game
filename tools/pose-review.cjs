'use strict';
// Create a portable copy of the inspection page without changing any image bytes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),rig=path.join(root,'rig');
function bundleReview(){
  const images=new Set(['raw-idle.png',...['ne','e','se','sw','w','nw'].map(h=>'../dist/art/courier-'+h+'.webp')]);
  const page=fs.readFileSync(path.join(rig,'pose-review.html'),'utf8').replace(/<img\b[^>]*>/gi,tag=>tag.replace(/\bsrc=(["'])([^"']+)\1/i,(_,quote,source)=>{
    if(!images.delete(source))throw Error('Unexpected inspection image '+source);
    const mime=source.endsWith('.png')?'png':'webp';
    return 'src="data:image/'+mime+';base64,'+fs.readFileSync(path.resolve(rig,source)).toString('base64')+'"';
  }));
  if(images.size)throw Error('Missing inspection images '+Array.from(images));
  for(const match of page.matchAll(/<script>([\s\S]*?)<\/script>/gi))new vm.Script(match[1]);
  return page;
}
if(require.main===module){
  const page=bundleReview();
  fs.mkdirSync(path.join(root,'release'),{recursive:true});
  fs.writeFileSync(path.join(root,'release','Courier_Pose_Review.html'),page);
  if(process.argv.includes('--web')){
    const out=path.join(root,'out');
    if(!fs.existsSync(path.join(out,'index.html')))throw Error('Run npm run build:web first');
    fs.writeFileSync(path.join(out,'pose-review.html'),page);
  }
  console.log('Courier_Pose_Review.html',Buffer.byteLength(page),'bytes');
}
module.exports={bundleReview};
