'use strict';
// node rig/profile/combat.cjs [output-directory]
const {camera}=require('./raster.cjs');
const armor=require('./armor.cjs'),guard=require('./guard.cjs');
const fs=require('node:fs'),path=require('node:path');
const out=path.resolve(process.argv[2]||'walk7/profileCombat');
async function render(){
  fs.mkdirSync(out,{recursive:true});
  for(const [d,dir,start] of [['e',1,48],['w',-1,162]]){
    for(let i=0;i<=10;i++){
      const file=path.resolve(__dirname,'../masters',d+'.png');
      const scene=await camera(file,dir);
      armor(scene,guard(dir,i===10?0:i),dir);
      const id=i===10?start+26:start+i;
      await scene.save(path.join(out,String(id).padStart(4,'0')+'.png'));
    }
  }
}
render().catch(e=>{console.error(e);process.exitCode=1});
