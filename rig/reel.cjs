'use strict';
// Six synchronized views of the animation as rendered, before any game effects.
// Use Node 22+ and FFmpeg with libx264. Run in rig/ after the Blender render.
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const source=path.resolve(process.env.OUTPUT||'build');
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'last-draw-reel-'));
const timeline=[];
function hold(i,n){while(n-->0)timeline.push(i)}
function clip(first,count,length){for(let i=0;i<length;i++)hold(first+Math.floor(i*count/length),1)}
hold(0,20);
for(let j=0;j<5;j++)clip(1,8,17);
hold(0,14);
hold(35,8);
for(let j=0;j<2;j++){clip(9,10,20);hold(35,10)}
for(let j=0;j<2;j++){clip(19,16,30);hold(35,12)}
hold(0,29);
const args=['-v','error','-y','-filter_complex_threads','3'];
let filter='';
try{
  for(const row of [0,1,2,3,4,5]){
    for(const [j,offset] of timeline.entries()){
      const name=String(38*row+offset+1).padStart(4,'0')+'.png';
      fs.symlinkSync(path.join(source,name),path.join(scratch,row+'-'+String(j).padStart(4,'0')+'.png'));
    }
    args.push('-framerate','30','-i',path.join(scratch,row+'-%04d.png'));
    filter+='['+row+':v]crop=360:320:44:8,format=rgba[c'+row+'];';
  }
  filter+='[c0][c1][c2][c5][c4][c3]xstack=inputs=6:layout=0_0|360_0|720_0|0_320|360_320|720_320[all];'+
    'color=c=0x292a2b:s=1080x640:r=30[bg];[bg][all]overlay=shortest=1:format=rgb,format=yuv420p[out]';
  const result=spawnSync('ffmpeg',[...args,'-filter_complex',filter,'-map','[out]','-c:v','libx264',
    '-crf','15','-preset','medium','-movflags','+faststart',path.join(__dirname,'Courier_motion.mp4')],{stdio:'inherit'});
  if(result.status!==0)throw Error('Could not encode the motion study.');
}finally{fs.rmSync(scratch,{recursive:true,force:true})}
