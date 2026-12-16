'use strict';
// Usage: node rig/profile/render.cjs [output-directory]
const {camera}=require('./raster.cjs');
const armor=require('./armor.cjs');
const pose=require('./march.cjs');
const fs=require('node:fs'),path=require('node:path');
const out=path.resolve(process.argv[2]||'walk7');
async function render(){
  fs.mkdirSync(out,{recursive:true});
  for(const [d,dir,start] of [['e',1,39],['w',-1,153]]){
    for(let f=-1;f<8;f++){
      const scene=await camera(path.resolve(__dirname,'../masters',d+'.png'),dir);
      armor(scene,pose(dir,f),dir);
      await scene.save(path.join(out,String(start+1+f).padStart(4,'0')+'.png'));
    }
  }
}
render().catch(err=>{console.error(err);process.exitCode=1});
