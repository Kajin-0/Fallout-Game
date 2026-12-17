const start=require('../build22/browser.cjs');
start('../Last_Draw_26.html','proof',async({p,ev})=>{
const b=await ev(()=>{
 const cv=document.createElement('canvas');cv.width=900;cv.height=660;
 const g=cv.getContext('2d');
 for(let i=0;i<6;i++){
 const x=i%3*300,y=i>=3?330:0;
 g.save();g.beginPath();g.rect(x,y,300,330);g.clip();
 g.translate(x-1310,y-570);g.drawImage($('#plate'),0,0,1672,941);
 const t=targets.cache.cell;Object.assign(player,{cell:t,x:t.x,y:t.y});wear(state,[null,'jacket','leather','combat','metal','power'][i]);
 motion20=null;go('cache');motion20.offset=1;motion20.pose=414;
 ctx.clearRect(0,0,1672,941);unit(player,0);g.drawImage(canvas,0,0);
 g.restore();
 }
 return cv.toDataURL().split(',')[1]
});require('fs').writeFileSync('proof/alignment.png',Buffer.from(b,'base64'))})
