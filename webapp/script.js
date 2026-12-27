import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root = document.querySelector('#scene');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 100);
camera.position.set(0, 0, 16);
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);
root.prepend(renderer.domElement);

const COUNT = 12500;
const positions = new Float32Array(COUNT * 3);
const targets = new Float32Array(COUNT * 3);
const scatter = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);
const pink = new THREE.Color('#ff3d86');
const pale = new THREE.Color('#ffd4e5');

function heartPoint(u, v) {
  const x = 16 * Math.pow(Math.sin(u), 3);
  const y = 13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u);
  const z = Math.sin(v) * 2.2;
  const depth = Math.cos(v) * 1.35;
  return [x*.19, y*.19, z + depth*.25];
}
for(let i=0;i<COUNT;i++){
  const u = Math.random()*Math.PI*2;
  const v = (Math.random()-.5)*Math.PI;
  const [x,y,z] = heartPoint(u,v);
  const scale = .72 + Math.random()*.28;
  targets[i*3]=x*scale;
  targets[i*3+1]=y*scale;
  targets[i*3+2]=z*scale;
  const spread = 3.5 + Math.random()*5.5;
  const a = Math.random()*Math.PI*2;
  const b = (Math.random()-.5)*Math.PI;
  scatter[i*3]=Math.cos(a)*Math.cos(b)*spread;
  scatter[i*3+1]=Math.sin(b)*spread;
  scatter[i*3+2]=Math.sin(a)*Math.cos(b)*spread;
  const c = pink.clone().lerp(pale, Math.random()*.65);
  colors[i*3]=c.r; colors[i*3+1]=c.g; colors[i*3+2]=c.b;
}
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
const material = new THREE.PointsMaterial({size:.035,vertexColors:true,transparent:true,opacity:.96,depthWrite:false,blending:THREE.AdditiveBlending});
const heart = new THREE.Points(geometry,material);
scene.add(heart);

const starCount=950, starPos=new Float32Array(starCount*3);
for(let i=0;i<starCount;i++){
  starPos[i*3]=(Math.random()-.5)*23;
  starPos[i*3+1]=(Math.random()-.5)*17;
  starPos[i*3+2]=(Math.random()-.5)*8-2;
}
const starGeo=new THREE.BufferGeometry();
starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffb6d2,size:.018,transparent:true,opacity:.45,depthWrite:false}));
scene.add(stars);

const clock=new THREE.Clock();
let elapsed=0, touchBoost=0;
const smooth=t=>t*t*(3-2*t);
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  elapsed+=dt;
  const t=elapsed%13.5;
  let amount=0;
  if(t<5.2) amount=0;
  else if(t<8.3) amount=smooth((t-5.2)/3.1);
  else if(t<10.7) amount=1-smooth((t-8.3)/2.4);
  const pulse=1+Math.sin(elapsed*2.7)*.035+Math.sin(elapsed*5.4)*.012;
  const arr=geometry.attributes.position.array;
  for(let i=0;i<COUNT;i++){
    const k=i*3;
    const shimmer=1+Math.sin(elapsed*2+i*.013)*.012;
    arr[k]=(targets[k]*(1-amount)+scatter[k]*amount)*pulse*shimmer;
    arr[k+1]=(targets[k+1]*(1-amount)+scatter[k+1]*amount)*pulse*shimmer;
    arr[k+2]=(targets[k+2]*(1-amount)+scatter[k+2]*amount)*pulse*shimmer;
  }
  geometry.attributes.position.needsUpdate=true;
  heart.rotation.y=Math.sin(elapsed*.34)*.12;
  heart.rotation.x=Math.sin(elapsed*.27)*.055;
  heart.scale.setScalar(1+touchBoost*.06);
  touchBoost=Math.max(0,touchBoost-dt*1.6);
  stars.rotation.z=elapsed*.008;
  material.opacity=.94-amount*.18;
  renderer.render(scene,camera);
}
animate();

addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
});
root.addEventListener('pointerdown',()=>{touchBoost=1;});
if(window.Telegram?.WebApp){Telegram.WebApp.ready();Telegram.WebApp.expand();}