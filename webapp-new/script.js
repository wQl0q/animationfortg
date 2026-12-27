import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Independent rebuild: this folder does not import or modify the old webapp.
const app = document.querySelector('#app');
const systemLine = document.querySelector('#system-line');
const statusLine = document.querySelector('#status-line');
const secretPrompt = document.querySelector('#secret-prompt');
const secretButton = document.querySelector('#secret-button');
const replayButton = document.querySelector('#replay-button');
const wordsCanvas = document.querySelector('#words-canvas');
const wordsCtx = wordsCanvas.getContext('2d');

let currentStage = 'intro';
let terminalTimers = [];
let wordStart = 0;
let wordFrame = 0;
let wordLayout = [];
let wordPath = null;
let wordCanvasSize = { width: 0, height: 0, dpr: 1 };

function setStage(stage) {
  currentStage = stage;
  app.dataset.stage = stage;
  if (stage === 'terminal') runTerminal();
  if (stage === 'message') {
    wordStart = performance.now();
    cancelAnimationFrame(wordFrame);
    drawWords(wordStart);
  }
}

function clearTerminalTimers() {
  terminalTimers.forEach(clearTimeout);
  terminalTimers = [];
}
function later(fn, ms) {
  terminalTimers.push(setTimeout(fn, ms));
}
function typeText(element, text, delay, done) {
  let index = 0;
  element.textContent = '';
  const tick = () => {
    element.textContent = text.slice(0, index);
    index++;
    if (index <= text.length) later(tick, delay);
    else if (done) done();
  };
  tick();
}
function runTerminal() {
  clearTerminalTimers();
  secretPrompt.classList.remove('visible');
  statusLine.textContent = '';
  typeText(systemLine, 'Initializing heart.PROTOCOL_v2.0...', 34, () => {
    later(() => {
      statusLine.textContent = 'READY';
      later(() => secretPrompt.classList.add('visible'), 620);
    }, 350);
  });
}

// Original particle-heart intro, retained as the opening scene.
let renderer, scene, camera, heart, stars, geometry, material;
let introClock = null;
let introElapsed = 0;
let introFinished = false;
const COUNT = 12500;
const positions = new Float32Array(COUNT * 3);
const targets = new Float32Array(COUNT * 3);
const scatter = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);
const pink = new THREE.Color('#ff3d86');
const pale = new THREE.Color('#ffd4e5');
const smooth = t => t * t * (3 - 2 * t);

function heartPoint(u, v) {
  const x = 16 * Math.pow(Math.sin(u), 3);
  const y = 13 * Math.cos(u) - 5 * Math.cos(2*u) - 2 * Math.cos(3*u) - Math.cos(4*u);
  const z = Math.sin(v) * 2.2;
  const depth = Math.cos(v) * 1.35;
  return [x * .19, y * .19, z + depth * .25];
}
for (let i = 0; i < COUNT; i++) {
  const u = Math.random() * Math.PI * 2;
  const v = (Math.random() - .5) * Math.PI;
  const [x,y,z] = heartPoint(u,v);
  const scale = .72 + Math.random() * .28;
  targets[i*3] = x * scale;
  targets[i*3+1] = y * scale;
  targets[i*3+2] = z * scale;
  const spread = 3.5 + Math.random() * 5.5;
  const a = Math.random() * Math.PI * 2;
  const b = (Math.random() - .5) * Math.PI;
  scatter[i*3] = Math.cos(a) * Math.cos(b) * spread;
  scatter[i*3+1] = Math.sin(b) * spread;
  scatter[i*3+2] = Math.sin(a) * Math.cos(b) * spread;
  const c = pink.clone().lerp(pale, Math.random() * .65);
  colors[i*3] = c.r; colors[i*3+1] = c.g; colors[i*3+2] = c.b;
}
function initParticleIntro() {
  const host = document.querySelector('#app');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 100);
  camera.position.set(0, 0, 16);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'webgl-heart';
  host.prepend(renderer.domElement);
  geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  material = new THREE.PointsMaterial({ size: .035, vertexColors: true, transparent: true, opacity: .96, depthWrite: false, blending: THREE.AdditiveBlending });
  heart = new THREE.Points(geometry, material);
  scene.add(heart);

  const starCount = 950;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i*3] = (Math.random() - .5) * 23;
    starPos[i*3+1] = (Math.random() - .5) * 17;
    starPos[i*3+2] = (Math.random() - .5) * 8 - 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffb6d2, size: .018, transparent: true, opacity: .45, depthWrite: false }));
  scene.add(stars);
  introClock = new THREE.Clock();
  animateIntro();
}
function animateIntro() {
  requestAnimationFrame(animateIntro);
  if (currentStage !== 'intro') return;
  const dt = Math.min(introClock.getDelta(), .04);
  introElapsed += dt;
  const t = introElapsed % 13.5;
  let amount = 0;
  if (t >= 5.2 && t < 8.3) amount = smooth((t - 5.2) / 3.1);
  else if (t >= 8.3 && t < 10.7) amount = 1 - smooth((t - 8.3) / 2.4);
  const pulse = 1 + Math.sin(introElapsed * 2.7) * .035 + Math.sin(introElapsed * 5.4) * .012;
  const arr = geometry.attributes.position.array;
  for (let i = 0; i < COUNT; i++) {
    const k = i * 3;
    const shimmer = 1 + Math.sin(introElapsed * 2 + i * .013) * .012;
    arr[k] = (targets[k] * (1-amount) + scatter[k] * amount) * pulse * shimmer;
    arr[k+1] = (targets[k+1] * (1-amount) + scatter[k+1] * amount) * pulse * shimmer;
    arr[k+2] = (targets[k+2] * (1-amount) + scatter[k+2] * amount) * pulse * shimmer;
  }
  geometry.attributes.position.needsUpdate = true;
  heart.rotation.y = Math.sin(introElapsed * .34) * .12;
  heart.rotation.x = Math.sin(introElapsed * .27) * .055;
  stars.rotation.z = introElapsed * .008;
  material.opacity = .94 - amount * .18;
  renderer.render(scene, camera);

  if (!introFinished && introElapsed >= 13.5) {
    introFinished = true;
    setStage('terminal');
  }
}
function resizeThree() {
  if (!renderer || !camera) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
}

// Multilingual words fill a real heart silhouette after the button is pressed.
const phrases = [
  'I love you','Te amo','Je t’aime','Ich liebe dich','Seni seviyorum',
  '사랑해','愛してる','Ti amo','Я тебя люблю','Eu te amo',
  'Kocham cię','我爱你','Anh yêu em','Te quiero','Jag älskar dig',
  'люблю тебя','愛してる','사랑해','Aku cinta kamu','Обичам те',
  'Ik hou van jou','Te amo','אני אוהב אותך','Я тебя люблю'
];
function makeHeartPath(cx, cy, sx, sy) {
  const path = new Path2D();
  for (let i = 0; i <= 320; i++) {
    const t = i / 320 * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t);
    const px = cx + x * sx;
    const py = cy - y * sy;
    if (i === 0) path.moveTo(px, py); else path.lineTo(px, py);
  }
  path.closePath();
  return path;
}
function buildWordLayout() {
  const w = innerWidth, h = innerHeight;
  const sx = Math.min(w * .43 / 16, h * .30 / 17);
  const sy = sx;
  const cx = w / 2, cy = h * .51;
  wordPath = makeHeartPath(cx, cy, sx, sy);
  wordLayout = [];
  const rowStep = Math.max(17, Math.min(24, w * .055));
  const colStep = Math.max(49, Math.min(70, w * .17));
  let row = 0;
  for (let y = cy - 16.8*sy; y <= cy + 16.8*sy; y += rowStep) {
    let col = 0;
    for (let x = cx - 16*sx; x <= cx + 16*sx; x += colStep) {
      const phrase = phrases[(row * 7 + col * 3 + Math.floor(Math.random()*phrases.length)) % phrases.length];
      wordLayout.push({
        x: x + (row % 2 ? colStep * .42 : 0) + (Math.random() - .5) * 9,
        y: y + (Math.random() - .5) * 4,
        phrase,
        row,
        size: 8.5 + Math.random() * 2.7,
        alpha: .58 + Math.random() * .42,
        light: Math.random() < .28
      });
      col++;
    }
    row++;
  }
}
function resizeWords() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  wordsCanvas.width = Math.round(w * dpr);
  wordsCanvas.height = Math.round(h * dpr);
  wordsCanvas.style.width = w + 'px';
  wordsCanvas.style.height = h + 'px';
  wordsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  wordCanvasSize = { width:w, height:h, dpr };
  buildWordLayout();
}
function drawWords(now) {
  if (currentStage !== 'message') return;
  const ctx = wordsCtx;
  const w = wordCanvasSize.width, h = wordCanvasSize.height;
  const elapsed = (now - wordStart) / 1000;
  const reveal = Math.min(1, elapsed / 4.8);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.clip(wordPath);
  const maxRow = Math.max(...wordLayout.map(p => p.row));
  const pulse = 1 + Math.sin(elapsed * 1.35) * .008;
  ctx.translate(w/2, h*.51);
  ctx.scale(pulse, pulse);
  ctx.translate(-w/2, -h*.51);

  for (const p of wordLayout) {
    if ((p.row / (maxRow + 1)) > reveal) continue;
    const flicker = .82 + .18 * Math.sin(elapsed * 1.9 + p.x * .035 + p.y * .02);
    ctx.globalAlpha = p.alpha * flicker;
    ctx.font = '500 ' + p.size + 'px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.light ? '#f5e3eb' : (Math.sin(p.x*.04+p.y*.03)>0 ? '#d64b70' : '#a92c50');
    ctx.shadowColor = p.light ? '#fff0f8' : '#9d123a';
    ctx.shadowBlur = p.light ? 4 : 7;
    ctx.fillText(p.phrase, p.x, p.y);
  }
  ctx.restore();
  if (reveal < 1) {
    ctx.fillStyle = 'rgba(255,77,132,' + (1-reveal)*.08 + ')';
    ctx.fillRect(0,0,w,h);
  }
  wordFrame = requestAnimationFrame(drawWords);
}

secretButton.addEventListener('click', () => setStage('message'));
replayButton.addEventListener('click', () => {
  cancelAnimationFrame(wordFrame);
  clearTerminalTimers();
  introElapsed = 0;
  introFinished = false;
  positions.fill(0);
  material.opacity = .96;
  secretPrompt.classList.remove('visible');
  systemLine.textContent = '';
  statusLine.textContent = '';
  setStage('intro');
});
addEventListener('resize', () => {
  resizeThree();
  resizeWords();
});
resizeWords();
initParticleIntro();
if (window.Telegram?.WebApp) {
  Telegram.WebApp.ready();
  Telegram.WebApp.expand();
}