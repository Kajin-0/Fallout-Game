/* The video and the interactive viewer call this identical Canvas renderer. */
function stage(g,images,reg,d,t,mode,rate){
 const W=1440,H=810, paper='#ecefe2',soft='#b1bcb6',accent='#c2e798';
 const row=reg.headings.indexOf(d), sign=['REAR RIGHT','RIGHT PROFILE','FRONT RIGHT','FRONT LEFT','LEFT PROFILE','REAR LEFT'][row];
 const label=(s,x,y,sz,col=paper,align='left',family='Mono')=>{
   g.font=sz+'px '+family; g.fillStyle=col;g.textAlign=align;g.fillText(s,x,y);
 };
 function line(x,y,u,v,col,width=1){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=width;g.stroke()}
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#14191b');bg.addColorStop(.6,'#242b2a');bg.addColorStop(.8,'#171d1e');bg.addColorStop(1,'#121617');
 g.fillStyle=bg;g.fillRect(0,0,W,H);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const title=mode==='form'?'Armor proportions':mode==='source'?'Walk reference':'Walk cadence';
 label(title,53,73,56,paper,'left','Panel');
 label('LAST DRAW   /   T-51b',1386,46,19,accent,'right');
 label(mode==='form'?'SIX VIEWS    /    NEUTRAL':d+'    /    '+sign+'    /    '+rate+'×',1386,79,19,soft,'right');
 line(54,108,1386,108,'#48504c',1.2);
 for(let j=0;j<3;j++){
  const center=272+j*448, M=mode==='form';
  const z=1.69, cornerX=center-200*z, cornerY=44;
  const step=mode==='source'?[4,4,2][j]:[4,2,1][j], k=t-t%step;
  if(j>0)line(center-224,145,center-224,694,'#343b3b');
  const halo=g.createRadialGradient(center,390,2,center,390,260);
  halo.addColorStop(0,'#c1d7b313');halo.addColorStop(1,'#c1d7b300');
  g.fillStyle=halo;g.fillRect(center-220,112,440,545);
  if(M){
    const nd=reg.headings[((row<3?0:3)+j)], v=reg.views[nd];
    const x0=center-209,y0=180,h=315,w=192*h/v.height;
    const sy=v.bodyBox[1],hh=v.height;
    g.fillStyle='#28292e';g.fillRect(x0,y0-8,418,h+16);
    const src=images['model'];
    g.drawImage(src,32,sy,192,hh,center-108-w/2,y0,w,h);
    const b=reg.stands[nd], s=h/b.h;
    g.drawImage(images[nd+'-stand'],center+101-s*b.x,y0-s*b.y,400*s,340*s);
    label('ART',center-110,552,19,soft,'center');label('RIG',center+104,552,19,accent,'center');
    label(nd,center,634,42,paper,'center','Panel');
    label((100*v.shoulderRatio).toFixed(1)+'%    /    '+(100*b.rigRatio).toFixed(1)+'%',center,683,22,soft,'center');
    continue;
  }
  const shadow=g.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'rgba(0,0,0,.65)');shadow.addColorStop(.55,'rgba(0,0,0,.33)');shadow.addColorStop(1,'rgba(0,0,0,0)');
  g.save();g.translate(center,cornerY+307*z);g.scale(156,29);g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore();
  const isRef=mode==='source'&&j===0;
  if(isRef){
    const i=row*8+(k>>2),v=reg.frames[i],{l,u,r,d:b}=reg.box[i];
    const q=z*1.25,s=reg.scale;
    g.drawImage(images['art'],l,u,r-l+1,b-u+1,cornerX+(v.x+v.dx+l*s)*q,cornerY+(v.y+v.dy+u*s)*q,(r-l+1)*s*q,(b-u+1)*s*q);
  }else{
    g.drawImage(images[d+'-'+k],cornerX,cornerY,400*z,340*z);
  }
  const n=32/step;
  label(isRef?'Your walk sheet':n+' poses',center,652,43,paper,'center','Panel');
  label(isRef?'8 held sprites':(step===4?'Held 3D keys':step===2?'1 in-between':'3 in-betweens')+'   /   '+20*step+' ms',center,690,19,soft,'center');
  for(let i=0;i<n;i++){
    const x=center-159+318*(i+.5)/n;
    const hit=i*step===k;
    const r=hit?4.7:(i*step)%4===0?3.1:1.85;
    g.beginPath();g.arc(x,723,r,0,Math.PI*2);g.fillStyle=hit?accent:'#606b66';g.fill();
  }
 }
 if(mode==='form'){
   label('Shoulder span as a share of projected body height',720,763,20,soft,'center');
 }else{
   label('640 ms cycle',54,777,19,soft);
   label(mode==='source'?'UPLOADED ART   /   3D RECONSTRUCTION':'SAME EIGHT KEYS   /   THREE SAMPLE RATES',720,777,18,accent,'center');
   label(String(t*20).padStart(3,'0')+' ms',1386,777,19,paper,'right');
 }
}
if(typeof module!=='undefined')module.exports=stage;
