import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const root = document.querySelector('#scene');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 10.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);
root.prepend(renderer.domElement);

// Uniformly fill the heart's silhouette, then give every point real depth.
const COUNT = 36000;
const positions = new Float32Array(COUNT * 3);
const targets = new Float32Array(COUNT * 3);
const scatter = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);
const sizes = new Float32Array(COUNT);

const palette = [
  new THREE.Color('#ff4d91'),
  new THREE.Color('#ff8fc2'),
  new THREE.Color('#ffd0e7'),
  new THREE.Color('#fff5fb'),
  new THREE.Color('#b9aaff')
];

function isInsideHeart(x, y) {
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
}

for (let i = 0; i < COUNT; i++) {
  let x, y;
  do {
    x = (Math.random() * 2 - 1) * 1.42;
    y = (Math.random() * 2 - 1) * 1.32;
  } while (!isInsideHeart(x, y));

  const k = i * 3;
  // A rounded, substantial depth profile: the centre stays densely filled.
  const radial = Math.min(1, Math.sqrt(x * x * 0.42 + y * y * 0.32));
  const halfDepth = 0.72 + 0.22 * (1 - radial);
  const z = (Math.random() * 2 - 1) * halfDepth;

  targets[k] = x * 1.72;
  targets[k + 1] = y * 1.72;
  targets[k + 2] = z;

  const theta = Math.random() * Math.PI * 2;
  const u = Math.random() * 2 - 1;
  const r = 4.0 + Math.random() * 3.8;
  const planar = Math.sqrt(1 - u * u);
  scatter[k] = Math.cos(theta) * planar * r;
  scatter[k + 1] = u * r;
  scatter[k + 2] = Math.sin(theta) * planar * r;

  const c = palette[Math.floor(Math.random() * palette.length)];
  const intensity = 0.78 + Math.random() * 0.42;
  colors[k] = c.r * intensity;
  colors[k + 1] = c.g * intensity;
  colors[k + 2] = c.b * intensity;
  sizes[i] = 1.0 + Math.random() * 1.35;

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
    varying float vFade;
    void main() {
      vColor = color;
      vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
      float depth = max(4.0, -viewPosition.z);
      vFade = clamp(1.25 - depth * 0.035, 0.62, 1.0);
      gl_PointSize = aSize * (34.0 / depth);
      gl_Position = projectionMatrix * viewPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vFade;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float core = 1.0 - smoothstep(0.12, 0.5, d);
      float halo = exp(-d * 10.0) * 0.22;
      gl_FragColor = vec4(vColor, (core * 0.78 + halo) * vFade);
    }
  `
});

const heart = new THREE.Points(geometry, material);
scene.add(heart);

// Sparse distant dust keeps the scene atmospheric without outlining the heart.
const DUST_COUNT = 1800;
const dustPositions = new Float32Array(DUST_COUNT * 3);
for (let i = 0; i < DUST_COUNT; i++) {
  const k = i * 3;
  const angle = Math.random() * Math.PI * 2;
  const radius = 2.8 + Math.random() * 5.2;
  dustPositions[k] = Math.cos(angle) * radius;
  dustPositions[k + 1] = (Math.random() - 0.5) * 9;
  dustPositions[k + 2] = (Math.random() - 0.5) * 6;
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
  color: '#c9a6ff', size: 0.022, transparent: true, opacity: 0.38,
  depthWrite: false, blending: THREE.AdditiveBlending
}));
scene.add(dust);

// Soft glow behind the sculpture.
const glowCanvas = document.createElement('canvas');
glowCanvas.width = glowCanvas.height = 256;
const ctx = glowCanvas.getContext('2d');
const gradient = ctx.createRadialGradient(128, 128, 3, 128, 128, 126);
gradient.addColorStop(0, 'rgba(255,75,150,0.26)');
gradient.addColorStop(0.48, 'rgba(160,90,220,0.10)');
gradient.addColorStop(1, 'rgba(100,50,160,0)');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 256, 256);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: new THREE.CanvasTexture(glowCanvas), transparent: true,
  depthWrite: false, blending: THREE.AdditiveBlending
}));
glow.scale.set(8, 8, 1);
glow.position.z = -2.5;
scene.add(glow);

const clock = new THREE.Clock();
let elapsed = 0;
let touchBoost = 0;
const smooth = t => t * t * (3 - 2 * t);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04);
  elapsed += dt;

  const phase = elapsed % 14;
  let scatterAmount = 0;
  if (phase >= 5.2 && phase < 8.2) {
    scatterAmount = smooth((phase - 5.2) / 3);
  } else if (phase >= 8.2 && phase < 11.0) {
    scatterAmount = 1 - smooth((phase - 8.2) / 2.8);
  }

  const pulse = 1 + Math.sin(elapsed * 2.1) * 0.018;
  const p = geometry.attributes.position.array;
  for (let i = 0; i < COUNT; i++) {
    const k = i * 3;
    const tx = targets[k], ty = targets[k + 1], tz = targets[k + 2];
    const sx = scatter[k], sy = scatter[k + 1], sz = scatter[k + 2];
    const angle = elapsed * 0.24 + i * 0.0004;
    const rx = sx * Math.cos(angle) - sz * Math.sin(angle);
    const rz = sx * Math.sin(angle) + sz * Math.cos(angle);
    const shimmer = Math.sin(elapsed * 1.3 + i * 0.09) * 0.012;
    p[k] = (tx * (1 - scatterAmount) + rx * scatterAmount) * pulse;
    p[k + 1] = (ty * (1 - scatterAmount) + sy * scatterAmount) * pulse + shimmer;
    p[k + 2] = tz * (1 - scatterAmount) + rz * scatterAmount;
  }
  geometry.attributes.position.needsUpdate = true;

  // Visible side-to-side and front-to-back movement reveals the volume.
  heart.rotation.y = Math.sin(elapsed * 0.32) * 0.48;
  heart.rotation.x = Math.sin(elapsed * 0.23) * 0.16;
  heart.rotation.z = Math.sin(elapsed * 0.12) * 0.025;
  heart.scale.setScalar(1 + touchBoost * 0.04);
  touchBoost = Math.max(0, touchBoost - dt * 1.4);

  dust.rotation.y = -elapsed * 0.015;
  glow.material.opacity = 0.78 + Math.sin(elapsed * 1.2) * 0.10;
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
