import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root = document.querySelector('#scene');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 100);
camera.position.set(0, 0, 11.8);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);
root.prepend(renderer.domElement);

// A filled 3D heart volume, not a flat outline extruded from a 2D curve.
const COUNT = 22000;
const positions = new Float32Array(COUNT * 3);
const targets = new Float32Array(COUNT * 3);
const scatter = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);
const sizes = new Float32Array(COUNT);
const palette = [
  new THREE.Color('#ff397f'),
  new THREE.Color('#ff78b5'),
  new THREE.Color('#ffc5e2'),
  new THREE.Color('#fff0fa'),
  new THREE.Color('#a9a5ff')
];

function insideHeart(x, y) {
  const q = x * x + y * y - 1;
  return q * q * q - x * x * y * y * y <= 0;
}

for (let i = 0; i < COUNT; i++) {
  let x, y;
  do {
    x = (Math.random() * 2 - 1) * 1.42;
    y = (Math.random() * 2 - 1) * 1.28;
  } while (!insideHeart(x, y));

  // Dense luminous core with a softly rounded front and back.
  const edge = Math.max(0.18, 1 - Math.pow(Math.abs(x) / 1.48, 1.5) * .28 - Math.pow(Math.abs(y) / 1.35, 1.5) * .18);
  const z = (Math.random() * 2 - 1) * 1.18 * edge;
  const depthBias = .88 + Math.random() * .24;
  const k = i * 3;
  targets[k] = x * 3.15 * depthBias;
  targets[k + 1] = y * 3.05 * depthBias;
  targets[k + 2] = z * 1.28;

  const a = Math.random() * Math.PI * 2;
  const b = Math.acos(2 * Math.random() - 1);
  const radius = 4.2 + Math.random() * 5.2;
  scatter[k] = Math.sin(b) * Math.cos(a) * radius;
  scatter[k + 1] = Math.cos(b) * radius;
  scatter[k + 2] = Math.sin(b) * Math.sin(a) * radius;

  const color = palette[Math.floor(Math.random() * palette.length)];
  const warmth = .72 + Math.random() * .48;
  colors[k] = color.r * warmth;
  colors[k + 1] = color.g * warmth;
  colors[k + 2] = color.b * warmth;
  sizes[i] = .65 + Math.random() * 1.5;

  positions[k] = targets[k];
  positions[k + 1] = targets[k + 1];
  positions[k + 2] = targets[k + 2];
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

const material = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute float aSize;
    attribute vec3 color;
    varying vec3 vColor;
    varying float vDepth;
    void main() {
      vColor = color;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vDepth = clamp((-mvPosition.z - 5.0) / 12.0, 0.0, 1.0);
      gl_PointSize = aSize * (25.0 / max(5.0, -mvPosition.z));
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vDepth;
    void main() {
      vec2 p = gl_PointCoord - 0.5;
      float d = length(p);
      float core = smoothstep(0.5, 0.02, d);
      float halo = exp(-d * 12.0) * 0.34;
      float alpha = (core * 0.82 + halo) * (0.72 + vDepth * 0.28);
      gl_FragColor = vec4(vColor, alpha);
    }
  `
});
const heart = new THREE.Points(geometry, material);
scene.add(heart);

// Fine drifting stardust around the heart.
const DUST_COUNT = 2600;
const dustPositions = new Float32Array(DUST_COUNT * 3);
const dustColors = new Float32Array(DUST_COUNT * 3);
const dustPalette = [new THREE.Color('#ff9acb'), new THREE.Color('#b9b3ff'), new THREE.Color('#fff0fa')];
for (let i = 0; i < DUST_COUNT; i++) {
  const k = i * 3;
  const angle = Math.random() * Math.PI * 2;
  const radius = 3.2 + Math.random() * 7.5;
  dustPositions[k] = Math.cos(angle) * radius;
  dustPositions[k + 1] = (Math.random() - .5) * 12;
  dustPositions[k + 2] = (Math.random() - .5) * 9;
  const c = dustPalette[Math.floor(Math.random() * dustPalette.length)];
  dustColors[k] = c.r; dustColors[k + 1] = c.g; dustColors[k + 2] = c.b;
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
dustGeometry.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
const dustMaterial = new THREE.PointsMaterial({
  size: .026, vertexColors: true, transparent: true, opacity: .48,
  depthWrite: false, blending: THREE.AdditiveBlending
});
const dust = new THREE.Points(dustGeometry, dustMaterial);
scene.add(dust);

// Soft atmospheric glow behind the particle sculpture.
const glowCanvas = document.createElement('canvas');
glowCanvas.width = glowCanvas.height = 256;
const ctx = glowCanvas.getContext('2d');
const gradient = ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
gradient.addColorStop(0, 'rgba(255,85,160,0.28)');
gradient.addColorStop(.42, 'rgba(174,100,220,0.12)');
gradient.addColorStop(1, 'rgba(120,80,180,0)');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 256, 256);
const glowTexture = new THREE.CanvasTexture(glowCanvas);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
}));
glow.scale.set(12, 12, 1);
glow.position.z = -3.2;
scene.add(glow);

const clock = new THREE.Clock();
let elapsed = 0;
let touchBoost = 0;
const smooth = t => t * t * (3 - 2 * t);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  elapsed += dt;
  const cycle = elapsed % 14.5;
  let scatterAmount = 0;
  if (cycle > 5.5 && cycle < 9.0) scatterAmount = smooth((cycle - 5.5) / 3.5);
  else if (cycle >= 9.0 && cycle < 11.8) scatterAmount = 1 - smooth((cycle - 9.0) / 2.8);

  const pulse = 1 + Math.sin(elapsed * 2.15) * .022 + Math.sin(elapsed * 4.3) * .008;
  const arr = geometry.attributes.position.array;
  for (let i = 0; i < COUNT; i++) {
    const k = i * 3;
    const drift = Math.sin(elapsed * .8 + i * .017) * .018;
    const swirl = elapsed * .32 + i * .0007;
    const tx = targets[k], ty = targets[k + 1], tz = targets[k + 2];
    const sx = scatter[k], sy = scatter[k + 1], sz = scatter[k + 2];
    arr[k] = (tx * (1 - scatterAmount) + (sx * Math.cos(swirl) - sz * Math.sin(swirl)) * scatterAmount) * pulse;
    arr[k + 1] = (ty * (1 - scatterAmount) + sy * scatterAmount) * pulse + drift;
    arr[k + 2] = (tz * (1 - scatterAmount) + (sx * Math.sin(swirl) + sz * Math.cos(swirl)) * scatterAmount) * pulse;
  }
  geometry.attributes.position.needsUpdate = true;

  // Slow orbit makes the thickness and depth visible on every cycle.
  heart.rotation.y = Math.sin(elapsed * .22) * .42 + Math.sin(elapsed * .09) * .12;
  heart.rotation.x = Math.sin(elapsed * .19) * .13;
  heart.rotation.z = Math.sin(elapsed * .13) * .035;
  heart.scale.setScalar(1 + touchBoost * .045);
  touchBoost = Math.max(0, touchBoost - dt * 1.35);

  dust.rotation.y = -elapsed * .018;
  dust.rotation.z = elapsed * .006;
  glow.material.opacity = .82 + Math.sin(elapsed * 1.4) * .12;
  renderer.render(scene, camera);
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
});
root.addEventListener('pointerdown', () => { touchBoost = 1; });
if (window.Telegram?.WebApp) {
  Telegram.WebApp.ready();
  Telegram.WebApp.expand();
}
