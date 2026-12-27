const canvas = document.querySelector('#heart');
const ctx = canvas.getContext('2d');
let w = 0, h = 0, dpr = 1, start = performance.now(), restartAt = 0;
const words = [
  'Я тебя люблю','I love you','Te amo','Je t’aime','Ich liebe dich',
  'Seni seviyorum','愛してる','사랑해','Ti amo','Kocham cię',
  'Anh yêu em','Eu te amo','Я тебя люблю','愛してる','Szeretlek',
  '我爱你','Jag älskar dig','Я тебя люблю','Te quiero','Обичам те',
  'Я тебя люблю','I love you','Te amo','Je t’aime','사랑해'
];
const particles = [];
const COUNT = 5200;
const rand = (a,b)=>a+Math.random()*(b-a);
const heartInside = (x,y)=>{const q=x*x+y*y-1;return q*q*q-x*x*y*y*y<=0};

function resize(){
  dpr=Math.min(devicePixelRatio||1,2); w=innerWidth; h=innerHeight;
  canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
  canvas.style.width=w+'px'; canvas.style.height=h+'px';
  ctx.setTransform(dpr,0,0,dpr,0,0);
  makeParticles();
}
function makeParticles(){
  particles.length=0;
  const scale=Math.min(w*.235,h*.19);
  for(let i=0;i<COUNT;i++){
    let x,y;
    do{x=rand(-1.42,1.42);y=rand(-1.32,1.32)}while(!heartInside(x,y));
    particles.push({x:x*scale,y:-y*scale,z:rand(-1,1),phase:rand(0,Math.PI*2),size:rand(.45,1.55),speed:rand(.6,1.4)});
  }
}
function heartPoint(u,v){
  const x=16*Math.pow(Math.sin(u),3);
  const y=13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u);
  return [x/17* v, -y/17*v];
}
function buildWordPoints(){
  const scale=Math.min(w*.235,h*.19);
  const out=[];
  // Populate the entire heart silhouette with short phrases, not just its border.
  for(let i=0;i<words.length*3;i++){
    let x,y;
    do{x=rand(-1.38,1.38);y=rand(-1.28,1.28)}while(!heartInside(x,y));
    out.push({x:x*scale,y:-y*scale,text:words[i%words.length],size:rand(8.5,12.5),alpha:rand(.52,1),red:Math.random()>.23});
  }
  return out;
}
let wordPoints=[];
function draw(now){
  const elapsed=(now-start)/1000;
  const cycle=elapsed%23;
  const morph=Math.max(0,Math.min(1,(cycle-5.0)/2.8));
  const wordOpacity=Math.max(0,Math.min(1,(cycle-5.5)/2.3));
  const particleOpacity=1-Math.max(0,Math.min(1,(cycle-4.8)/2.2));
  ctx.clearRect(0,0,w,h);
  const cx=w/2, cy=h*.51;
  const scale=Math.min(w*.235,h*.19);
  const pulse=1+Math.sin(elapsed*2.15)*.018;

  // First act: the familiar glowing particle heart.
  if(particleOpacity>0){
    ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=particleOpacity;
    for(const p of particles){
      const turn=Math.sin(elapsed*.35)*.12;
      const xx=(p.x*Math.cos(turn)-p.z*scale*.28*Math.sin(turn))*pulse;
      const yy=p.y*pulse+Math.sin(elapsed*p.speed+p.phase)*1.8;
      const depth=.72+p.z*.22;
      const twinkle=.55+.45*Math.sin(elapsed*2+p.phase);
      ctx.beginPath();ctx.fillStyle=Math.random()<-.1?'#fff':'rgba(255, '+Math.round(95+90*twinkle)+', '+Math.round(145+75*twinkle)+', '+(.32+twinkle*.62)*depth+')';
      ctx.shadowColor='#ff397e';ctx.shadowBlur=3+twinkle*5;
      ctx.arc(xx,yy,p.size*(.72+depth*.28),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  // Second act: multilingual phrases resolve into a heart-shaped message.
  if(wordOpacity>0){
    ctx.save();ctx.translate(cx,cy);
    const breathe=1+Math.sin(elapsed*1.35)*.012;
    ctx.scale(breathe,breathe);
    for(const p of wordPoints){
      const flicker=.78+.22*Math.sin(elapsed*2.1+p.x*.03+p.y*.02);
      ctx.globalAlpha=wordOpacity*p.alpha*flicker;
      ctx.font='500 '+p.size+'px Georgia, serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=p.red?'#e34a72':'#f3dbe5';
      ctx.shadowColor=p.red?'#a90038':'#9d5472';ctx.shadowBlur=4;
      ctx.fillText(p.text,p.x,p.y);
    }
    ctx.restore();
  }

  // During the handoff, a few sparks drift outward from the particle heart.
  if(morph>0&&morph<1){
    ctx.save();ctx.globalAlpha=Math.sin(morph*Math.PI)*.45;
    for(let i=0;i<100;i++){
      const a=i*2.39996+elapsed*.25, r=scale*(.2+((i*37)%100)/100*1.45);
      ctx.fillStyle='#ff8db7';ctx.fillRect(cx+Math.cos(a)*r,cy+Math.sin(a)*r,1.2,1.2);
    }
    ctx.restore();
  }
  requestAnimationFrame(draw);
}
wordPoints=buildWordPoints();
resize();
addEventListener('resize',()=>{resize();wordPoints=buildWordPoints()});
canvas.addEventListener('pointerdown',()=>{start=performance.now();wordPoints=buildWordPoints()});
requestAnimationFrame(draw);
if(window.Telegram?.WebApp){Telegram.WebApp.ready();Telegram.WebApp.expand();}