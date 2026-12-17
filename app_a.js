const THREE = window.__THREE__;

/* ============================================================
   0. 工具
   ============================================================ */
const R = Math.random;
const rand = (a, b) => a + R() * (b - a);
const gauss = () => {
  let u = 0, v = 0;
  while (u === 0) u = R();
  while (v === 0) v = R();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const lerp = (a, b, t) => a + (b - a) * t;
const mixC = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const scaleC = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);

/* ============================================================
   1. 渲染器 / 场景 / 相机
   ============================================================ */
const canvas = document.getElementById('scene');
const loading = document.getElementById('loading');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
} catch (err) {
  loading.textContent = '当前浏览器不支持 WebGL';
  throw err;
}
const DPR = () => Math.min(window.devicePixelRatio || 1, 1.75);
renderer.setPixelRatio(DPR());
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.setClearColor(0x02030a, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 500);

/* 深空渐变背景 */
(function background() {
  const s = 512, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(s * 0.5, s * 0.60, 0, s * 0.5, s * 0.60, s * 0.76);
  g.addColorStop(0.00, '#0a1124');
  g.addColorStop(0.28, '#070c19');
  g.addColorStop(0.58, '#03050e');
  g.addColorStop(0.82, '#020309');
  g.addColorStop(1.00, '#010106');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
})();

/* ============================================================
   2. 贴图
   ============================================================ */
function softTexture() {
  const s = 128, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0.00, 'rgba(255,255,255,1)');
  g.addColorStop(0.10, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.26, 'rgba(255,255,255,0.40)');
  g.addColorStop(0.52, 'rgba(255,255,255,0.10)');
  g.addColorStop(1.00, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv);
  t.needsUpdate = true;
  return t;
}

function starTexture() {
  const s = 128, m = s / 2, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0.00, 'rgba(255,255,255,1)');
  g.addColorStop(0.08, 'rgba(255,255,255,0.78)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.24)');
  g.addColorStop(0.52, 'rgba(255,255,255,0.05)');
  g.addColorStop(1.00, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  ctx.globalCompositeOperation = 'lighter';
  const spike = (width, len, rot) => {
    ctx.save();
    ctx.translate(m, m);
    ctx.rotate(rot);
    const lg = ctx.createLinearGradient(0, -len, 0, len);
    lg.addColorStop(0.00, 'rgba(255,255,255,0)');
    lg.addColorStop(0.40, 'rgba(255,255,255,0.60)');
    lg.addColorStop(0.50, 'rgba(255,255,255,1)');
    lg.addColorStop(0.60, 'rgba(255,255,255,0.60)');
    lg.addColorStop(1.00, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, -len); ctx.lineTo(width, 0); ctx.lineTo(0, len); ctx.lineTo(-width, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  spike(s * 0.028, m * 0.99, 0);
  spike(s * 0.028, m * 0.99, Math.PI / 2);
  spike(s * 0.014, m * 0.50, Math.PI / 4);
  spike(s * 0.014, m * 0.50, -Math.PI / 4);
  const t = new THREE.CanvasTexture(cv);
  t.needsUpdate = true;
  return t;
}

function nebulaTexture() {
  const s = 256, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0.00, 'rgba(255,255,255,0.60)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.24)');
  g.addColorStop(0.68, 'rgba(255,255,255,0.06)');
  g.addColorStop(1.00, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv);
  t.needsUpdate = true;
  return t;
}

const TEX_SOFT = softTexture();
const TEX_STAR = starTexture();
const TEX_NEBULA = nebulaTexture();

/* ============================================================
   3. 粒子着色器
   ============================================================ */
const U = {
  uTime: { value: 0 },
  uGather: { value: 0 },
  uGround: { value: 0 },
  uSprout: { value: 0 },
  uDim: { value: 1 },
  uWaveY: { value: -10 },
  uWaveAmp: { value: 0 },
  uBeam: { value: 0 },
  uBeat: { value: 0 },
  uRipple: { value: 0 },
  uPixelRatio: { value: DPR() }
};

const VERT = /* glsl */`
uniform float uTime;
uniform float uGather;
uniform float uPixelRatio;
uniform float uSizeScale;
uniform float uFade;
uniform float uFree;
uniform float uWaveY;
uniform float uWaveAmp;
uniform float uBeam;
uniform float uBeat;
uniform float uRipple;
attribute vec3 aColor;
attribute float aSize;
attribute float aPhase;
attribute float aTwinkle;
attribute float aSeed;
attribute vec3 aStart;
attribute float aDelay;
attribute float aSpin;
attribute vec3 aArc;
varying vec3 vColor;
varying float vAlpha;
void main(){
  float d = clamp((uGather - aDelay) / max(1.0 - aDelay, 0.001), 0.0, 1.0);
  d = mix(d, 1.0, uFree);
  float e = 1.0 - pow(1.0 - d, 3.0);
  float arc = sin(3.14159265 * d);

  /* 喷泉弧线：中段向外鼓出、向上抛起并绕轴甩出漩涡 */
  vec3 p = mix(aStart, position, e);
  p.xz *= 1.0 + aArc.x * arc;
  p.y += aArc.y * arc;
  float ang = (aSpin + aArc.z) * arc;
  float ca = cos(ang), sa = sin(ang);
  p.xz = vec2(p.x * ca - p.z * sa, p.x * sa + p.z * ca);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float twk = 0.6 + 0.4 * sin(uTime * (0.9 + aSeed * 3.0) + aPhase);
  twk = pow(max(twk, 0.0), 1.5);

  float travel = clamp(length(position - aStart) / 9.0, 0.0, 1.0);
  /* 星光浪：随高度扫过的亮带 */
  float wband = exp(-pow((position.y - uWaveY) * 1.9, 2.0)) * uWaveAmp;
  /* 成束脉冲：螺旋光带绕树旋转，把粒子束成一道道旋臂 */
  float th = atan(position.z, position.x + 0.0001);
  float beam = pow(0.5 + 0.5 * sin(th * 3.0 + position.y * 0.85 - uTime * 2.2), 5.0) * uBeam;
  /* 彩灯呼吸：高彩度粒子随节拍脉动 */
  float chroma = max(aColor.r, max(aColor.g, aColor.b)) - min(aColor.r, min(aColor.g, aColor.b));
  float beat = uBeat * (0.10 + 0.85 * smoothstep(0.18, 0.5, chroma)) * (0.55 + 0.45 * sin(uTime * 3.2 + aPhase * 1.7));
  /* 银河涟漪：自树脚向外扩散的同心波（只作用于地面银河盘） */
  float rad = length(position.xz);
  float ripW = fract((uTime - 5.8) * 0.42 - rad * 0.075);
  float rip = smoothstep(0.0, 0.05, ripW) * (1.0 - smoothstep(0.05, 0.24, ripW)) * uRipple / (1.0 + rad * 0.10);
  vColor = aColor * (1.0 + travel * (1.0 - e) * 0.35 + wband + beam * 1.25 + beat + rip * 1.35);
  vAlpha = mix(1.0, twk, aTwinkle) * smoothstep(0.0, 0.10, d) * uFade;

  gl_PointSize = aSize * uSizeScale * (1.0 + wband * 0.28 + beam * 0.55 + rip * 0.40) * uPixelRatio * (118.0 / max(-mv.z, 0.1));
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
uniform sampler2D uMap;
uniform float uDim;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec4 tex = texture2D(uMap, gl_PointCoord);
  if (tex.a < 0.004) discard;
  gl_FragColor = vec4(vColor * uDim * tex.rgb, tex.a * vAlpha);
}`;

class Cloud {
  constructor() { this.p = []; this.c = []; this.s = []; this.ph = []; this.tw = []; this.sd = []; }
  add(x, y, z, color, size, twinkle, seed) {
    this.p.push(x, y, z);
    this.c.push(color[0], color[1], color[2]);
    this.s.push(size);
    this.ph.push(R() * 6.2832);
    this.tw.push(twinkle);
    this.sd.push(seed);
  }
  /* 生成入场动画轨迹：
     rise     = 从树脚光池中垂直拔起
     fountain = 从光池喷发：向外甩出弧线 + 高抛 + 漩涡，最后回卷落位
     spread   = 由中心旋开
     fade     = 原地淡入 */
  build(map, sizeScale = 1, mode = 'fade', opts = {}) {
    const n = this.s.length;
    const base = opts.baseDelay || 0;
    const st = new Float32Array(n * 3);
    const dl = new Float32Array(n);
    const sp = new Float32Array(n);
    const ar = new Float32Array(n * 3);

    for (let i = 0; i < n; i++) {
      const x = this.p[i * 3], y = this.p[i * 3 + 1], z = this.p[i * 3 + 2];
      if (mode === 'fountain') {
        /* 同一条丝带上的粒子共享近似一致的甩出参数（只随高度变化），
           这样整棵树会像一束束喷泉弧线一样整体甩开、扭转、再收拢回位 */
        const th = R() * Math.PI * 2;
        const rr = Math.pow(R(), 1.3) * 1.45;
        st[i * 3] = Math.cos(th) * rr;
        st[i * 3 + 1] = 0.04 + R() * 0.4;
        st[i * 3 + 2] = Math.sin(th) * rr;
        const u = clamp(y / TREE_H, 0, 1);
        dl[i] = base + u * 0.075 + R() * 0.03;
        sp[i] = rand(-0.10, 0.10);
        const k = opts.arc || 1;
        ar[i * 3] = (1.05 - 0.62 * u) * k * rand(0.92, 1.08);                       // 径向鼓出：底部甩得最远
        ar[i * 3 + 1] = (0.35 + 2.9 * Math.pow(1 - u, 1.25)) * k * rand(0.92, 1.08); // 向上抛起
        ar[i * 3 + 2] = (0.9 + 2.3 * Math.pow(1 - u, 0.9)) * k * rand(0.96, 1.04);   // 底部拧得更狠：漩涡
      } else if (mode === 'rise') {
        const th = R() * Math.PI * 2;
        const rr = Math.pow(R(), 1.6) * 0.60;
        st[i * 3] = Math.cos(th) * rr;
        st[i * 3 + 1] = 0.04 + R() * 0.3;
        st[i * 3 + 2] = Math.sin(th) * rr;
        dl[i] = base + clamp(y / TREE_H, 0, 1) * 0.38 + R() * 0.08;
        sp[i] = rand(0.6, 1.8) * (R() < 0.5 ? 1 : -1);
        ar[i * 3] = rand(0.10, 0.55);
        ar[i * 3 + 1] = rand(0.15, 0.95);
        ar[i * 3 + 2] = rand(0.25, 0.95) * (R() < 0.5 ? 1 : -1);
      } else if (mode === 'spread') {
        const rad = Math.hypot(x, z);
        const th = Math.atan2(z, x);
        const k = 0.10;
        st[i * 3] = Math.cos(th) * rad * k;
        st[i * 3 + 1] = y + R() * 0.25;
        st[i * 3 + 2] = Math.sin(th) * rad * k;
        dl[i] = base + clamp(rad / 16, 0, 1) * 0.42 + R() * 0.06;
        sp[i] = rand(1.2, 3.2) * (R() < 0.5 ? 1 : -1);
        ar[i * 3] = 0; ar[i * 3 + 1] = 0; ar[i * 3 + 2] = 0;
      } else {
        st[i * 3] = x; st[i * 3 + 1] = y; st[i * 3 + 2] = z;
        dl[i] = base + R() * 0.4;
        sp[i] = 0;
        ar[i * 3] = 0; ar[i * 3 + 1] = 0; ar[i * 3 + 2] = 0;
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.s, 1));
    g.setAttribute('aPhase', new THREE.Float32BufferAttribute(this.ph, 1));
    g.setAttribute('aTwinkle', new THREE.Float32BufferAttribute(this.tw, 1));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(this.sd, 1));
    g.setAttribute('aStart', new THREE.BufferAttribute(st, 3));
    g.setAttribute('aDelay', new THREE.BufferAttribute(dl, 1));
    g.setAttribute('aSpin', new THREE.BufferAttribute(sp, 1));
    g.setAttribute('aArc', new THREE.BufferAttribute(ar, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: U.uTime,
        uGather: opts.gather || U.uGather,
        uPixelRatio: U.uPixelRatio,
        uDim: U.uDim,
        uWaveY: U.uWaveY,
        uWaveAmp: U.uWaveAmp,
        uBeam: opts.beam ? U.uBeam : { value: 0 },
        uBeat: opts.beat ? U.uBeat : { value: 0 },
        uRipple: opts.ripple ? U.uRipple : { value: 0 },
        uSizeScale: { value: sizeScale },
        uFade: { value: 1 },
        uFree: { value: opts.free ? 1 : 0 },
        uMap: { value: map }
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    return pts;
  }
}

/* ============================================================
   4. 调色板
   ============================================================ */
const C_WHITE = [1.30, 1.26, 1.18];
const C_WARM  = [1.22, 1.08, 0.84];
const C_GOLD  = [1.26, 0.88, 0.42];
const C_PINK  = [1.30, 0.56, 0.90];
const C_VIOLET= [0.88, 0.66, 1.32];
const C_CYAN  = [0.58, 1.06, 1.32];
const C_MINT  = [0.66, 1.24, 0.94];
const C_ICE   = [0.66, 0.86, 1.28];
const ACCENTS = [C_PINK, C_VIOLET, C_CYAN, C_MINT, C_ICE];

/* ============================================================
   5. 圣诞树
   ============================================================ */
const TREE_H = 8.7;
const TREE_R = 3.35;
const coneR = u => TREE_R * Math.pow(1 - u, 1.02) * (1 + 0.05 * Math.sin(u * Math.PI * 7));

const tree = new THREE.Group();
scene.add(tree);

/* 5.1 螺旋丝带（发光枝条） */
const ribbonData = new Cloud();
const RIBBONS = 14;
const PER_RIBBON = 2300;
for (let b = 0; b < RIBBONS; b++) {
  const theta0 = (b / RIBBONS) * Math.PI * 2;
  const turns = 2.5 + (b % 4) * 0.48;
  for (let i = 0; i < PER_RIBBON; i++) {
    const t = i / PER_RIBBON;
    const u = 1 - Math.pow(1 - t, 1.12);
    const y0 = u * TREE_H * 0.985;
    const th = theta0 + u * turns * Math.PI * 2 + (R() - 0.5) * 0.035;
    // 轮廓毛边 + 偶尔外垂枝梢
    const wave = 1 + 0.055 * Math.sin(th * 6.0 + b * 1.7) + 0.035 * Math.sin(th * 13.0 - b);
    let r = coneR(u) * wave * (1 + (R() - 0.5) * 0.05);
    let y = y0 + (R() - 0.5) * 0.045;
    if (R() < 0.055) {
      r *= rand(1.04, 1.20);
      y -= rand(0.05, 0.28);
    }
    const bright = R() < 0.05;
    ribbonData.add(
      Math.cos(th) * r, y, Math.sin(th) * r,
      bright ? scaleC(C_WHITE, 1.15) : scaleC(mixC(C_WARM, C_GOLD, 0.12 + R() * 0.5), rand(0.5, 1.0)),
      bright ? rand(0.8, 1.2) : rand(0.2, 0.38),
      rand(0.18, 0.55),
      u * 0.55
    );
  }
}
tree.add(ribbonData.build(TEX_SOFT, 1, 'rise', { beam: 1, beat: 1 }));

/* 5.2 锥面星尘（带枝层起伏） */
const shellData = new Cloud();
const LAYERS = 6;
const shellU = () => {
  for (let k = 0; k < 24; k++) {
    const u = R() < 0.78 ? 1 - Math.sqrt(R()) : R();
    const w = Math.abs(Math.sin(u * Math.PI * LAYERS));
    if (R() < 0.52 + 0.48 * Math.pow(w, 0.65)) return u;
  }
  return 1 - Math.sqrt(R());
};
const SHELL_N = 46000;
for (let i = 0; i < SHELL_N; i++) {
  const u = shellU();
  const r = coneR(u) * (0.55 + 0.50 * Math.sqrt(R()));
  const th = R() * Math.PI * 2;
  const y = u * TREE_H + (R() - 0.5) * 0.09;
  let col;
  const p = R();
  if (p < 0.66) col = mixC(C_WARM, C_WHITE, R() * 0.9);
  else if (p < 0.77) col = C_GOLD;
  else col = scaleC(ACCENTS[Math.floor(R() * ACCENTS.length)], 1.15);
  shellData.add(
    Math.cos(th) * r, y, Math.sin(th) * r,
    scaleC(col, 0.32 + 0.68 * Math.pow(R(), 0.7)),
    rand(0.10, 0.26), rand(0.45, 1.0),
    u * 0.58 + R() * 0.18
  );
}
tree.add(shellData.build(TEX_SOFT, 1, 'rise', { beam: 1, beat: 1 }));

/* 5.3 树心亮轴 */
const coreData = new Cloud();
for (let i = 0; i < 4600; i++) {
  const u = 0.10 + Math.pow(R(), 0.7) * 0.90;
  const r = coneR(u) * 0.45 * Math.sqrt(R());
  const th = R() * Math.PI * 2;
  coreData.add(
    Math.cos(th) * r, u * TREE_H + (R() - 0.5) * 0.07, Math.sin(th) * r,
    scaleC(mixC(C_WHITE, C_WARM, R() * 0.55), (0.45 + 0.55 * R()) * (1 - 0.5 * u)),
    rand(0.11, 0.22) * (1 - 0.35 * u), rand(0.25, 0.7), u * 0.5 + 0.2
  );
}
tree.add(coreData.build(TEX_SOFT, 1, 'rise', { beam: 1, beat: 1 }));

/* 5.4 星芒彩灯 */
const sparkData = new Cloud();
for (let i = 0; i < 920; i++) {
  const u = Math.pow(R(), 0.72);
  const r = coneR(u) * (0.80 + R() * 0.22);
  const th = R() * Math.PI * 2;
  const warm = R() < 0.36;
  const col = warm ? mixC(C_WHITE, C_GOLD, R()) : scaleC(ACCENTS[Math.floor(R() * ACCENTS.length)], 1.5);
  sparkData.add(
    Math.cos(th) * r, u * TREE_H, Math.sin(th) * r,
    col, warm ? rand(0.9, 1.8) : rand(1.15, 2.2), rand(0.72, 1.0), u * 0.55 + R() * 0.2
  );
}
tree.add(sparkData.build(TEX_STAR, 1, 'rise', { baseDelay: 0.05, beam: 1, beat: 1 }));

/* 5.5 树顶星团 */
const apexStar = new Cloud();
for (let i = 0; i < 520; i++) {
  const rr = Math.abs(gauss()) * 0.16;
  const th = R() * Math.PI * 2;
  const ph = Math.acos(2 * R() - 1);
  apexStar.add(
    Math.sin(ph) * Math.cos(th) * rr,
    TREE_H + 0.18 + Math.cos(ph) * rr * 1.4,
    Math.sin(ph) * Math.sin(th) * rr,
    mixC(C_WHITE, C_GOLD, R() * 0.45), rand(0.28, 0.75), rand(0.4, 0.9), 0.78
  );
}
for (let i = 0; i < 80; i++) {
  const rr = Math.abs(gauss()) * 0.30;
  const th = R() * Math.PI * 2;
  apexStar.add(
    Math.cos(th) * rr, TREE_H + 0.18 + (R() - 0.5) * 0.55, Math.sin(th) * rr,
    mixC(C_WHITE, R() < 0.4 ? C_PINK : C_GOLD, R() * 0.7),
    rand(1.0, 2.2), rand(0.7, 1.0), 0.82
  );
}
tree.add(apexStar.build(TEX_STAR, 1, 'rise', { baseDelay: 0.12, beam: 1, beat: 1 }));

/* ============================================================
   6. 地面星尘银河盘
   ============================================================ */
const GROUND_STOPS = [
  [0.0,  [1.55, 1.75, 2.10]],
  [1.5,  [1.05, 1.48, 2.15]],
  [2.5,  [0.52, 0.92, 1.72]],
  [3.4,  [0.92, 1.02, 1.24]],
  [4.6,  [1.30, 1.04, 0.70]],
  [7.0,  [1.34, 0.94, 0.44]],
  [10.0, [1.08, 0.70, 0.26]],
  [16.0, [0.60, 0.37, 0.14]]
];
const groundColor = rad => {
  for (let i = 0; i < GROUND_STOPS.length - 1; i++) {
    const a = GROUND_STOPS[i], b = GROUND_STOPS[i + 1];
    if (rad <= b[0]) return mixC(a[1], b[1], clamp((rad - a[0]) / (b[0] - a[0]), 0, 1));
  }
  return GROUND_STOPS[GROUND_STOPS.length - 1][1];
};

const ground = new Cloud();
for (let i = 0; i < 62000; i++) {
  const rad = 0.35 + 16.2 * Math.pow(R(), 0.82);
  let th;
  if (R() < 0.72) {
    const arm = Math.floor(R() * 3);
    const spread = 0.10 + 0.30 * (rad / 16.2);
    th = arm * (Math.PI * 2 / 3) + rad * 0.60 + gauss() * spread;
  } else {
    th = R() * Math.PI * 2;
  }
  const y = -0.02 + (R() - 0.5) * 0.06 + 0.10 * Math.exp(-rad * rad / 26);
  ground.add(
    Math.cos(th) * rad, y, Math.sin(th) * rad,
    groundColor(rad), rand(0.14, 0.32), rand(0.45, 1.0), clamp(rad / 14, 0, 0.9)
  );
}
/* 同心星带（冷白 → 金色，向外的环形层次） */
[
  { r: 4.5, w: 0.45, n: 7000, c: [1.75, 1.90, 2.20] },
  { r: 6.9, w: 0.75, n: 6500, c: [1.55, 1.24, 0.86] },
  { r: 10.4, w: 1.00, n: 4800, c: [1.25, 0.92, 0.50] }
].forEach(band => {
  for (let i = 0; i < band.n; i++) {
    const rad = band.r + gauss() * band.w + 0.22 * Math.sin(band.r);
    const th = R() * Math.PI * 2;
    ground.add(
      Math.cos(th) * rad, (R() - 0.5) * 0.05, Math.sin(th) * rad,
      scaleC(band.c, 0.4 + 0.6 * R()), rand(0.11, 0.26), rand(0.4, 0.95), 0.22
    );
  }
});
/* 树脚冷白亮环 */
for (let i = 0; i < 14000; i++) {
  const rad = 2.95 + gauss() * 0.46;
  const th = R() * Math.PI * 2;
  ground.add(
    Math.cos(th) * rad, (R() - 0.5) * 0.05, Math.sin(th) * rad,
    scaleC(mixC([1.70, 1.95, 2.35], [1.20, 1.50, 2.00], R()), 0.5 + 0.5 * R()),
    rand(0.11, 0.24), rand(0.35, 0.85), 0.12
  );
}
const galaxy = new THREE.Group();
scene.add(galaxy);
galaxy.add(ground.build(TEX_SOFT, 1, 'spread', { gather: U.uGround, ripple: 1 }));

/* 地面星芒 */
const groundSpark = new Cloud();
for (let i = 0; i < 1200; i++) {
  const rad = 1.1 + 14.0 * Math.pow(R(), 0.8);
  const th = R() * Math.PI * 2;
  const col = R() < 0.5 ? mixC(C_WHITE, C_GOLD, R() * 0.7) : mixC(C_ICE, C_CYAN, R());
  groundSpark.add(
    Math.cos(th) * rad, (R() - 0.5) * 0.04, Math.sin(th) * rad,
    col, rand(0.3, 0.6), rand(0.6, 1.0), 0.3
  );
}
galaxy.add(groundSpark.build(TEX_STAR, 1, 'fade', { baseDelay: 0.28, gather: U.uGround, ripple: 1 }));

/* ============================================================
   7. 背景星野 / 星云
   ============================================================ */
const sky = new Cloud();
for (let i = 0; i < 3400; i++) {
  const phi = Math.acos(2 * R() - 1);
  const th = R() * Math.PI * 2;
  const d = rand(48, 115);
  const col = scaleC(R() < 0.58 ? [0.90, 0.96, 1.22] : mixC([1.12, 1.06, 0.95], [1.10, 0.90, 0.62], R()), 1.3);
  sky.add(
    Math.sin(phi) * Math.cos(th) * d,
    Math.abs(Math.cos(phi)) * d * 0.7 + 2,
    Math.sin(phi) * Math.sin(th) * d,
    col, rand(0.4, 1.0), rand(0.25, 0.85), 0.1
  );
}
scene.add(sky.build(TEX_SOFT, 1, 'fade'));

[
  { c: 0x2f56c0, s: 190, p: [-34, 20, -58], o: 0.24 },
  { c: 0x483a86, s: 165, p: [38, 26, -54], o: 0.20 },
  { c: 0x1d6f8e, s: 130, p: [10, 3, -72], o: 0.16 },
  { c: 0x2b3f80, s: 175, p: [-14, 42, -66], o: 0.15 }
].forEach(n => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: TEX_NEBULA, color: n.c, transparent: true, opacity: n.o,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
  }));
  sp.scale.set(n.s, n.s * 0.72, 1);
  sp.position.set(n.p[0], n.p[1], n.p[2]);
  scene.add(sp);
});

/* ============================================================
   8. 光池 / 树顶强光
   ============================================================ */
const glowPlane = (w, color, opacity, y, squash = 1) => {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w),
    new THREE.MeshBasicMaterial({
      map: TEX_SOFT, color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.scale.set(1, squash, 1);
  return mesh;
};
const poolA = glowPlane(36, 0xffd79a, 0.12, -0.06, 0.70);
const poolB = glowPlane(15, 0xa8d2ff, 0.16, -0.04, 0.86);
const poolC = glowPlane(6.8, 0xffffff, 0.13, -0.02, 1.0);
scene.add(poolA, poolB, poolC);
const POOL_OP = [0.12, 0.16, 0.13];

const mkSprite = (color, sx, sy, opacity) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: TEX_SOFT, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
  }));
  sp.scale.set(sx, sy, 1);
  return sp;
};
const apexGlow1 = mkSprite(0xfff1cf, 2.7, 2.7, 0.22);
const apexGlow2 = mkSprite(0xffe0a6, 1.1, 1.1, 0.45);
const apexGlow3 = mkSprite(0xffffff, 0.45, 0.45, 0.95);
const apexFlareV = mkSprite(0xfff6e2, 0.45, 4.4, 0.13);
const apexFlareH = mkSprite(0xfff1d0, 3.6, 0.34, 0.12);
[apexGlow1, apexGlow2, apexGlow3, apexFlareV, apexFlareH].forEach(s => {
  s.position.set(0, TREE_H + 0.2, 0);
  tree.add(s);
});

/* 树顶原子轨道环 */
const orbits = new THREE.Group();
orbits.position.set(0, TREE_H + 0.24, 0);
tree.add(orbits);
const orbitRing = (radius, rx, rz, opacity) => {
  const pts = [];
  const N = 180;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const line = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({
      color: 0xffd489, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
    })
  );
  line.rotation.x = rx;
  line.rotation.z = rz;
  return line;
};
const ringA = orbitRing(1.12, Math.PI / 2 - 0.30, 0.16, 0.95);
const ringB = orbitRing(0.88, Math.PI / 2 + 0.52, -0.34, 0.62);
const ringC = orbitRing(0.66, Math.PI / 2 - 0.08, 0.92, 0.45);
orbits.add(ringA, ringB, ringC);
const APEX_PARTS = [
  { sp: apexGlow1, sx: 2.7, sy: 2.7, o: 0.22 },
  { sp: apexGlow2, sx: 1.1, sy: 1.1, o: 0.45 },
  { sp: apexGlow3, sx: 0.45, sy: 0.45, o: 0.95 },
  { sp: apexFlareV, sx: 0.45, sy: 4.4, o: 0.13 },
  { sp: apexFlareH, sx: 3.6, sy: 0.34, o: 0.12 }
];
const ORBIT_LINES = [
  { line: ringA, o: 0.95 },
  { line: ringB, o: 0.62 },
  { line: ringC, o: 0.45 }
];

/* ============================================================
   9. 飘尘
   ============================================================ */
const snowData = new Cloud();
const SNOW_N = 620;
for (let i = 0; i < SNOW_N; i++) {
  snowData.add(
    rand(-22, 22), rand(0, 24), rand(-22, 22),
    mixC([1.05, 1.05, 1.10], [0.90, 0.98, 1.15], R()),
    rand(0.11, 0.26), rand(0.45, 1.0), 0.5
  );
}
const snow = snowData.build(TEX_SOFT, 1, 'fade', { baseDelay: 0.3 });
scene.add(snow);
const snowPos = snow.geometry.getAttribute('position');
const snowSpeed = new Float32Array(SNOW_N);
const snowSway = new Float32Array(SNOW_N);
for (let i = 0; i < SNOW_N; i++) {
  snowSpeed[i] = rand(0.16, 0.55);
  snowSway[i] = rand(0.2, 1.0);
}

/* ============================================================
   9.5 入场道具：星轨环 / 光柱 / 中心核 / 冲击环
   ============================================================ */
const introRings = new THREE.Group();
introRings.position.y = 1.0;
scene.add(introRings);
const INTRO_RINGS = [];
const RING_STARS = [];
[
  { r: 5.2, rx: Math.PI / 2 - 0.52, rz: 0.22, o: 1.0, spin: 0.26, n: 13000, stars: 12,
    c0: [1.55, 1.40, 1.05], c1: [1.50, 0.96, 0.40] },
  { r: 4.0, rx: Math.PI / 2 + 0.42, rz: -0.48, o: 0.95, spin: -0.36, n: 11000, stars: 10,
    c0: [1.55, 1.44, 1.12], c1: [1.50, 1.02, 0.48] },
  { r: 6.2, rx: Math.PI / 2 - 0.16, rz: 0.70, o: 0.78, spin: 0.18, n: 11000, stars: 9,
    c0: [1.35, 1.46, 1.62], c1: [1.05, 1.00, 1.32] }
].forEach(cfg => {
  const c = new Cloud();
  for (let i = 0; i < cfg.n; i++) {
    const a = R() * Math.PI * 2;
    const rr = cfg.r + gauss() * cfg.r * 0.020;
    c.add(
      Math.cos(a) * rr, gauss() * 0.04, Math.sin(a) * rr,
      mixC(cfg.c0, cfg.c1, Math.pow(R(), 1.3)), rand(0.13, 0.36), rand(0.35, 0.9), 0.1
    );
  }
  const pts = c.build(TEX_SOFT, 1, 'fade', { free: true });
  pts.rotation.x = cfg.rx;
  pts.rotation.z = cfg.rz;
  pts.material.uniforms.uFade.value = 0;
  pts.frustumCulled = false;
  /* 环上嵌着的十字星芒 */
  for (let k = 0; k < cfg.stars; k++) {
    const a = R() * Math.PI * 2;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TEX_STAR, color: k % 3 === 0 ? 0xfff4dc : 0xffd98a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
    }));
    sp.position.set(Math.cos(a) * cfg.r, 0, Math.sin(a) * cfg.r);
    const size = rand(0.9, 2.0);
    sp.scale.set(size, size, 1);
    pts.add(sp);
    RING_STARS.push({ sp, size, phase: R() * 6.283, speed: rand(1.6, 3.4) });
  }
  INTRO_RINGS.push({ obj: pts, base: cfg.o, spin: cfg.spin });
  introRings.add(pts);
});

/* 中心星核 */
const introCluster = (() => {
  const c = new Cloud();
  for (let i = 0; i < 1000; i++) {
    const rr = Math.abs(gauss()) * 0.62;
    const th = R() * Math.PI * 2;
    const ph = Math.acos(2 * R() - 1);
    c.add(
      Math.sin(ph) * Math.cos(th) * rr, Math.cos(ph) * rr, Math.sin(ph) * Math.sin(th) * rr,
      mixC(C_WHITE, C_GOLD, R() * 0.8), rand(0.18, 0.5), rand(0.5, 1.0), 0.1
    );
  }
  const p = c.build(TEX_STAR, 1, 'fade', { free: true });
  p.material.uniforms.uFade.value = 0;
  p.position.y = 1.0;
  return p;
})();
scene.add(introCluster);

const beam = mkSprite(0xffe6b8, 0.55, 16, 0);
beam.position.set(0, 5.4, 0);
scene.add(beam);

const introCore = mkSprite(0xffe9c2, 1.7, 1.7, 0);
introCore.position.set(0, 1.0, 0);
scene.add(introCore);

/* 光柱横向星芒（镜头光晕） */
const beamH = mkSprite(0xfff2d8, 9.0, 0.16, 0);
beamH.position.set(0, 1.0, 0);
scene.add(beamH);

/* 金色幼树：喷发前在光池中心先拔起一棵金色树苗 */
const sprout = (() => {
  const c = new Cloud();
  const H = 2.25, RB = 0.82;
  for (let b = 0; b < 6; b++) {
    const th0 = b / 6 * Math.PI * 2;
    for (let i = 0; i < 520; i++) {
      const u = i / 520;
      const th = th0 + u * Math.PI * 2 * 1.25;
      const r = RB * (1 - u) * (0.92 + 0.1 * Math.sin(th * 5));
      c.add(Math.cos(th) * r, 0.05 + u * H, Math.sin(th) * r,
        mixC([1.55, 1.18, 0.52], [1.62, 1.42, 0.92], R()), rand(0.16, 0.34), rand(0.4, 0.9), u * 0.5);
    }
  }
  for (let i = 0; i < 5200; i++) {
    const u = Math.pow(R(), 0.85);
    const r = RB * (1 - u) * (0.25 + 0.78 * Math.sqrt(R()));
    const th = R() * Math.PI * 2;
    c.add(Math.cos(th) * r, 0.05 + u * H + (R() - 0.5) * 0.05, Math.sin(th) * r,
      scaleC(mixC(C_GOLD, [1.55, 1.45, 0.95], R() * 0.6), rand(0.55, 1.0)), rand(0.12, 0.3), rand(0.4, 0.95), u * 0.55);
  }
  const p = c.build(TEX_SOFT, 1, 'rise', { gather: U.uSprout });
  return p;
})();
scene.add(sprout);

/* 开场地面的同心光环（星湖涟漪） */
const lakeRings = new THREE.Group();
scene.add(lakeRings);
const LAKE_RINGS = [];
[
  { r: 1.9, w: 0.10, n: 2600, c: [1.9, 1.85, 1.55], d: 0.0 },
  { r: 2.9, w: 0.13, n: 3000, c: [1.75, 1.45, 0.85], d: 0.10 },
  { r: 4.1, w: 0.17, n: 3200, c: [1.65, 1.25, 0.62], d: 0.20 },
  { r: 5.6, w: 0.22, n: 3400, c: [1.50, 1.08, 0.50], d: 0.30 },
  { r: 7.4, w: 0.28, n: 3200, c: [1.30, 0.90, 0.40], d: 0.40 }
].forEach(cfg => {
  const c = new Cloud();
  for (let i = 0; i < cfg.n; i++) {
    const a = R() * Math.PI * 2;
    const rr = cfg.r + gauss() * cfg.w;
    c.add(Math.cos(a) * rr, 0.02 + (R() - 0.5) * 0.05, Math.sin(a) * rr,
      scaleC(cfg.c, rand(0.55, 1.0)), rand(0.13, 0.34), rand(0.35, 0.9), 0.3);
  }
  const pts = c.build(TEX_SOFT, 1, 'fade', { free: true });
  pts.material.uniforms.uFade.value = 0;
  pts.frustumCulled = false;
  LAKE_RINGS.push({ obj: pts, delay: cfg.d, base: 0.95 });
  lakeRings.add(pts);
});

const shockData = new Cloud();
for (let i = 0; i < 9000; i++) {
  const th = R() * Math.PI * 2;
  const rr = 1 + (R() - 0.5) * 0.12;
  shockData.add(
    Math.cos(th) * rr, (R() - 0.5) * 0.08, Math.sin(th) * rr,
    mixC(C_WHITE, C_GOLD, R()), rand(0.24, 0.55), rand(0.45, 1.0), 0.1
  );
}
const shock = shockData.build(TEX_STAR, 1, 'fade', { free: true });
shock.material.uniforms.uFade.value = 0;
shock.visible = false;
shock.position.y = 0.05;
scene.add(shock);

/* ============================================================
   9.52 喷发漩涡：从光池喷起的抛物线粒子喷泉 + 彩色星芒
   （独立于树体：先喷发旋绕，随树成形而淡出）
   ============================================================ */
const T_BURST = 2.62;
const BURST_VERT = /* glsl */`
uniform float uTime;
uniform float uPixelRatio;
uniform float uFade;
attribute vec3 aColor;
attribute float aSize;
attribute float aPhase;
attribute float aTwinkle;
attribute float aSeed;
attribute vec4 aJet;     // x=初始方位 y=初始半径 z=径向速度 w=上升初速
attribute float aDur;    // 寿命（秒）
attribute float aDelay;
attribute float aSwirl;  // 角速度
varying vec3 vColor;
varying float vAlpha;
void main(){
  float age = uTime - ${T_BURST.toFixed(2)} - aDelay;
  float tau = clamp(age / aDur, 0.0, 1.0);
  float tt = tau * aDur;
  float alive = step(0.0, age) * (1.0 - smoothstep(0.62, 1.0, tau));
  float g = 2.9 + aSeed * 1.3;
  float r = aJet.y + aJet.z * tt;
  float ang = aJet.x + aSwirl * tt * (1.0 - 0.22 * tau);
  float y = 0.2 + aJet.w * tt - 0.5 * g * tt * tt;
  y = max(y, 0.04 + 0.09 * r);
  vec3 p = vec3(cos(ang) * r, y, sin(ang) * r);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float twk = 0.62 + 0.38 * sin(uTime * (2.0 + aSeed * 5.0) + aPhase);
  twk = pow(max(twk, 0.0), 1.6);
  vColor = aColor * (1.0 + 0.45 * (1.0 - tau));
  vAlpha = alive * smoothstep(0.0, 0.05, tau) * mix(1.0, twk, aTwinkle) * uFade;
  gl_PointSize = aSize * uPixelRatio * (118.0 / max(-mv.z, 0.1));
  gl_Position = projectionMatrix * mv;
}`;
const BURST_FRAG = /* glsl */`
uniform sampler2D uMap;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec4 tex = texture2D(uMap, gl_PointCoord);
  if (tex.a < 0.004) discard;
  gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
}`;

const makeBurst = (map, count, kind) => {
  const col = new Float32Array(count * 3), size = new Float32Array(count);
  const ph = new Float32Array(count), tw = new Float32Array(count), sd = new Float32Array(count);
  const jet = new Float32Array(count * 4), dur = new Float32Array(count);
  const dly = new Float32Array(count), sw = new Float32Array(count);
  const JETS = 5;
  const jetPhase = 0.55;
  for (let i = 0; i < count; i++) {
    const star = kind === 'star';
    /* 72% 的粒子从 5 个喷口喷出 → 在空中拉成 5 条旋转的喷泉弧带；
       其余 28% 均匀散开成星雾 */
    let th0;
    if (R() < 0.72) {
      const j = Math.floor(R() * JETS);
      th0 = jetPhase + j * Math.PI * 2 / JETS + gauss() * 0.035;
    } else {
      th0 = R() * Math.PI * 2;
    }
    const r0 = Math.pow(R(), 1.5) * 0.95;
    const vR = star ? rand(1.6, 7.4) : 0.9 + 6.3 * Math.pow(R(), 0.9);
    const vU = (star ? rand(4.6, 8.2) : rand(4.2, 8.0)) - 0.34 * vR;
    jet[i * 4] = th0;
    jet[i * 4 + 1] = r0 + 0.12;
    jet[i * 4 + 2] = vR;
    jet[i * 4 + 3] = Math.max(vU, 1.6);
    dur[i] = star ? rand(1.5, 2.3) : rand(1.6, 2.5);
    dly[i] = Math.pow(R(), 1.8) * 0.28 + r0 * 0.04;
    sw[i] = (1.65 + 1.2 / (0.5 + r0)) * rand(0.94, 1.06);
    sd[i] = R();
    ph[i] = R() * 6.2832;
    if (star) {
      const c = R() < 0.25 ? mixC(C_WHITE, C_GOLD, R()) : scaleC(ACCENTS[Math.floor(R() * ACCENTS.length)], rand(1.35, 1.75));
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
      size[i] = rand(0.75, 1.85);
      tw[i] = rand(0.7, 1.0);
    } else {
      const p = R();
      let c;
      if (p < 0.64) c = scaleC(mixC(C_WHITE, [1.72, 1.62, 1.44], R()), rand(0.55, 1.05));
      else if (p < 0.80) c = scaleC(C_GOLD, rand(0.6, 1.05));
      else c = scaleC(ACCENTS[Math.floor(R() * ACCENTS.length)], rand(0.85, 1.25));
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
      size[i] = rand(0.12, 0.28);
      tw[i] = rand(0.3, 0.8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));
  g.setAttribute('aTwinkle', new THREE.Float32BufferAttribute(tw, 1));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1));
  g.setAttribute('aJet', new THREE.Float32BufferAttribute(jet, 4));
  g.setAttribute('aDur', new THREE.Float32BufferAttribute(dur, 1));
  g.setAttribute('aDelay', new THREE.Float32BufferAttribute(dly, 1));
  g.setAttribute('aSwirl', new THREE.Float32BufferAttribute(sw, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.uTime, uPixelRatio: U.uPixelRatio,
      uFade: { value: 1 }, uMap: { value: map }
    },
    vertexShader: BURST_VERT, fragmentShader: BURST_FRAG,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
};
const burstDust = makeBurst(TEX_SOFT, 16000, 'dust');
const burstStars = makeBurst(TEX_STAR, 220, 'star');
scene.add(burstDust, burstStars);

/* ============================================================
   9.6 入场时间轴
   ============================================================ */
const T_SPROUT_A = 1.80;
const T_SPROUT_B = 2.70;
const T_GATHER_A = 3.05;
const T_GATHER_B = 5.15;
const T_SHOCK = 2.66;
const T_APEX = 5.05;
const smoothstep01 = (a, b, t) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

const CAM_KEYS = [
  { t: 0.00, r: 9.60, y: 1.70, ty: 1.38, fov: 54, roll: 0.085 },
  { t: 0.75, r: 9.70, y: 1.45, ty: 1.30, fov: 53, roll: 0.070 },
  { t: 1.45, r: 10.6, y: 0.52, ty: 1.25, fov: 52, roll: 0.045 },
  { t: 2.45, r: 12.4, y: 0.60, ty: 1.95, fov: 50, roll: 0.020 },
  { t: 3.45, r: 13.8, y: 1.35, ty: 2.80, fov: 48, roll: 0.000 },
  { t: 5.60, r: 17.2, y: 8.30, ty: 4.00, fov: 42, roll: 0.000 },
  { t: 7.40, r: 17.4, y: 8.50, ty: 4.10, fov: 42, roll: 0.000 }
];
function cameraAt(t) {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1].t) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const k = clamp((t - a.t) / (b.t - a.t), 0, 1);
  const s = k * k * (3 - 2 * k);
  return {
    r: lerp(a.r, b.r, s), y: lerp(a.y, b.y, s), ty: lerp(a.ty, b.ty, s),
    fov: lerp(a.fov, b.fov, s), roll: lerp(a.roll, b.roll, s)
  };
}

/* ============================================================
   10. 泛光后期（自实现，零额外依赖）
   ============================================================ */
renderer.toneMapping = THREE.NoToneMapping;

const post = (() => {
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
  const quadScene = new THREE.Scene();
  quadScene.add(quad);

  const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

  const brightMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uThreshold: { value: 0.52 } },
    vertexShader: VS,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uThreshold;
      varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = max(max(c.r, c.g), c.b);
        float k = smoothstep(uThreshold, uThreshold + 0.30, l);
        gl_FragColor = vec4(c * k, 1.0);
      }`,
    depthTest: false, depthWrite: false
  });

  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2() } },
    vertexShader: VS,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uDir;
      varying vec2 vUv;
      void main(){
        vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227027;
        s += texture2D(tDiffuse, vUv + uDir * 1.3846).rgb * 0.194595;
        s += texture2D(tDiffuse, vUv - uDir * 1.3846).rgb * 0.194595;
        s += texture2D(tDiffuse, vUv + uDir * 3.2308).rgb * 0.121622;
        s += texture2D(tDiffuse, vUv - uDir * 3.2308).rgb * 0.121622;
        s += texture2D(tDiffuse, vUv + uDir * 5.1765).rgb * 0.054054;
        s += texture2D(tDiffuse, vUv - uDir * 5.1765).rgb * 0.054054;
        s += texture2D(tDiffuse, vUv + uDir * 7.0769).rgb * 0.016216;
        s += texture2D(tDiffuse, vUv - uDir * 7.0769).rgb * 0.016216;
        gl_FragColor = vec4(s, 1.0);
      }`,
    depthTest: false, depthWrite: false
  });

  const compMat = new THREE.ShaderMaterial({
    uniforms: {
      tBase: { value: null }, tB1: { value: null }, tB2: { value: null },
      uStrength: { value: 1.05 }
    },
    vertexShader: VS,
    fragmentShader: `
      uniform sampler2D tBase; uniform sampler2D tB1; uniform sampler2D tB2;
      uniform float uStrength;
      varying vec2 vUv;
      void main(){
        vec3 base = texture2D(tBase, vUv).rgb;
        vec3 bloom = texture2D(tB1, vUv).rgb * 0.60 + texture2D(tB2, vUv).rgb * 1.00;
        vec3 c = base + bloom * uStrength;
        c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
        c = clamp(c, 0.0, 1.0);
        gl_FragColor = vec4(pow(c, vec3(0.4545)), 1.0);
      }`,
    depthTest: false, depthWrite: false
  });

  const rtBase = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: true });
  const rtA1 = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const rtB1 = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const rtA2 = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const rtB2 = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });

  const blit = (mat, target) => {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCam);
  };
  const blurPass = (srcTex, dst, dx, dy) => {
    blurMat.uniforms.tDiffuse.value = srcTex;
    blurMat.uniforms.uDir.value.set(dx, dy);
    blit(blurMat, dst);
  };

  function setSize(w, h) {
    const dpr = renderer.getPixelRatio();
    rtBase.setSize(Math.max(2, Math.round(w * dpr)), Math.max(2, Math.round(h * dpr)));
    const w1 = Math.max(2, Math.round(w * dpr / 4)), h1 = Math.max(2, Math.round(h * dpr / 4));
    const w2 = Math.max(2, Math.round(w * dpr / 8)), h2 = Math.max(2, Math.round(h * dpr / 8));
    rtA1.setSize(w1, h1); rtB1.setSize(w1, h1);
    rtA2.setSize(w2, h2); rtB2.setSize(w2, h2);
  }

  function render() {
    renderer.setRenderTarget(rtBase);
    renderer.clear();
    renderer.render(scene, camera);

    brightMat.uniforms.tDiffuse.value = rtBase.texture;
    blit(brightMat, rtA1);

    // 近程泛光（1/4 分辨率两次分离模糊）
    blurPass(rtA1.texture, rtB1, 1.7 / rtA1.width, 0);
    blurPass(rtB1.texture, rtA1, 0, 1.7 / rtA1.height);
    blurPass(rtA1.texture, rtB1, 2.4 / rtA1.width, 0);
    blurPass(rtB1.texture, rtA1, 0, 2.4 / rtA1.height);

    // 远程光雾（1/8 分辨率）
    blurPass(rtA1.texture, rtB2, 2.2 / rtA2.width, 0);
    blurPass(rtB2.texture, rtA2, 0, 2.2 / rtA2.height);
    blurPass(rtA2.texture, rtB2, 3.0 / rtA2.width, 0);
    blurPass(rtB2.texture, rtA2, 0, 3.0 / rtA2.height);

    compMat.uniforms.tBase.value = rtBase.texture;
    compMat.uniforms.tB1.value = rtA1.texture;
    compMat.uniforms.tB2.value = rtA2.texture;
    blit(compMat, null);
  }

  return { render, setSize, brightMat };
})();

/* ============================================================
   11. 相机 / 交互
   ============================================================ */
const BASE_AZ = 0.46;
let userAz = 0;
let userAzVel = 0;      // 拖动惯性角速度（rad/s）
let dragAccum = 0;      // 本帧内累计拖动角位移
let lastInteract = -999; // 最近一次用户拖拽/缩放的真实时间
let dirAz = 0;          // 自动运镜累积的额外方位角
let zoom = 1;
let dragging = false;
let lastX = 0;

/* 光标位置（-1..1），用于镜头视差与星尘拖尾 */
let ptrX = 0, ptrY = 0, ptrOn = false;
let smX = 0, smY = 0;

canvas.addEventListener('pointerdown', e => {
  dragging = true;
  lastX = e.clientX;
  userAzVel = 0;
  dragAccum = 0;
  lastInteract = elapsed;
  canvas.setPointerCapture?.(e.pointerId);
});
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointercancel', () => { dragging = false; });
window.addEventListener('pointermove', e => {
  ptrX = (e.clientX / window.innerWidth) * 2 - 1;
  ptrY = -((e.clientY / window.innerHeight) * 2 - 1);
  ptrOn = true;
  if (dragging) {
    const dAz = -(e.clientX - lastX) * 0.0040;
    userAz += dAz;
    dragAccum += dAz;
    lastX = e.clientX;
    lastInteract = elapsed;
  }
});
canvas.addEventListener('touchmove', e => {
  if (!e.touches || !e.touches[0]) return;
  const tc = e.touches[0];
  ptrX = (tc.clientX / window.innerWidth) * 2 - 1;
  ptrY = -((tc.clientY / window.innerHeight) * 2 - 1);
  ptrOn = true;
}, { passive: true });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  zoom = clamp(zoom + e.deltaY * 0.00055, 0.7, 1.55);
  lastInteract = elapsed;
}, { passive: false });

const hint = document.getElementById('hint');
setTimeout(() => { if (hint) hint.style.opacity = '1'; }, 7200);
setTimeout(() => { if (hint) hint.style.opacity = '0'; }, 16500);

/* ============================================================
   11.5 光标星尘拖尾 + 光标星芒 + 点击星屑（相机空间）
   ============================================================ */
scene.add(camera);
const cursorRig = new THREE.Group();
camera.add(cursorRig);

const TR_VERT = /* glsl */`
uniform float uPixelRatio;
uniform float uTime;
uniform float uFade;
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;
attribute float aPhase;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float tw = 0.62 + 0.38 * sin(uTime * 6.5 + aPhase);
  vColor = aColor;
  vAlpha = aAlpha * max(tw, 0.0) * uFade;
  gl_PointSize = aSize * uPixelRatio * (112.0 / max(-mv.z, 0.1));
  gl_Position = projectionMatrix * mv;
}`;
const TR_FRAG = /* glsl */`
uniform sampler2D uMap;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec4 tex = texture2D(uMap, gl_PointCoord);
  if (tex.a < 0.004) discard;
  gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
}`;

const TR_DEPTH = 5.0;
const TR_NODES = 46, TR_PER = 4;
const TR_COUNT = TR_NODES * TR_PER;
const trPos = new Float32Array(TR_COUNT * 3);
const trCol = new Float32Array(TR_COUNT * 3);
const trSize = new Float32Array(TR_COUNT);
const trAlpha = new Float32Array(TR_COUNT);
const trPhase = new Float32Array(TR_COUNT);
const trJit = [];
const TR_COLORS = [[1.55, 1.42, 1.05], [1.62, 1.25, 0.70], [1.50, 1.52, 1.70], [1.55, 0.92, 1.38], [0.82, 1.38, 1.62], [1.55, 1.48, 0.85]];
for (let i = 0; i < TR_NODES; i++) {
  for (let k = 0; k < TR_PER; k++) {
    const idx = i * TR_PER + k;
    const c = TR_COLORS[(i + k) % TR_COLORS.length];
    trCol[idx * 3] = c[0]; trCol[idx * 3 + 1] = c[1]; trCol[idx * 3 + 2] = c[2];
    trSize[idx] = k === 0 ? rand(0.55, 0.86) : k === 1 ? rand(0.32, 0.50) : k === 2 ? rand(0.20, 0.34) : rand(0.14, 0.26);
    trPhase[idx] = R() * 6.2832;
    trJit.push({ a: R() * 6.2832, r: k === 0 ? 0 : k === 1 ? rand(0.02, 0.10) : rand(0.05, 0.22), w: rand(2.0, 5.0) });
  }
}
const trGeo = new THREE.BufferGeometry();
