const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),{spawn}=require('node:child_process'),fs=require('node:fs'),{once}=require('node:events');
const stage=require('./stage.js'),{assets}=require('./assets.cjs');
GlobalFonts.registerFromPath('fonts/panel.ttf','Panel');GlobalFonts.registerFromPath('fonts/crt.ttf','Mono');
(async()=>{
 const c=createCanvas(1440,810), g=c.getContext('2d'), images={};
 const {paths,reg}=await assets();
 async function load(name){if(!images[name])images[name]=await loadImage(paths[name])}
 if(process.argv.includes('sample')){
  for (const name of ['SE-8','SE-10','SE-11','art','model','NE-stand','E-stand','SE-stand'])await load(name);
  for (const m of ['cadence','source','form']){stage(g,images,reg,'SE',11,m,1);fs.writeFileSync('check-'+m+'.png',c.toBuffer('image/png'))}return;
 }
 for(const name of Object.keys(paths))await load(name);
 const proc=spawn('ffmpeg','-loglevel error -y -f rawvideo -pix_fmt rgba -s 1440x810 -r 50 -i pipe:0 -c:v libx264 -threads 5 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart -an T51b_Motion.mp4'.split(' '),{stdio:['pipe','inherit','inherit']});
 const done=once(proc,'close');
 async function write(d,mode,rate,n){
  for(let loop=0;loop<n;loop++)for(let i=0;i<32;i++){
   stage(g,images,reg,d,i,mode,rate);const frame=Buffer.from(c.data());
   for(let r=0;r<1/rate;r++)if(!proc.stdin.write(frame))await once(proc.stdin,'drain');
  }
 }
 for(const d of ['SE','E','NE','NW','W','SW'])await write(d,'cadence',1,3);
 await write('E','cadence',.25,2);
 await write('SE','source',.25,1);
 await write('E','source',.25,1);
 proc.stdin.end();
 if((await done)[0])throw new Error('encode failed');
})().catch(e=>{console.error(e);process.exitCode=1});
