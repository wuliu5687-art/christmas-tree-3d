trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3));
trGeo.setAttribute('aColor', new THREE.BufferAttribute(trCol, 3));
trGeo.setAttribute('aSize', new THREE.BufferAttribute(trSize, 1));
trGeo.setAttribute('aAlpha', new THREE.BufferAttribute(trAlpha, 1));
trGeo.setAttribute('aPhase', new THREE.BufferAttribute(trPhase, 1));
const trailMat = new THREE.ShaderMaterial({
  uniforms: { uPixelRatio: U.uPixelRatio, uTime: U.uTime, uFade: { value: 0 }, uMap: { value: TEX_STAR } },
  vertexShader: TR_VERT, fragmentShader: TR_FRAG,
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
});
const trailPts = new THREE.Points(trGeo, trailMat);
trailPts.frustumCulled = false;
trailPts.visible = false; // 鼠标跟随光效已关闭

const trNodeX = new Float32Array(TR_NODES);
const trNodeY = new Float32Array(TR_NODES);
let trHeadX = 0, trHeadY = 0;

/* 光标处的十字星芒 */
const cursorStarMat = new THREE.SpriteMaterial({
  map: TEX_STAR, color: 0xfff0cf, transparent: true, opacity: 0,
  blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
});
const cursorStar = new THREE.Sprite(cursorStarMat);
cursorStar.visible = false;

/* 点击星屑 */
const CLK_N = 96;
const clkPos = new Float32Array(CLK_N * 3);
const clkCol = new Float32Array(CLK_N * 3);
const clkSize = new Float32Array(CLK_N);
const clkAlpha = new Float32Array(CLK_N);
const clkPhase = new Float32Array(CLK_N);
const clkDir = new Float32Array(CLK_N * 2);
const clkSpd = new Float32Array(CLK_N);
for (let i = 0; i < CLK_N; i++) {
  const c = R() < 0.5 ? [1.6, 1.45, 1.1] : TR_COLORS[Math.floor(R() * TR_COLORS.length)];
  clkCol[i * 3] = c[0] * 1.1; clkCol[i * 3 + 1] = c[1] * 1.1; clkCol[i * 3 + 2] = c[2] * 1.1;
  clkSize[i] = rand(0.25, 0.75);
  clkPhase[i] = R() * 6.2832;
  const a = R() * Math.PI * 2;
  clkDir[i * 2] = Math.cos(a); clkDir[i * 2 + 1] = Math.sin(a);
  clkSpd[i] = rand(0.25, 1.5) * (R() < 0.2 ? 1.6 : 1);
}
const clkGeo = new THREE.BufferGeometry();
clkGeo.setAttribute('position', new THREE.BufferAttribute(clkPos, 3));
clkGeo.setAttribute('aColor', new THREE.BufferAttribute(clkCol, 3));
clkGeo.setAttribute('aSize', new THREE.BufferAttribute(clkSize, 1));
clkGeo.setAttribute('aAlpha', new THREE.BufferAttribute(clkAlpha, 1));
clkGeo.setAttribute('aPhase', new THREE.BufferAttribute(clkPhase, 1));
const clkMat = new THREE.ShaderMaterial({
  uniforms: { uPixelRatio: U.uPixelRatio, uTime: U.uTime, uFade: { value: 1 }, uMap: { value: TEX_STAR } },
  vertexShader: TR_VERT, fragmentShader: TR_FRAG,
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
});
const clkPts = new THREE.Points(clkGeo, clkMat);
clkPts.frustumCulled = false;
clkPts.visible = false;
let clkLife = 1, clkBaseX = 0, clkBaseY = 0;

/* ============================================================
   11.6 流星（相机空间背景，开场后周期性划过）
   ============================================================ */
const MET_COUNT = 4, MET_TAIL = 34, MET_DEPTH = 32;
const metPos = new Float32Array(MET_COUNT * MET_TAIL * 3);
const metCol = new Float32Array(MET_COUNT * MET_TAIL * 3);
const metSize = new Float32Array(MET_COUNT * MET_TAIL);
const metAlpha = new Float32Array(MET_COUNT * MET_TAIL);
const metPhase = new Float32Array(MET_COUNT * MET_TAIL);
const meteors = [];
for (let m = 0; m < MET_COUNT; m++) {
  const base = R() < 0.6 ? [1.55, 1.62, 1.85] : [1.6, 1.45, 1.1];
  for (let j = 0; j < MET_TAIL; j++) {
    const idx = m * MET_TAIL + j;
    metCol[idx * 3] = base[0]; metCol[idx * 3 + 1] = base[1]; metCol[idx * 3 + 2] = base[2];
    const q = j / (MET_TAIL - 1);
    metSize[idx] = rand(2.3, 2.9) * (1 - q * 0.45);
    metPhase[idx] = R() * 6.2832;
    metPos[idx * 3 + 2] = -MET_DEPTH;
  }
  meteors.push({ on: false, t0: 0, dur: 1, x0: 0, y0: 0, tx: 0, ty: 0, len: 1 });
}
const metGeo = new THREE.BufferGeometry();
metGeo.setAttribute('position', new THREE.BufferAttribute(metPos, 3));
metGeo.setAttribute('aColor', new THREE.BufferAttribute(metCol, 3));
metGeo.setAttribute('aSize', new THREE.BufferAttribute(metSize, 1));
metGeo.setAttribute('aAlpha', new THREE.BufferAttribute(metAlpha, 1));
metGeo.setAttribute('aPhase', new THREE.BufferAttribute(metPhase, 1));
const metMat = new THREE.ShaderMaterial({
  uniforms: { uPixelRatio: U.uPixelRatio, uTime: U.uTime, uFade: { value: 1 }, uMap: { value: TEX_STAR } },
  vertexShader: TR_VERT, fragmentShader: TR_FRAG,
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
});
const metPts = new THREE.Points(metGeo, metMat);
metPts.frustumCulled = false;
cursorRig.add(metPts);
let nextMetT = 3.4;

/* ============================================================
   11.7 树上照片挂饰（DOM 叠加 + 3D 锚点投影 + 开合动效）
   ============================================================ */
const PHOTO_HOST = 'https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/';
const DEFAULT_PHOTOS = [
  { src: PHOTO_HOST + 'EYuBbSiLoortgQxK5kucgtv1npe', cap: '雪夜木屋', sub: 'SNOWY NIGHT' },
  { src: PHOTO_HOST + 'WmU2b2EyEoEjYXx1xG0cqGMonOd', cap: '烛光晚餐', sub: 'CANDLE LIGHT' },
  { src: PHOTO_HOST + 'TRVib5FTwosoUoxsQDccKMn3nn2', cap: '热可可与姜饼人', sub: 'WARM COCOA' },
  { src: PHOTO_HOST + 'Qz1LbHOWroaJ3xxtc6dcV9IRn5g', cap: '雪松晨光', sub: 'WINTER SUNRISE' },
  { src: PHOTO_HOST + 'QHoYbC166orkG1xZZchc2uN3n5g', cap: '金色圣诞球', sub: 'GOLDEN ORNAMENT' },
  { src: PHOTO_HOST + 'WjUDbQqPCoYuv7x5RVEcGEw5npg', cap: '壁炉与圣诞袜', sub: 'FIREPLACE' },
  { src: PHOTO_HOST + 'T4DFbeuVYooe9KxAQ82caucfnRc', cap: '圣诞街灯', sub: 'STREET LIGHTS' },
  { src: PHOTO_HOST + 'W3ZYbiMsnokwdVxaj3cc3xLSnKe', cap: '树下礼物', sub: 'GIFTS' }
];
const PHOTO_KEY = 'xmas_my_photos_v1';
const photoLayer = document.getElementById('photoLayer');
const photoBtn = document.getElementById('photoBtn');
const photoInput = document.getElementById('photoInput');
const photoView = document.getElementById('photoView');
const pvCard = document.getElementById('pvCard');
const pvImg = document.getElementById('pvImg');
const pvCap = document.getElementById('pvCap');
const pvSub = document.getElementById('pvSub');
const pvRing = document.getElementById('pvRing');
const pvClose = document.getElementById('pvClose');
const pvFlash = document.getElementById('pvFlash');

const ORN_BASE_W = 110;
const ORN_LAYOUT = [];
const U_A = [0.22, 0.34, 0.47, 0.60, 0.72, 0.28, 0.41, 0.54];
const U_B = [0.30, 0.56, 0.68, 0.38, 0.63, 0.48];
for (let j = 0; j < 8; j++) ORN_LAYOUT.push({ u: U_A[j], th: j * Math.PI / 4 + 0.35, slot: j });
for (let j = 0; j < 6; j++) ORN_LAYOUT.push({ u: U_B[j], th: j * Math.PI / 4 + 0.35 + Math.PI + (j - 2.5) * 0.12, slot: j });
const ORN_N = ORN_LAYOUT.length;
const ORNS = [];
for (let i = 0; i < ORN_N; i++) {
  // 两圈交错：A 圈 8 张均布四周，B 圈 6 张挂在背面错层，镜头环绕时各角度都有照片且不重复相邻
  const u = ORN_LAYOUT[i].u;
  const th = ORN_LAYOUT[i].th;
  const r = coneR(u) * 1.02 + 0.30;
  const el = document.createElement('div');
  el.className = 'orn';
  el.innerHTML = '<i class="thread"></i><div class="frame"><img alt="" draggable="false"><span class="shine"></span></div><i class="gem"></i>';
  photoLayer.appendChild(el);
  const o = {
    el, img: el.querySelector('img'), photo: null, slot: ORN_LAYOUT[i].slot,
    pos: new THREE.Vector3(Math.cos(th) * r, u * TREE_H + 0.16, Math.sin(th) * r),
    nx: Math.cos(th), nz: Math.sin(th),
    ph: i * 1.71 + 0.4, sx: null, sy: null, vis: 0
  };
  el.addEventListener('click', e => { e.stopPropagation(); openPhoto(o); });
  ORNS.push(o);
}
const ornV = new THREE.Vector3();
function applyPhotos(list) {
  ORNS.forEach(o => {
    const p = list[o.slot % list.length];
    o.photo = p;
    if (o.img.getAttribute('src') !== p.src) o.img.src = p.src;
    o.img.alt = p.cap;
  });
}
applyPhotos(DEFAULT_PHOTOS);
(function restorePhotos() {
  try {
    const raw = localStorage.getItem(PHOTO_KEY);
    if (!raw) return;
    const arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.length) {
      applyPhotos(arr);
      photoBtn.textContent = '＋ 更换我的照片';
    }
  } catch (e) {}
})();

function shrinkPhoto(file, maxSide = 820) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, maxSide / Math.max(im.naturalWidth, im.naturalHeight));
      const cw = Math.max(1, Math.round(im.naturalWidth * k)), ch = Math.max(1, Math.round(im.naturalHeight * k));
      const cv = document.createElement('canvas');
      cv.width = cw; cv.height = ch;
      cv.getContext('2d').drawImage(im, 0, 0, cw, ch);
      URL.revokeObjectURL(url);
      try { resolve(cv.toDataURL('image/jpeg', 0.82)); } catch (err) { reject(err); }
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('load fail')); };
    im.src = url;
  });
}
photoBtn.addEventListener('click', () => photoInput.click());
photoInput.addEventListener('change', async () => {
  const files = Array.from(photoInput.files || []).slice(0, ORN_N);
  if (!files.length) return;
  const out = [];
  for (const f of files) {
    try {
      const src = await shrinkPhoto(f);
      const n = String(out.length + 1).padStart(2, '0');
      out.push({ src, cap: '我的回忆 ' + n, sub: 'MEMORY ' + n });
    } catch (e) {}
  }
  photoInput.value = '';
  if (!out.length) return;
  applyPhotos(out);
  photoBtn.textContent = '＋ 更换我的照片';
  try { localStorage.setItem(PHOTO_KEY, JSON.stringify(out)); } catch (e) { /* 超出本地存储时仅本次生效 */ }
});

/* --- 开合动效 --- */
let photoOpen = false, closing = false, openOrn = null, pvAnim = null;
function pvDustBurst(cx, cy, n, radius) {
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i');
    const sz = rand(3, 9);
    d.style.cssText = 'position:absolute;left:0;top:0;border-radius:50%;pointer-events:none;background:radial-gradient(circle,#fff,#ffd98a 55%,rgba(255,200,110,0));box-shadow:0 0 8px rgba(255,220,150,.9);width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;';
    photoView.appendChild(d);
    const ang = R() * Math.PI * 2;
    const r0 = radius * rand(0.2, 0.55), r1 = radius * rand(1.1, 2.4);
    const ax = cx + Math.cos(ang) * r0, ay = cy + Math.sin(ang) * r0;
    const bx = cx + Math.cos(ang) * r1, by = cy + Math.sin(ang) * r1;
    const a = d.animate([
      { transform: `translate(${ax}px,${ay}px) scale(.2) rotate(0deg)`, opacity: 0 },
      { transform: `translate(${(ax + bx) / 2}px,${(ay + by) / 2 - radius * 0.22}px) scale(1.15) rotate(90deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${bx}px,${by}px) scale(.1) rotate(200deg)`, opacity: 0 }
    ], { duration: rand(720, 1200), easing: 'cubic-bezier(.15,.7,.3,1)' });
    a.onfinish = () => d.remove();
    a.oncancel = () => d.remove();
  }
}
/* ===== 照片开合：方案「星轨漩涡」 ===== */
const pvBeam = document.getElementById('pvBeam');
const pvFx = document.getElementById('pvFx');
const pvFxCtx = pvFx.getContext('2d');
let pvExtras = [];
function clearPvExtras() { pvExtras.forEach(a => { try { a.cancel(); } catch (e) {} }); pvExtras = []; }

let pvFxDpr = 1, pvFxW = 0, pvFxH = 0;
let pvFlight = null;
let pvTrailArc = [];
let pvStars = [];

function pvFxResize() {
  const w = window.innerWidth, h = window.innerHeight;
  pvFxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  pvFxW = w; pvFxH = h;
  pvFx.width = Math.round(w * pvFxDpr); pvFx.height = Math.round(h * pvFxDpr);
}
function pvBez(p0, p1, p2, u) {
  const v = 1 - u;
  return {
    x: v * v * p0.x + 2 * v * u * p1.x + u * u * p2.x,
    y: v * v * p0.y + 2 * v * u * p1.y + u * u * p2.y
  };
}
function pvCtrl(p0, p2, swirl) {
  const dx = p2.x - p0.x, dy = p2.y - p0.y;
  const d = Math.hypot(dx, dy) || 1;
  return {
    x: (p0.x + p2.x) / 2 + (-dy / d) * d * 0.34 * swirl,
    y: (p0.y + p2.y) / 2 + (dx / d) * d * 0.34 * swirl - d * 0.10
  };
}
function pvEmit(x, y, k) {
  for (let i = 0; i < 3; i++) {
    pvStars.push({
      x: x + rand(-9, 9), y: y + rand(-9, 9),
      vx: rand(-40, 40) * k, vy: rand(-40, 30) * k,
      life: 0, max: rand(0.45, 1.1), r: rand(1.5, 3.8),
      c: R() < 0.42 ? [255, 246, 222] : (R() < 0.68 ? [255, 210, 130] : [160, 212, 255])
    });
  }
}

function openPhoto(o) {
  if (photoOpen || closing || !o || !o.photo) return;
  const p = o.photo;
  photoView.style.display = 'block';
  photoView.classList.remove('closing', 'glide', 'capin');
  photoView.classList.add('show');
  photoView.setAttribute('aria-hidden', 'false');
  pvFxResize();
  pvImg.src = p.src; pvImg.alt = p.cap;
  pvCap.textContent = p.cap; pvSub.textContent = p.sub || 'MERRY CHRISTMAS';
  photoOpen = true; closing = false; openOrn = o;
  clearPvExtras();
  pvTrailArc.length = 0; pvStars.length = 0;
  const vw = window.innerWidth, vh = window.innerHeight;
  const rect = o.el.getBoundingClientRect();
  const halfW = pvCard.offsetWidth / 2, halfH = pvCard.offsetHeight / 2;
  const p0 = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  const p2 = { x: vw / 2, y: vh / 2 };
  const swirl = p0.x >= vw / 2 ? 1 : -1;
  const p1 = pvCtrl(p0, p2, swirl);
  const fromS = clamp(rect.width / pvCard.offsetWidth, 0.08, 0.6);
  pvCard.style.transform = 'translate(' + (p0.x - halfW) + 'px,' + (p0.y - halfH) + 'px) perspective(1300px) rotateY(' + (swirl * 128) + 'deg) rotateZ(' + (swirl * 26) + 'deg) scale(' + fromS + ')';
  pvCard.style.opacity = '0';
  pvFlight = { mode: 'open', t: 0, dur: 0.98, p0, p1, p2, halfW, halfH, swirl, s0: fromS, s1: 1, ry0: swirl * 128, ry1: 0, rz0: swirl * 26, rz1: 0 };
  /* 挂饰被“抽走”的一下轻颤 */
  const fr = o.el.querySelector('.frame');
  if (fr) fr.animate([
    { transform: 'scale(1) rotate(0deg)' },
    { transform: 'scale(.84) rotate(' + (swirl * 9) + 'deg)', offset: 0.35 },
    { transform: 'scale(1.1) rotate(' + (-swirl * 4) + 'deg)', offset: 0.65 },
    { transform: 'scale(.94) rotate(0deg)', offset: 0.85 },
    { transform: 'scale(1) rotate(0deg)' }
  ], { duration: 520, easing: 'ease-out' });
  sfxWhoosh(true, 0.7, 0.30);
  sfxChime(1568, 0.22, 0.55);
}

function closePhoto() {
  if (!photoOpen || closing) return;
  closing = true;
  photoView.classList.add('closing');
  photoView.classList.remove('glide', 'capin');
  const vw = window.innerWidth, vh = window.innerHeight;
  const o = openOrn;
  const r = pvCard.getBoundingClientRect();
  const p0 = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  let p2 = { x: vw / 2, y: vh * 0.7 }, toS = 0.14;
  if (o) {
    const rect = o.el.getBoundingClientRect();
    if (o.vis > 0.25 && rect.width > 1) {
      p2 = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      toS = clamp(rect.width / pvCard.offsetWidth, 0.06, 0.6);
    }
  }
  const swirl = p0.x >= vw / 2 ? 1 : -1;
  const p1 = pvCtrl(p0, p2, swirl);
  const halfW = pvCard.offsetWidth / 2, halfH = pvCard.offsetHeight / 2;
  const s0 = r.width / pvCard.offsetWidth || 1;
  pvFlight = { mode: 'close', t: 0, dur: 0.66, p0, p1, p2, halfW, halfH, swirl, s0, s1: toS, ry0: 0, ry1: -swirl * 132, rz0: 0, rz1: swirl * 22 };
  pvRing.animate([
    { opacity: 0.85, transform: 'translate(-50%,-50%) scale(1.04)', borderWidth: '2px' },
    { opacity: 0, transform: 'translate(-50%,-50%) scale(.42)', borderWidth: '3px' }
  ], { duration: 560, easing: 'cubic-bezier(.5,0,.9,.4)' });
  pvFlash.animate([{ opacity: 0 }, { opacity: 0.5, offset: 0.25 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
  sfxWhoosh(false, 0.58, 0.26);
}

function pvHide() {
  closing = false; photoOpen = false; openOrn = null; pvFlight = null;
  photoView.classList.remove('show', 'closing', 'glide', 'capin');
  photoView.setAttribute('aria-hidden', 'true');
  photoView.style.display = 'none';
  pvCard.style.opacity = '0';
  pvTrailArc.length = 0; pvStars.length = 0;
  pvFxCtx.setTransform(1, 0, 0, 1, 0, 0);
  pvFxCtx.clearRect(0, 0, pvFx.width, pvFx.height);
}

function pvUpdateFlight(dt) {
  if (!pvFlight) return;
  const f = pvFlight;
  f.t += dt;
  const tt = clamp(f.t / f.dur, 0, 1);
  const u = f.mode === 'open' ? 1 - Math.pow(1 - tt, 3.4) : Math.pow(tt, 2.3);
  const pos = pvBez(f.p0, f.p1, f.p2, u);
  const e = f.mode === 'open' ? u : tt;
  const ry = f.ry0 + (f.ry1 - f.ry0) * e;
  const rz = f.rz0 + (f.rz1 - f.rz0) * e + Math.sin(tt * Math.PI) * f.swirl * 8;
  const rx = Math.sin(tt * Math.PI) * 9 * f.swirl;
  const s = f.s0 + (f.s1 - f.s0) * e;
  let settle = 1;
  if (f.mode === 'open' && tt > 0.74) settle = 1 + 0.075 * Math.sin(Math.PI * (tt - 0.74) / 0.26);
  const op = f.mode === 'open' ? Math.min(1, tt * 7) : 1 - smoothstep01(0.7, 1, tt);
  const now = performance.now();
  pvTrailArc.push({ x: pos.x, y: pos.y, t: now });
  if (pvTrailArc.length > 70) pvTrailArc.shift();
  pvEmit(pos.x, pos.y, f.mode === 'open' ? 1 : 0.55);
  pvCard.style.transform = 'translate(' + (pos.x - f.halfW).toFixed(1) + 'px,' + (pos.y - f.halfH).toFixed(1) + 'px) perspective(1300px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) rotateZ(' + rz.toFixed(2) + 'deg) scale(' + (s * settle).toFixed(4) + ')';
  pvCard.style.opacity = op.toFixed(3);
  if (tt >= 1) {
    pvFlight = null;
    if (f.mode === 'open') {
      pvCard.style.transform = 'translate(' + (f.p2.x - f.halfW) + 'px,' + (f.p2.y - f.halfH) + 'px)';
      pvCard.style.opacity = '1';
      photoView.classList.add('glide', 'capin');
      pvRing.animate([
        { opacity: 0.95, transform: 'translate(-50%,-50%) scale(.5)', borderWidth: '3px' },
        { opacity: 0, transform: 'translate(-50%,-50%) scale(1.36)', borderWidth: '0.5px' }
      ], { duration: 820, easing: 'cubic-bezier(.2,.7,.2,1)' });
      pvFlash.animate([{ opacity: 0.8 }, { opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
      pvDustBurst(f.p2.x, f.p2.y, 34, 170);
      pvImg.animate([
        { transform: 'scale(1.3) rotate(1.5deg)' },
        { transform: 'scale(1) rotate(0deg)' }
      ], { duration: 1500, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    } else {
      const o = openOrn;
      if (o) {
        const fr = o.el.querySelector('.frame');
        if (fr) pvExtras.push(fr.animate([
          { transform: 'rotate(0deg) scale(1)' },
          { transform: 'rotate(' + (-f.swirl * 16) + 'deg) scale(1.16)', offset: 0.3 },
          { transform: 'rotate(' + (f.swirl * 9) + 'deg) scale(.96)', offset: 0.62 },
          { transform: 'rotate(' + (-f.swirl * 3) + 'deg) scale(1.03)', offset: 0.82 },
          { transform: 'rotate(0deg) scale(1)' }
        ], { duration: 640, easing: 'cubic-bezier(.3,.1,.3,1)' }));
      }
      pvDustBurst(f.p2.x, f.p2.y, 18, 90);
      pvHide();
    }
  }
}

function pvDrawFx(dt) {
  const ctx = pvFxCtx;
  const now = performance.now();
  while (pvTrailArc.length && now - pvTrailArc[0].t > 780) pvTrailArc.shift();
  ctx.setTransform(pvFxDpr, 0, 0, pvFxDpr, 0, 0);
  ctx.clearRect(0, 0, pvFxW, pvFxH);
  ctx.globalCompositeOperation = 'lighter';
  /* 星轨弧线：三层由宽到窄叠加，越旧越淡 */
  if (pvTrailArc.length > 2) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const n = pvTrailArc.length;
    const seg = (a, b) => {
      ctx.beginPath();
      ctx.moveTo(pvTrailArc[a].x, pvTrailArc[a].y);
      for (let i = a + 1; i < b; i++) ctx.lineTo(pvTrailArc[i].x, pvTrailArc[i].y);
      ctx.stroke();
    };
    const mid = Math.floor(n * 0.45);
    ctx.shadowColor = 'rgba(255,204,120,0.95)';
    /* 外晕 */
    ctx.strokeStyle = 'rgba(255,190,96,0.22)'; ctx.lineWidth = 18; ctx.shadowBlur = 34;
    seg(Math.floor(n * 0.18), n);
    /* 中轨 */
    ctx.strokeStyle = 'rgba(255,226,168,0.5)'; ctx.lineWidth = 6; ctx.shadowBlur = 20;
    seg(mid, n);
    /* 亮芯 */
    ctx.strokeStyle = 'rgba(255,248,230,0.95)'; ctx.lineWidth = 2.2; ctx.shadowBlur = 12;
    seg(Math.floor(n * 0.62), n);
    ctx.shadowBlur = 0;
  }
  /* 星尘粒子 */
  for (let i = pvStars.length - 1; i >= 0; i--) {
    const p = pvStars[i];
    p.life += dt;
    if (p.life >= p.max) { pvStars.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.pow(0.12, dt);
    p.vy = p.vy * Math.pow(0.12, dt) + 24 * dt;
    const k = p.life / p.max;
    const a = Math.sin(Math.min(1, k * 1.05) * Math.PI) * 0.95;
    const r = p.r * (0.55 + 0.75 * (1 - k)) * 2.3;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, 'rgba(255,252,240,' + a.toFixed(3) + ')');
    g.addColorStop(0.35, 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',' + (a * 0.85).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
pvClose.addEventListener('click', e => { e.stopPropagation(); closePhoto(); });
photoView.addEventListener('click', e => {
  if (e.target === photoView || e.target.classList.contains('pv-bg') || e.target.classList.contains('pv-halo')) closePhoto();
});
window.addEventListener('keydown', e => { if (e.key === 'Escape') closePhoto(); });

/* ============================================================
   11.8 圣诞祝福语 · 方案「鎏金书写」+ 写完后化星尘飘向树顶
   ============================================================ */
const blessEl = document.getElementById('bless');
const blessTxt = document.getElementById('blessTxt');
const blessLine = document.getElementById('blessLine');
const blessCv = document.getElementById('blessCv');
const blessCtx = blessCv.getContext('2d');
const blessDustCv = document.getElementById('blessDust');
const blessDustCtx = blessDustCv.getContext('2d');
const BLESS_TEXT = '愿星辉入梦 · 所愿皆成真';
const BLESS_AT = 6.3;
const BLESS_WRITE_DUR = 1.9;
const BLESS_HOLD_END = 4.45;     // 写完停留到此刻，随后文字化作星尘
const BLESS_DISSOLVE_DUR = 1.75; // 星尘飞向树顶的时长（含各自延迟）
const BLESS_LOOP_END = 8.45;     // 一轮结束，光笔重新书写
let blessStarted = false;
let blessLineAnim = null;
let blessCvW = 0, blessCvH = 0, blessCvDpr = 1, blessFs = 20;
let blessT = 0, blessDone = false;
let blessParticles = [];
let blessDustSpawned = false, blessDustT = 0, blessDustParts = [], blessDustArrived = false;
let blessDustW = 0, blessDustH = 0, blessDustDpr = 1;
let apexKick = 0;               // 星尘抵达树顶时的额外爆闪
const blessDustV = new THREE.Vector3();

function blessDustResize() {
  const w = window.innerWidth, h = window.innerHeight;
  blessDustDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  blessDustW = w; blessDustH = h;
  blessDustCv.width = Math.round(w * blessDustDpr);
  blessDustCv.height = Math.round(h * blessDustDpr);
}
blessDustResize();

function buildBlessCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const cssW = Math.max(300, Math.round(blessTxt.offsetWidth));
  const fs = parseFloat(getComputedStyle(blessTxt).fontSize) || 20;
  const cssH = Math.round(fs * 2.1);
  blessCvW = cssW; blessCvH = cssH; blessCvDpr = dpr; blessFs = fs;
  blessCv.width = Math.round(cssW * dpr); blessCv.height = Math.round(cssH * dpr);
  blessCv.style.width = cssW + 'px'; blessCv.style.height = cssH + 'px';
  blessCv.style.top = Math.round(blessTxt.offsetTop + (blessTxt.offsetHeight - cssH) / 2) + 'px';
}
function blessPenX(tt) {
  const a = clamp(tt / BLESS_WRITE_DUR, 0, 1);
  const e = a < 0.5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2;
  return e * (blessCvW + 10) - 5;
}

/* 从已写好的金字画布上采样像素，生成星尘粒子 */
function spawnBlessDust() {
  let data = null;
  try { data = blessCtx.getImageData(0, 0, blessCv.width, blessCv.height).data; } catch (e) { data = null; }
  const rect = blessCv.getBoundingClientRect();
  const pts = [];
  if (data) {
    const step = 3;
    for (let y = 0; y < blessCv.height; y += step) {
      for (let x = 0; x < blessCv.width; x += step) {
        const a = data[(y * blessCv.width + x) * 4 + 3];
        if (a > 110) pts.push([x / blessCvDpr, y / blessCvDpr]);
      }
    }
  }
  const N = 230;
  const parts = [];
  for (let i = 0; i < N; i++) {
    const p = pts.length ? pts[Math.floor(R() * pts.length)] : [rand(0, blessCvW), rand(0, blessCvH)];
    parts.push({
      sx: rect.left + p[0], sy: rect.top + p[1],
      delay: R() * 0.80, dur: rand(0.82, 1.22),
      swirl: (R() < 0.5 ? -1 : 1) * rand(0.45, 1.35),
      lift: rand(0.25, 0.70),
      size: rand(1.3, 3.2),
      c: R() < 0.5 ? [255, 246, 222] : (R() < 0.75 ? [255, 212, 136] : [255, 236, 196])
    });
  }
  blessDustParts = parts;
}

function drawBlessDust(tD, dt) {
  const ctx = blessDustCtx;
  ctx.setTransform(blessDustDpr, 0, 0, blessDustDpr, 0, 0);
  ctx.clearRect(0, 0, blessDustW, blessDustH);
  if (!blessDustParts.length) return;
  /* 树顶的实时屏幕坐标（镜头转动时星尘一路追着树顶飞） */
  blessDustV.set(0, TREE_H + 0.2, 0).project(camera);
  const tx = (blessDustV.x * 0.5 + 0.5) * blessDustW;
  const ty = (-blessDustV.y * 0.5 + 0.5) * blessDustH;
  ctx.globalCompositeOperation = 'lighter';
  let flying = 0, total = 0;
  for (const p of blessDustParts) {
    if (p.burst) continue;
    total++;
    const lt = tD - p.delay;
    if (lt <= 0) { flying++; continue; }
    const u = clamp(lt / p.dur, 0, 1);
    if (u >= 1) continue;
    flying++;
    /* 二次贝塞尔：起点 → 向上卷起的螺旋控制点 → 树顶 */
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const mx = (p.sx + tx) / 2 + p.swirl * 150 * Math.sin(Math.PI * Math.min(1, e * 1.1));
    const my = Math.min(p.sy, ty) - 24 - p.lift * 150;
    const v = 1 - e;
    const x = v * v * p.sx + 2 * v * e * mx + e * e * tx;
    const y = v * v * p.sy + 2 * v * e * my + e * e * ty;
    const alpha = Math.sin(Math.min(1, u * 1.1) * Math.PI) * 0.95;
    const r = p.size * (1.55 - 0.55 * u) * 2.2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,252,240,' + alpha.toFixed(3) + ')');
    g.addColorStop(0.4, 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',' + (alpha * 0.8).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }
  /* 全部抵达树顶：树顶爆闪 + 炸开一圈金色星屑 */
  if (total > 0 && flying <= Math.max(2, total * 0.035) && !blessDustArrived) {
    blessDustArrived = true;
    apexKick = Math.min(1.7, apexKick + 1.15);
    for (let i = 0; i < 52; i++) {
      const a = R() * Math.PI * 2, sp = rand(46, 200);
      blessDustParts.push({
        burst: true, x: tx, y: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 36,
        age: 0, life: rand(0.55, 1.15), size: rand(1.2, 2.9),
        c: R() < 0.5 ? [255, 246, 222] : (R() < 0.75 ? [255, 208, 126] : [170, 216, 255])
      });
    }
    sfxChime(1760, 0.42);
    sfxChime(2637, 0.22, 0.08);
  }
  /* 树顶炸开的星屑 */
  for (let i = blessDustParts.length - 1; i >= 0; i--) {
    const p = blessDustParts[i];
    if (!p.burst) continue;
    p.age += dt;
    if (p.age >= p.life) { blessDustParts.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.pow(0.22, dt);
    p.vy = p.vy * Math.pow(0.22, dt) + 34 * dt;
    const k = p.age / p.life;
    const alpha = Math.sin(Math.min(1, k * 1.05) * Math.PI) * 0.95;
    const r = p.size * 2.2 * (0.7 + 0.6 * (1 - k));
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, 'rgba(255,252,240,' + alpha.toFixed(3) + ')');
    g.addColorStop(0.4, 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',' + (alpha * 0.8).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawBless(dt) {
  blessT += dt;
  const ctx = blessCtx;
  ctx.setTransform(blessCvDpr, 0, 0, blessCvDpr, 0, 0);
  ctx.clearRect(0, 0, blessCvW, blessCvH);
  const dissolving = blessT >= BLESS_HOLD_END;
  if (dissolving && !blessDustSpawned) {
    blessDustSpawned = true; blessDustT = 0; blessDustArrived = false;
    spawnBlessDust();
    sfxChime(1174.7, 0.14);
  }
  if (!dissolving) {
    const penX = blessPenX(blessT);
    const font = '400 ' + blessFs + 'px "Noto Serif SC", "Songti SC", Georgia, serif';
    const cy = blessCvH / 2;
    /* 已写出的文字：鎏金渐变 + 光晕 */
    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.beginPath();
    ctx.rect(0, 0, Math.max(0, penX), blessCvH);
    ctx.clip();
    const grad = ctx.createLinearGradient(0, 0, blessCvW, 0);
    grad.addColorStop(0, '#ffe9b8'); grad.addColorStop(0.3, '#f4cc80'); grad.addColorStop(0.55, '#fff6dc'); grad.addColorStop(0.8, '#e6b25c'); grad.addColorStop(1, '#ffe8b6');
    ctx.shadowColor = 'rgba(255,196,110,0.95)';
    ctx.shadowBlur = 15 + 6 * Math.sin(blessT * 2.6);
    ctx.fillStyle = grad;
    ctx.fillText(BLESS_TEXT, blessCvW / 2, cy + 1);
    ctx.restore();
    /* 写完后：一道高光沿文字扫过 */
    if (blessT > BLESS_WRITE_DUR) {
      const sk = clamp((blessT - BLESS_WRITE_DUR - 0.1) / 1.15, 0, 1);
      if (sk > 0 && sk < 1) {
        const sx = -0.3 * blessCvW + sk * 1.6 * blessCvW;
        ctx.save();
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.beginPath();
        ctx.rect(0, 0, blessCvW, blessCvH);
        ctx.clip();
        const hg = ctx.createLinearGradient(sx - 80, 0, sx + 80, 0);
        hg.addColorStop(0, 'rgba(255,255,255,0)');
        hg.addColorStop(0.5, 'rgba(255,252,238,0.95)');
        hg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hg;
        ctx.fillText(BLESS_TEXT, blessCvW / 2, cy + 1);
        ctx.restore();
      }
    }
    /* 光笔：笔头强光 + 十字光刺 + 金屑 */
    if (penX >= -4 && penX <= blessCvW + 4) {
      const px = clamp(penX, 0, blessCvW);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(px, cy, 0, px, cy, blessFs * 1.6);
      g.addColorStop(0, 'rgba(255,255,250,1)');
      g.addColorStop(0.16, 'rgba(255,240,200,0.95)');
      g.addColorStop(0.42, 'rgba(255,196,100,0.42)');
      g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, cy, blessFs * 1.6, 0, 6.2832); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px - blessFs * 1.7, cy); ctx.lineTo(px + blessFs * 1.7, cy);
      ctx.strokeStyle = 'rgba(255,244,214,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px, cy - blessFs * 1.0); ctx.lineTo(px, cy + blessFs * 1.0);
      ctx.strokeStyle = 'rgba(255,244,214,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      if (blessT < BLESS_WRITE_DUR + 0.02) {
        for (let i = 0; i < 2; i++) {
          blessParticles.push({
            x: px + rand(-3, 3), y: cy + rand(-blessFs * 0.3, blessFs * 0.3),
            vx: rand(8, 64) * (R() < 0.5 ? -1 : 0.4), vy: rand(-72, -8),
            life: 0, max: rand(0.55, 1.25), r: rand(1.1, 3.0),
            c: R() < 0.45 ? [255, 250, 232] : [255, 208, 128]
          });
        }
      }
    }
  }
  /* 金屑粒子（书写时由笔头洒落） */
  ctx.globalCompositeOperation = 'lighter';
  for (let i = blessParticles.length - 1; i >= 0; i--) {
    const p = blessParticles[i];
    p.life += dt;
    if (p.life >= p.max) { blessParticles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 40 * dt; p.vx *= Math.pow(0.35, dt);
    const k = p.life / p.max;
    const a = Math.sin(Math.min(1, k * 1.1) * Math.PI);
    const r = p.r * 2.3;
    const g2 = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g2.addColorStop(0, 'rgba(255,252,240,' + a.toFixed(3) + ')');
    g2.addColorStop(0.4, 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',' + (a * 0.8).toFixed(3) + ')');
    g2.addColorStop(1, 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',0)');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  /* 写完：金线拉开 */
  if (!blessDone && blessT >= BLESS_WRITE_DUR) {
    blessDone = true;
    blessLineAnim = blessLine.animate([
      { transform: 'scaleX(0)', opacity: 0 },
      { opacity: 1, offset: 0.2 },
      { transform: 'scaleX(1)', opacity: 1 }
    ], { duration: 950, delay: 160, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
  }
  /* 文字化星尘飞向树顶 */
  if (blessDustSpawned) {
    blessDustT += dt;
    drawBlessDust(blessDustT, dt);
  }
  /* 一轮结束：重新用光笔写一遍 */
  if (blessT >= BLESS_LOOP_END) startBless();
}
function startBless() {
  blessStarted = true;
  blessT = 0; blessDone = false; blessParticles = [];
  blessDustSpawned = false; blessDustT = 0; blessDustParts = []; blessDustArrived = false;
  blessLineAnim?.cancel();
  blessDustCtx.setTransform(1, 0, 0, 1, 0, 0);
  blessDustCtx.clearRect(0, 0, blessDustCv.width, blessDustCv.height);
  blessEl.classList.add('on', 'calli');
  buildBlessCanvas();
  sfxShimmer(0.14);
}

/* ============================================================
   11.9 自动运镜关键帧 + 开场冲击波光环 / 径向速度线
   ============================================================ */
const DIR_T0 = 8.8, DIR_PER = 22.0;
const DIR_KEYS = [
  { u: 0.00, r: 17.4, y: 8.50, ty: 4.10, fov: 42, roll: 0.000, spd: 0.00 },
  { u: 0.08, r: 15.8, y: 7.90, ty: 4.20, fov: 43, roll: 0.012, spd: 0.30 },
  { u: 0.28, r: 12.6, y: 4.30, ty: 3.70, fov: 48, roll: 0.034, spd: 1.10 },
  { u: 0.46, r: 11.3, y: 1.00, ty: 2.85, fov: 53, roll: 0.050, spd: 0.60 },
  { u: 0.64, r: 12.6, y: 3.10, ty: 5.40, fov: 46, roll: 0.012, spd: 0.34 },
  { u: 0.82, r: 15.4, y: 11.4, ty: 8.20, fov: 40, roll: -0.016, spd: 0.16 },
  { u: 1.00, r: 17.4, y: 8.50, ty: 4.10, fov: 42, roll: 0.000, spd: 0.00 }
];
function dirAt(u) {
  u = clamp(u, 0, 1);
  let i = 0;
  while (i < DIR_KEYS.length - 2 && u > DIR_KEYS[i + 1].u) i++;
  const a = DIR_KEYS[i], b = DIR_KEYS[i + 1];
  const k = clamp((u - a.u) / (b.u - a.u), 0, 1);
  const s = k * k * (3 - 2 * k);
  return {
    r: lerp(a.r, b.r, s), y: lerp(a.y, b.y, s), ty: lerp(a.ty, b.ty, s),
    fov: lerp(a.fov, b.fov, s), roll: lerp(a.roll, b.roll, s), spd: lerp(a.spd, b.spd, s)
  };
}

const fxLinesCv = document.getElementById('fxLines');
const fxLinesCtx = fxLinesCv.getContext('2d');
let fxLinesW = 0, fxLinesH = 0, fxLinesDpr = 1, fxDrawn = false;
function fxLinesResize() {
  const w = window.innerWidth, h = window.innerHeight;
  fxLinesDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  fxLinesW = w; fxLinesH = h;
  fxLinesCv.width = Math.round(w * fxLinesDpr);
  fxLinesCv.height = Math.round(h * fxLinesDpr);
}
fxLinesResize();
const SPEED_LINES = [];
for (let i = 0; i < 120; i++) {
  SPEED_LINES.push({
    a: (i / 120) * Math.PI * 2 + rand(-0.05, 0.05),
    r0: rand(0.08, 0.30), len: rand(0.12, 0.36), w: rand(0.7, 2.3),
    d: rand(0, 0.24), life: rand(0.34, 0.62),
    c: R() < 0.42 ? [255, 250, 236] : (R() < 0.72 ? [255, 220, 150] : [186, 224, 255])
  });
}
const fxLineV = new THREE.Vector3();
function drawBurstFx(t) {
  const ctx = fxLinesCtx;
  const bs = t - T_BURST;
  const on = bs > -0.02 && bs < 1.3;
  if (!on) {
    if (fxDrawn) {
      fxDrawn = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, fxLinesCv.width, fxLinesCv.height);
    }
    return;
  }
  fxDrawn = true;
  ctx.setTransform(fxLinesDpr, 0, 0, fxLinesDpr, 0, 0);
  ctx.clearRect(0, 0, fxLinesW, fxLinesH);
  /* 喷发中心：世界坐标 (0, 1.15, 0) 的屏幕投影 */
  fxLineV.set(0, 1.15, 0).project(camera);
  const cx = (fxLineV.x * 0.5 + 0.5) * fxLinesW;
  const cy = (-fxLineV.y * 0.5 + 0.5) * fxLinesH;
  const diag = Math.hypot(fxLinesW, fxLinesH);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  /* 冲击波光环：两圈，前后错开扩散 */
  for (let ring = 0; ring < 2; ring++) {
    const rt = bs - ring * 0.11;
    if (rt <= 0) continue;
    const k = clamp(rt / 0.98, 0, 1);
    const e = 1 - Math.pow(1 - k, 2.6);
    const rad = diag * (0.035 + e * 0.56);
    const alpha = Math.pow(1 - k, 1.7) * (ring === 0 ? 0.92 : 0.5);
    ctx.strokeStyle = 'rgba(255,' + (ring === 0 ? 228 : 204) + ',' + (ring === 0 ? 178 : 128) + ',' + alpha.toFixed(3) + ')';
    ctx.lineWidth = Math.max(0.6, (ring === 0 ? 11 : 5) * (1 - k) + 1.2);
    ctx.shadowColor = 'rgba(255,210,140,0.9)';
    ctx.shadowBlur = 26 * (1 - k) + 4;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, 6.2832);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  /* 径向速度线：从中心向外爆射、尾部拉长 */
  for (const L of SPEED_LINES) {
    const lt = bs - L.d - 0.02;
    if (lt <= 0 || lt >= L.life) continue;
    const k = lt / L.life;
    const grow = 1 - Math.pow(1 - k, 2.2);
    const alpha = Math.sin(Math.min(1, k * 1.05) * Math.PI);
    const rIn = diag * (L.r0 * 0.32 + grow * (0.26 + L.r0)) + diag * 0.02;
    const rOut = rIn + diag * L.len * (0.45 + grow * 0.95);
    const ca = Math.cos(L.a), sa = Math.sin(L.a);
    const x0 = cx + ca * rIn, y0 = cy + sa * rIn;
    const x1 = cx + ca * rOut, y1 = cy + sa * rOut;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(' + L.c[0] + ',' + L.c[1] + ',' + L.c[2] + ',0)');
    g.addColorStop(0.5, 'rgba(' + L.c[0] + ',' + L.c[1] + ',' + L.c[2] + ',' + (alpha * 0.75).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,255,255,' + alpha.toFixed(3) + ')');
    ctx.strokeStyle = g;
    ctx.lineWidth = L.w * (0.55 + 0.85 * grow);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  /* 中心爆闪 */
  if (bs > 0 && bs < 0.5) {
    const fk = bs / 0.5;
    const fr = diag * 0.22 * (0.4 + fk * 1.4);
    const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, fr);
    fg.addColorStop(0, 'rgba(255,250,236,' + (0.85 * (1 - fk) * (1 - fk)).toFixed(3) + ')');
    fg.addColorStop(0.35, 'rgba(255,222,156,' + (0.42 * (1 - fk)).toFixed(3) + ')');
    fg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(cx, cy, fr, 0, 6.2832); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* ============================================================
   11.95 音效引擎（WebAudio 合成；默认静音，点击右下角「音效」开启）
   ============================================================ */
let soundOn = false;
let audioCtx = null, masterGain = null, noiseBuf = null;
const soundBtn = document.getElementById('soundBtn');
let nextAmbT = 0;

function initAudio() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.0;
  masterGain.connect(audioCtx.destination);
  /* 2 秒白噪声缓冲，供风声/冲击声复用 */
  const len = Math.floor(audioCtx.sampleRate * 2);
  noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  /* 环境底噪：三个微失谐正弦 + 缓慢起伏的 LFO */
  const mkPad = (freq, vol, det) => {
    const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.value = freq; o.detune.value = det;
    const g = audioCtx.createGain(); g.gain.value = vol;
    const lfo = audioCtx.createOscillator(); lfo.frequency.value = 0.06 + Math.random() * 0.06;
    const lg = audioCtx.createGain(); lg.gain.value = vol * 0.55;
    lfo.connect(lg); lg.connect(g.gain);
    o.connect(g); g.connect(masterGain);
    o.start(); lfo.start();
  };
  mkPad(55, 0.055, 0);
  mkPad(82.4, 0.035, 6);
  mkPad(110, 0.02, -5);
}
function toggleSound() {
  initAudio();
  if (!audioCtx) { soundBtn.textContent = '♪ 音效不可用'; return; }
  soundOn = !soundOn;
  if (soundOn && audioCtx.state === 'suspended') audioCtx.resume();
  const tn = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(tn);
  masterGain.gain.setTargetAtTime(soundOn ? 0.9 : 0.0, tn, 0.25);
  soundBtn.textContent = soundOn ? '♪ 音效 · 开' : '♪ 音效 · 关';
  soundBtn.classList.toggle('on', soundOn);
  if (soundOn) { nextAmbT = 0; sfxChime(1318.5, 0.4); }
}
soundBtn.addEventListener('click', toggleSound);

/* 低频冲击 + 噪声爆破：喷发瞬间 */
function sfxBoom() {
  if (!soundOn || !audioCtx) return;
  const tn = audioCtx.currentTime;
  const o = audioCtx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(122, tn);
  o.frequency.exponentialRampToValueAtTime(34, tn + 1.15);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, tn);
  g.gain.exponentialRampToValueAtTime(0.85, tn + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, tn + 1.55);
  o.connect(g); g.connect(masterGain);
  o.start(tn); o.stop(tn + 1.65);
  const src = audioCtx.createBufferSource(); src.buffer = noiseBuf;
  const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(2200, tn);
  bp.frequency.exponentialRampToValueAtTime(150, tn + 0.75);
  const ng = audioCtx.createGain();
  ng.gain.setValueAtTime(0.5, tn);
  ng.gain.exponentialRampToValueAtTime(0.0001, tn + 0.95);
  src.connect(bp); bp.connect(ng); ng.connect(masterGain);
  src.start(tn); src.stop(tn + 1.0);
}
/* 铃音：基频 + 三组泛音，指数衰减 */
function sfxChime(freq = 1320, vol = 0.3, when = 0) {
  if (!soundOn || !audioCtx) return;
  const tn = audioCtx.currentTime + when;
  const partials = [[1, 1], [2.01, 0.42], [2.99, 0.22], [4.2, 0.10]];
  for (const [mul, amp] of partials) {
    const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * mul;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, tn);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * amp), tn + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, tn + 1.05 + 0.6 / mul);
    o.connect(g); g.connect(masterGain);
    o.start(tn); o.stop(tn + 1.9);
  }
}
/* 风声：带通噪声扫频（照片飞入/飞出） */
function sfxWhoosh(up = true, dur = 0.7, vol = 0.3) {
  if (!soundOn || !audioCtx) return;
  const tn = audioCtx.currentTime;
  const src = audioCtx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(up ? 260 : 2200, tn);
  bp.frequency.exponentialRampToValueAtTime(up ? 2600 : 240, tn + dur);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, tn);
  g.gain.exponentialRampToValueAtTime(vol, tn + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, tn + dur);
  src.connect(bp); bp.connect(g); g.connect(masterGain);
  src.start(tn); src.stop(tn + dur + 0.05);
}
/* 节拍低频点：彩灯呼吸的律动 */
function sfxThump(vol = 0.08) {
  if (!soundOn || !audioCtx) return;
  const tn = audioCtx.currentTime;
  const o = audioCtx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(98, tn);
  o.frequency.exponentialRampToValueAtTime(48, tn + 0.16);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(vol, tn);
  g.gain.exponentialRampToValueAtTime(0.0001, tn + 0.24);
  o.connect(g); g.connect(masterGain);
  o.start(tn); o.stop(tn + 0.3);
}
/* 书写时的细碎高音铃 */
function sfxShimmer(vol = 0.14) {
  if (!soundOn || !audioCtx) return;
  const scale = [1568, 1760, 2093, 2349, 2637, 3136];
  for (let i = 0; i < 15; i++) {
    sfxChime(scale[Math.floor(R() * scale.length)], vol * rand(0.5, 1), 0.12 + i * 0.118 + R() * 0.05);
  }
}

/* ============================================================
   12. 主循环
   ============================================================ */
const clock = new THREE.Clock();
let elapsed = 0;
const FREEZE_T = (() => {
  const v = new URLSearchParams(location.search).get('t');
  return v === null ? null : parseFloat(v);
})();
let firstFrame = true;
let shockFired = false;
let lastBeatIdx = -1, lastWaveIdx = -1;
const flashEl = document.getElementById('flash');

function animate() {
  const rawDt = Math.min(clock.getDelta(), 0.05);
  /* 喷发前 0.26 秒进入慢动作（时间流速 0.30），随后 0.28 秒平滑恢复 */
  let timeScale = 1;
  if (FREEZE_T === null) {
    const a = T_BURST - 0.26;
    if (elapsed > a && elapsed < T_BURST + 0.06) timeScale = 0.30;
    else if (elapsed >= T_BURST + 0.06 && elapsed < T_BURST + 0.34) timeScale = lerp(0.30, 1, (elapsed - (T_BURST + 0.06)) / 0.28);
  }
  const dt = rawDt * timeScale;
  /* 拖动惯性：把本帧累计的拖动位移换算成角速度 */
  if (dragging) {
    userAzVel = lerp(userAzVel, clamp(dragAccum / Math.max(rawDt, 0.004) * 0.35, -5, 5), 0.4);
    dragAccum = 0;
  }
  elapsed += dt;
  if (FREEZE_T !== null) elapsed = FREEZE_T;
  const t = elapsed;

  U.uTime.value = t;
  U.uGround.value = clamp((t - 1.00) / (2.95 - 1.00), 0, 1);
  U.uSprout.value = clamp((t - T_SPROUT_A) / (T_SPROUT_B - T_SPROUT_A), 0, 1);
  U.uGather.value = clamp((t - T_GATHER_A) / (T_GATHER_B - T_GATHER_A), 0, 1);
  const peak = smoothstep01(1.5, 2.5, t) * (1 - smoothstep01(3.6, 5.4, t));
  U.uDim.value = 1.0 - 0.28 * peak;
  post.brightMat.uniforms.uThreshold.value = 0.52 + 0.14 * peak;
  apexKick *= Math.exp(-dt * 2.6);

  /* --- 节拍 / 成束脉冲 / 彩灯呼吸 / 银河涟漪 --- */
  const beatRaw = t - 5.6;
  const beatIdx = beatRaw >= 0 ? Math.floor(beatRaw / 1.10) : -1;
  const beatPh = beatRaw >= 0 ? (beatRaw % 1.10) / 0.36 : 2;
  const beatEnv = beatPh < 1 ? Math.pow(1 - beatPh, 2.2) : 0;
  U.uBeat.value = beatEnv;
  U.uBeam.value = smoothstep01(5.4, 6.6, t) * (0.72 + 0.28 * beatEnv);
  U.uRipple.value = smoothstep01(5.6, 6.6, t);
  if (beatIdx !== lastBeatIdx) {
    lastBeatIdx = beatIdx;
    if (beatIdx >= 0) sfxThump(0.075);
  }
  if (FREEZE_T === null && soundOn && t > 6.5 && t > nextAmbT) {
    sfxChime([1174.7, 1318.5, 1568, 1760, 2349][Math.floor(R() * 5)], 0.10, 0);
    nextAmbT = t + rand(2.4, 5.2);
  }

  /* --- 镜头：低空环绕 → 贴地仰冲 → 升空全景；喷发时加速甩镜 + 震动；鼠标驱动视差 --- */
  smX += (ptrX - smX) * Math.min(1, dt * 4.2);
  smY += (ptrY - smY) * Math.min(1, dt * 4.2);
  const cam = cameraAt(t);

  /* 拖动惯性：松手后按角速度继续旋转并指数衰减 */
  if (!dragging) {
    userAz += userAzVel * dt;
    userAzVel *= Math.exp(-dt * 3.4);
    if (Math.abs(userAzVel) < 0.002) userAzVel = 0;
  }
  /* 用户交互后 2.0~4.0 秒内自动运镜让出控制权，再平滑接管 */
  const azIdle = smoothstep01(2.0, 4.0, elapsed - lastInteract);

  /* 自动运镜（成树后循环）：加速环绕 → 俯冲树根 → 拉升看树顶 → 回到全景 */
  const dirU = ((((t - DIR_T0) % DIR_PER) + DIR_PER) % DIR_PER) / DIR_PER;
  const dirOn = azIdle * smoothstep01(DIR_T0 - 1.0, DIR_T0 + 0.8, t);
  const dm = dirAt(dirU);
  if (dirOn > 0.001) {
    dirAz += dt * dm.spd * dirOn;
    if (dirAz > Math.PI * 2) dirAz -= Math.PI * 2;
  }

  /* 喷发瞬间：冲击震动 + 变焦冲击 */
  const bs = t - T_BURST;
  const shakeEnv = bs > 0 ? Math.exp(-bs * 5.2) : 0;
  const shX = (Math.sin(t * 61.0) + Math.sin(t * 37.3 + 1.3)) * 0.5 * shakeEnv * 0.42;
  const shY = (Math.sin(t * 53.0 + 2.1) + Math.sin(t * 43.7)) * 0.5 * shakeEnv * 0.34;
  const shR = Math.sin(t * 47.0) * shakeEnv * 0.030;
  const fovKick = bs > 0 ? -5.5 * Math.exp(-bs * 3.6) : 0;

  /* 喷发后：镜头加速环绕甩过 80°，形成“绕树运镜” */
  const sweepK = smoothstep01(2.55, 4.45, t);
  const sweep = sweepK * 1.40;
  const bank = Math.sin(sweepK * Math.PI) * 0.085;

  /* 成树后：镜头环绕加速（0.06 → 0.34 rad/s），形成持续旋转的“绕树巡礼” */
  const spinX = clamp((t - 5.3) / 2.4, 0, 1);
  const spinInt = 2.4 * (spinX * spinX * spinX - 0.5 * spinX * spinX * spinX * spinX) + Math.max(0, t - 7.7);
  const spinLap = 0.28 * spinInt;
  const az = BASE_AZ + t * 0.060 + spinLap + dirAz + userAz + smX * 0.55 + sweep;
  /* 自动运镜姿态与基准机位平滑混合 */
  const camR = lerp(cam.r, dm.r, dirOn);
  const camY = lerp(cam.y, dm.y, dirOn);
  const camTY = lerp(cam.ty, dm.ty, dirOn);
  const camFov = lerp(cam.fov, dm.fov, dirOn);
  const camRoll = lerp(cam.roll, dm.roll, dirOn);
  const r = camR * zoom * (1 + Math.sin(t * 0.55) * 0.012);
  camera.fov = camFov + fovKick;
  camera.updateProjectionMatrix();
  const roll = camRoll + bank + smX * 0.04 + shR;
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.position.set(
    Math.sin(az) * r + shX * 0.5,
    camY + Math.sin(t * 0.5) * 0.06 + smY * 1.15 + shY,
    Math.cos(az) * r
  );
  camera.lookAt(smX * 0.95 + shX, camTY + smY * 1.05 + shY * 0.6, 0);

  /* --- 地面银河盘缓缓自转 --- */
  galaxy.rotation.y += dt * 0.034;

  /* --- 星光浪：一道亮带周期性沿树身从脚扫到顶 --- */
  const wc = t - T_APEX - 0.04;
  if (wc >= 0) {
    const waveIdx = Math.floor(wc / 4.4);
    if (waveIdx !== lastWaveIdx) { lastWaveIdx = waveIdx; sfxChime(1318.5, 0.26); }
    const ph = (wc % 4.4) / 1.25;
    if (ph <= 1) {
      U.uWaveY.value = -0.8 + ph * (TREE_H + 2.0);
      U.uWaveAmp.value = Math.sin(Math.PI * ph) * 0.85;
    } else {
      U.uWaveY.value = -10;
      U.uWaveAmp.value = 0;
    }
  } else {
    U.uWaveY.value = -10;
    U.uWaveAmp.value = 0;
  }

  /* --- 开场：星尘轨道环 + 环上十字星芒 --- */
  const ringIn = smoothstep01(0.0, 0.45, t);
  const ringOut = 1 - smoothstep01(1.25, 2.15, t);
  introRings.visible = ringOut > 0.001;
  if (introRings.visible) {
    const rs = 0.78 + 0.44 * smoothstep01(0.0, 1.9, t);
    introRings.scale.setScalar(rs);
    introRings.rotation.y = t * 0.42;
    introRings.rotation.z = -0.10 + t * 0.10;
    const rf = ringIn * ringOut;
    for (const o of INTRO_RINGS) {
      o.obj.material.uniforms.uFade.value = o.base * rf;
      o.obj.rotation.y += dt * o.spin;
    }
    for (const s of RING_STARS) {
      const tw = Math.max(0.55 + 0.45 * Math.sin(t * s.speed + s.phase), 0);
      s.sp.material.opacity = rf * Math.pow(tw, 1.4);
      const sz = s.size * (0.7 + 0.5 * Math.pow(tw, 1.5));
      s.sp.scale.set(sz, sz, 1);
    }
  }
  introCluster.material.uniforms.uFade.value =
    smoothstep01(0.02, 0.40, t) * (1 - smoothstep01(1.2, 2.0, t));

  /* --- 开场：中心核 + 光柱 + 横向镜头星芒 --- */
  const coreO = 0.95 * smoothstep01(0.02, 0.35, t) * (1 - smoothstep01(1.2, 2.1, t));
  introCore.material.opacity = coreO * (0.85 + Math.sin(t * 7.0) * 0.15);
  const flare = smoothstep01(0.5, 0.72, t) * (1 - smoothstep01(0.72, 1.5, t));
  const cs = 1.9 + Math.sin(t * 5.0) * 0.22 + flare * (0.5 + 0.2 * Math.sin(t * 19.0));
  introCore.scale.set(cs, cs, 1);
  introCore.visible = coreO > 0.002;

  const beamO = 0.62 * smoothstep01(0.45, 1.15, t) * (1 - smoothstep01(1.45, 2.5, t));
  beam.material.opacity = beamO;
  beam.visible = beamO > 0.002;
  const bhO = beamO * (0.8 + 0.2 * Math.sin(t * 21.0));
  beamH.material.opacity = bhO;
  beamH.visible = bhO > 0.002;
  const bhs = 0.55 + 0.45 * smoothstep01(0.45, 0.95, t);
  beamH.scale.set(9.5 * bhs, 0.18 + 0.05 * Math.sin(t * 13.0), 1);

  /* --- 地面星湖：同心光环涟漪 + 光池 --- */
  const lakeIn = smoothstep01(0.75, 1.35, t);
  const lakeOut = 1 - smoothstep01(3.2, 4.4, t);
  lakeRings.visible = lakeIn * lakeOut > 0.002;
  if (lakeRings.visible) {
    lakeRings.scale.setScalar(0.50 + 0.42 * smoothstep01(0.75, 2.0, t) + 0.12 * smoothstep01(2.0, 4.4, t));
    lakeRings.rotation.y = t * 0.05;
    for (const r of LAKE_RINGS) {
      const fi = smoothstep01(r.delay, r.delay + 0.45, t - 0.75);
      r.obj.material.uniforms.uFade.value = r.base * fi * lakeOut;
    }
  }
  const poolRamp = smoothstep01(0.95, 2.0, t);
  poolA.material.opacity = POOL_OP[0] * poolRamp;
  poolB.material.opacity = POOL_OP[1] * poolRamp;
  poolC.material.opacity = POOL_OP[2] * poolRamp;

  /* --- 金色幼树从光池中心拔起，喷发后融化进主树 --- */
  const sproutFade = smoothstep01(1.72, 2.05, t) * (1 - smoothstep01(3.55, 4.6, t));
  sprout.material.uniforms.uFade.value = sproutFade;
  sprout.visible = sproutFade > 0.002;
  if (sprout.visible) {
    const ss = 0.42 + 0.58 * smoothstep01(1.72, 2.4, t) + 0.05 * smoothstep01(2.4, 3.0, t);
    sprout.scale.setScalar(ss);
  }

  /* --- 喷发漩涡：抛物线喷泉弧线 + 彩色星芒 --- */
  const burstOn = t > T_BURST && t < T_BURST + 3.4;
  burstDust.visible = burstOn;
  burstStars.visible = burstOn;
  if (burstOn) {
    const bf = 0.82;
    burstDust.material.uniforms.uFade.value = bf;
    burstStars.material.uniforms.uFade.value = bf;
  }

  /* --- 爆发冲击环 + 闪光 --- */
  if (!shockFired && t > T_SHOCK) {
    shockFired = true;
    shock.visible = true;
    sfxBoom();
    sfxChime(880, 0.3, 0.06);
    if (flashEl) {
      flashEl.classList.add('on');
      setTimeout(() => flashEl.classList.remove('on'), 130);
    }
  }
  if (shockFired) {
    const k = (t - T_SHOCK) / 1.6;
    if (k >= 1) {
      shock.visible = false;
    } else {
      const s = 0.4 + k * 4.2;
      shock.scale.set(s, 1, s);
      shock.material.uniforms.uFade.value = Math.sin(Math.PI * Math.min(k * 1.15, 1)) * 0.85;
    }
  }

  /* --- 树顶点亮：周期爆闪（与星光浪同步，星尘抵达时额外增强） --- */
  const apexIn = smoothstep01(T_APEX, T_APEX + 0.8, t);
  const apexFlash = wc >= 0 ? Math.exp(-((wc % 4.4)) * 2.6) : 0;
  const flash = apexFlash + apexKick;
  const pulse = 0.94 + Math.sin(t * 1.8) * 0.06 + Math.min(1.4, flash) * 0.55;
  for (const a of APEX_PARTS) {
    a.sp.material.opacity = Math.min(1, a.o * apexIn * (1 + flash * 1.7));
    a.sp.scale.set(a.sx * apexIn * pulse * (1 + flash * 0.55), a.sy * apexIn * pulse * (1 + flash * 0.55), 1);
  }
  const orbIn = smoothstep01(T_APEX - 0.05, T_APEX + 0.95, t);
  orbits.scale.setScalar(0.25 + 0.75 * orbIn);
  for (const o of ORBIT_LINES) o.line.material.opacity = Math.min(1, o.o * orbIn * (1 + flash * 0.8));
  ringA.rotation.y += dt * 0.52;
  ringB.rotation.y -= dt * 0.40;
  ringC.rotation.y += dt * 0.30;

  /* --- 飘尘 --- */
  for (let i = 0; i < SNOW_N; i++) {
    const iy = i * 3 + 1;
    let py = snowPos.array[iy] - snowSpeed[i] * dt;
    if (py < -0.5) py = rand(20, 24);
    snowPos.array[iy] = py;
    snowPos.array[i * 3] += Math.sin(t * 0.6 + i) * snowSway[i] * dt * 0.18;
  }
  snowPos.needsUpdate = true;

  /* --- 流星：开场后周期性划过画面 --- */
  if (t > 3.0 && t > nextMetT) {
    for (let m = 0; m < MET_COUNT; m++) {
      if (!meteors[m].on) {
        const dir = R() < 0.5 ? 1 : -1;
        const mh = Math.tan(camera.fov * Math.PI / 360) * MET_DEPTH;
        const mw = mh * camera.aspect;
        const mt = meteors[m];
        mt.on = true; mt.t0 = t; mt.dur = rand(0.75, 1.15);
        mt.x0 = dir * mw * rand(0.95, 1.2);
        mt.y0 = mh * rand(0.3, 0.85);
        mt.tx = -dir * mw * rand(1.7, 2.4);
        mt.ty = -mh * rand(0.6, 1.0);
        mt.len = mw * rand(0.30, 0.55);
        break;
      }
    }
    nextMetT = t + rand(1.6, 3.8);
  }
  let metDirty = false;
  for (let m = 0; m < MET_COUNT; m++) {
    const mt = meteors[m];
    if (!mt.on) continue;
    const off = m * MET_TAIL;
    const age = (t - mt.t0) / mt.dur;
    if (age >= 1) {
      mt.on = false;
      for (let j = 0; j < MET_TAIL; j++) metAlpha[off + j] = 0;
      metDirty = true;
      continue;
    }
    const hx = mt.x0 + mt.tx * age;
    const hy = mt.y0 + mt.ty * age;
    const tl = Math.hypot(mt.tx, mt.ty) || 1;
    const ux = mt.tx / tl, uy = mt.ty / tl;
    const fadeEnv = Math.pow(Math.sin(Math.PI * age), 0.6);
    for (let j = 0; j < MET_TAIL; j++) {
      const q = j / (MET_TAIL - 1);
      const k3 = (off + j) * 3;
      metPos[k3] = hx - ux * mt.len * q;
      metPos[k3 + 1] = hy - uy * mt.len * q;
      metPos[k3 + 2] = -MET_DEPTH;
      metAlpha[off + j] = fadeEnv * Math.pow(1 - q, 1.35) * 1.25;
    }
    metDirty = true;
  }
  if (metDirty) {
    metGeo.attributes.position.needsUpdate = true;
    metGeo.attributes.aAlpha.needsUpdate = true;
  }

  /* --- 树上照片挂饰：3D 锚点投影到屏幕，随镜头环绕显隐、随树轻摆、近实远虚 --- */
  {
    const vw = window.innerWidth, vh = window.innerHeight;
    const focal = vh / (2 * Math.tan(camera.fov * Math.PI / 360));
    for (let i = 0; i < ORNS.length; i++) {
      const o = ORNS[i];
      const d0 = (i % 8) * 0.07;
      const pop = smoothstep01(5.35 + d0, 6.05 + d0, t);
      if (pop <= 0.001) {
        if (o.vis !== 0) { o.el.style.opacity = '0'; o.el.style.pointerEvents = 'none'; o.vis = 0; }
        continue;
      }
      const dxc = camera.position.x - o.pos.x, dzc = camera.position.z - o.pos.z;
      const len = Math.hypot(dxc, dzc) || 1;
      const facing = (dxc * o.nx + dzc * o.nz) / len;
      const vis = smoothstep01(0.0, 0.32, facing) * Math.min(1, pop * 1.6);
      if (vis <= 0.012) {
        if (o.vis !== 0) { o.el.style.opacity = '0'; o.el.style.pointerEvents = 'none'; o.vis = 0; }
        continue;
      }
      const sway = Math.sin(t * 1.35 + o.ph) * 5.4 + Math.sin(t * 0.62 + o.ph * 1.9) * 2.6;
      const bobY = Math.sin(t * 1.1 + o.ph * 0.7) * 0.035;
      ornV.set(o.pos.x, o.pos.y + bobY, o.pos.z);
      const dist = camera.position.distanceTo(ornV);
      ornV.project(camera);
      const sx = (ornV.x * 0.5 + 0.5) * vw, sy = (-ornV.y * 0.5 + 0.5) * vh;
      o.sx = sx; o.sy = sy; o.vis = vis;
      const pe = 1 + 2.4 * Math.pow(pop - 1, 3) + 1.4 * Math.pow(pop - 1, 2);
      const px = clamp(0.92 * focal / Math.max(dist, 0.5), 30, 165) * (0.4 + 0.6 * pe);
      const k = px / ORN_BASE_W;
      o.el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-50%) rotate(' + sway.toFixed(2) + 'deg) scale(' + k.toFixed(3) + ')';
      o.el.style.opacity = vis.toFixed(3);
      o.el.style.zIndex = String(Math.max(1, Math.round(1200 - dist * 30)));
      o.el.style.pointerEvents = (vis > 0.5 && !photoOpen) ? 'auto' : 'none';
      o.el.style.setProperty('--th', Math.max(8, px * 0.42).toFixed(1) + 'px');
      o._dist = dist;
    }
    /* 景深：同一屏内按到镜头的距离排序，最远的一批照片逐渐变虚、略暗（近实远虚） */
    let dMin = 1e9, dMax = -1e9;
    for (const o of ORNS) if (o.vis > 0.3 && o._dist) { if (o._dist < dMin) dMin = o._dist; if (o._dist > dMax) dMax = o._dist; }
    const dSpan = Math.max(1.2, dMax - dMin);
    for (const o of ORNS) {
      if (o.vis <= 0.012 || !o._dist) continue;
      const t01 = (o._dist - dMin) / dSpan;
      const blurPx = smoothstep01(0.4, 1.0, t01) * 2.4;
      const flt = blurPx > 0.08 ? 'blur(' + blurPx.toFixed(2) + 'px) brightness(' + (1 - blurPx * 0.06).toFixed(3) + ')' : '';
      if (flt !== o._flt) { o._flt = flt; o.el.style.filter = flt; }
    }
  }

  /* --- 圣诞祝福语：成树后触发，按所选方案播放 --- */
  if (!blessStarted && t >= BLESS_AT) startBless();
  if (blessStarted) drawBless(dt);
  pvUpdateFlight(dt);
  if (photoOpen || pvStars.length || pvTrailArc.length) pvDrawFx(dt);
  drawBurstFx(t);

  post.render();

  if (firstFrame) {
    firstFrame = false;
    window.__READY__ = true;
    setTimeout(() => loading.classList.add('gone'), 120);
  }
  requestAnimationFrame(animate);
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(DPR());
  renderer.setSize(w, h, false);
  U.uPixelRatio.value = renderer.getPixelRatio();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  post.setSize(w, h);
  fxLinesResize();
  blessDustResize();
  if (blessStarted) buildBlessCanvas();
  if (photoOpen) pvFxResize();
}
window.addEventListener('resize', onResize);
onResize();

animate();
