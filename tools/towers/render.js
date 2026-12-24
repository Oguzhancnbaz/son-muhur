import * as THREE from "three";
import { build } from "./towers.js";
/* Üstten bakan kule çizimi: gökyüzü kubbesinden çok sayıda gölgeli ışık toplanır (yumuşak gölge + köşe kararması). */
const S = 896; let R, env, sum, one, quad, qcam, add, show;
function init() {
  if (R) return; R = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false }); R.setPixelRatio(1); R.setSize(S, S, false); R.setClearColor(0, 0); R.autoClear = true; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  // Metal yansımaları için küçük stüdyo
  const room = new THREE.Scene(); room.background = new THREE.Color(0x2a2536); const panel = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  panel(-5, 6, -5, 6, 4, 0xfff0d8, 9); panel(5, 7, 1, 3, 6, 0xbfd2ff, 4); panel(0, 9, 4, 7, 2, 0xffffff, 3.5); panel(3, 4, -7, 3, 3, 0xffd9b0, 4); panel(-7, 3, 3, 2, 5, 0x9db4ff, 3); env = new THREE.PMREMGenerator(R).fromScene(room, 0.03).texture;
  const rt = (type) => new THREE.WebGLRenderTarget(S, S, { type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, colorSpace: THREE.LinearSRGBColorSpace }); one = rt(THREE.HalfFloatType); sum = rt(THREE.FloatType);
  qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const vs = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";
  add = new THREE.ShaderMaterial({ uniforms: { t: { value: one.texture }, k: { value: 1 } }, vertexShader: vs, fragmentShader: "uniform sampler2D t;uniform float k;varying vec2 u;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(min(c.rgb,vec3(12.))*c.a,c.a)*k;}", blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true });
  show = new THREE.ShaderMaterial({ uniforms: { t: { value: sum.texture } }, vertexShader: vs, fragmentShader: "uniform sampler2D t;varying vec2 u;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec4 c=texture2D(t,u);vec3 l=c.a>0.?c.rgb/c.a:vec3(0.);l=aces(l*.92);gl_FragColor=vec4(pow(l,vec3(1./2.2)),clamp(c.a,0.,1.));}", depthTest: false, depthWrite: false, blending: THREE.NoBlending });
}
window.gpu = () => { init(); const g = R.getContext(), e = g.getExtension("WEBGL_debug_renderer_info"); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); };
const mk = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };
const grab = () => { const c = mk(); c.getContext("2d").drawImage(R.domElement, 0, 0); return c; };
const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = (i / b) | 0; } return r; };
/** part: body | rotor | gun; k: kademe ya da kare; n: ışık sayısı. */
window.render = async (id, part, k, n = 160, out = 448) => {
  init(); const { root, half } = build(id, part, k), scene = new THREE.Scene(), hold = new THREE.Group(); hold.rotation.x = -Math.PI / 2; hold.add(root); scene.add(hold); scene.environment = env;
  const mats = new Set(); window.tri = 0; root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; mats.add(o.material); tri += o.geometry.attributes.position.count / 3; } }); for (const m of mats) { m.envMapIntensity = m.metalness > 0.4 ? 0.95 : 0.3; m.shadowSide = THREE.DoubleSide; }
  const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 1, far: 14 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.012; scene.add(sun, sun.target);
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 20); cam.position.set(0, 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const key = new THREE.Vector3(...(part === "body" ? [-0.62, 0.95, -0.72] : [-0.25, 1, -0.55])).normalize(), dir = new THREE.Vector3(), keyN = Math.round(n * 0.3), px = (2 * half) / S;
  R.setRenderTarget(sum); R.setClearColor(0, 0); R.clear();
  for (let i = 0; i < n; i++) {
    const u = halton(i + 1, 2), v = halton(i + 1, 3), a = u * Math.PI * 2;
    if (i < keyN) { const q = Math.sqrt(v) * 0.13; dir.copy(key).add(new THREE.Vector3(Math.cos(a) * q, 0, Math.sin(a) * q)).normalize(); sun.color.set(0xffe9cc); sun.intensity = (2.6 * n) / keyN; }
    else { const r = Math.sqrt(v * 0.96), y = Math.sqrt(1 - r * r); dir.set(Math.cos(a) * r, y, Math.sin(a) * r); sun.color.set(dir.x + dir.z < 0 ? 0xf0f0ff : 0xb4c0f5); sun.intensity = (1.25 * n) / (n - keyN); }
    sun.position.copy(dir).multiplyScalar(7); const jx = (halton(i + 1, 5) - 0.5) * px * 1.6, jy = (halton(i + 1, 7) - 0.5) * px * 1.6; cam.left = -half + jx; cam.right = half + jx; cam.top = half + jy; cam.bottom = -half + jy; cam.updateProjectionMatrix();
    R.setRenderTarget(one); R.toneMapping = THREE.NoToneMapping; R.render(scene, cam); add.uniforms.k.value = 1 / n; quad.material = add; R.setRenderTarget(sum); R.autoClear = false; R.render(quad, qcam); R.autoClear = true; if (i % 32 === 31) await new Promise((r) => setTimeout(r));
  }
  cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half; cam.updateProjectionMatrix(); R.setRenderTarget(null); quad.material = show; R.render(quad, qcam); const beauty = grab();
  const nm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "varying vec3 n;varying float h;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);h=w.y;gl_Position=projectionMatrix*viewMatrix*w;}", fragmentShader: "varying vec3 n;varying float h;void main(){vec3 m=normalize(n);gl_FragColor=vec4(m.x*.5+.5,m.z*.5+.5,clamp(h*.9+.15,0.,1.),1.);}" });
  scene.overrideMaterial = nm; R.render(scene, cam); const eg = grab().getContext("2d").getImageData(0, 0, S, S).data; scene.overrideMaterial = null;
  const old = []; root.traverse((o) => { if (o.isMesh) old.push([o, o.material]); }); const pass = (f) => { for (const [o, m] of old) o.material = f(m); R.render(scene, cam); const c = grab(); for (const [o, m] of old) { o.material.dispose(); o.material = m; } return c; };
  const on = (m) => m.emissiveIntensity > 0 && m.emissive.getHex() > 0, glow = pass((m) => new THREE.MeshBasicMaterial({ color: on(m) ? m.emissive.clone().multiplyScalar(Math.min(1, 0.35 + m.emissiveIntensity * 0.22)) : 0, side: THREE.DoubleSide })), alb = pass((m) => new THREE.MeshBasicMaterial({ color: m.color, map: m.map, side: THREE.DoubleSide })).getContext("2d").getImageData(0, 0, S, S).data;
  const spill = mk(), sp = spill.getContext("2d"); sp.globalCompositeOperation = "lighter"; for (const [b, a] of [[34, 1], [14, 0.6]]) { sp.filter = `blur(${b}px)`; sp.globalAlpha = a; sp.drawImage(glow, 0, 0); } const sd = sp.getImageData(0, 0, S, S).data;
  const x = beauty.getContext("2d"), im = x.getImageData(0, 0, S, S), d = im.data, at = (p, y, c) => eg[(y * S + p) * 4 + c];
  for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) {
    const i = (y * S + q) * 4; if (!d[i + 3]) continue; let e = 0; const x0 = Math.max(0, q - 1), x1 = Math.min(S - 1, q + 1), y0 = Math.max(0, y - 1), y1 = Math.min(S - 1, y + 1);
    if (eg[i + 3]) { const dn = Math.abs(at(x0, y, 0) - at(x1, y, 0)) + Math.abs(at(q, y0, 0) - at(q, y1, 0)) + Math.abs(at(x0, y, 1) - at(x1, y, 1)) + Math.abs(at(q, y0, 1) - at(q, y1, 1)), dz = Math.abs(at(x0, y, 2) - at(x1, y, 2)) + Math.abs(at(q, y0, 2) - at(q, y1, 2)); e = Math.min(0.6, Math.max(0, dz - 6) * 0.03 + Math.max(0, dn - 200) * 0.0012); }
    const af = sd[i + 3] / 255; for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, (d[i + c] + (0.25 + alb[i + c] / 255) * sd[i + c] * af * 0.95) * (1 - e));
    const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, l + (d[i + c] - l) * 1.14));
  }
  x.putImageData(im, 0, 0);
  const sil = mk(), sx = sil.getContext("2d"); sx.drawImage(beauty, 0, 0); sx.globalCompositeOperation = "source-in"; sx.fillStyle = "#0b0812"; sx.fillRect(0, 0, S, S);
  const F = mk(), fx = F.getContext("2d"), w = part === "gun" ? 5.5 : 4.5; for (let i = 0; i < 20; i++) fx.drawImage(sil, Math.cos(i / 20 * 6.283) * w, Math.sin(i / 20 * 6.283) * w); fx.drawImage(beauty, 0, 0);
  const G = mk(), gx = G.getContext("2d"); gx.globalCompositeOperation = "lighter"; for (const [b, a] of [[20, 0.8], [7, 0.8], [0, 0.45]]) { gx.filter = b ? `blur(${b}px)` : "none"; gx.globalAlpha = a; gx.drawImage(glow, 0, 0); }
  const gi = gx.getImageData(0, 0, S, S), gd = gi.data; for (let i = 0; i < gd.length; i += 4) { const af = gd[i + 3] / 255, m = Math.max(gd[i], gd[i + 1], gd[i + 2]); if (m * af > 3) { const s = 255 / m; gd[i] *= s; gd[i + 1] *= s; gd[i + 2] *= s; gd[i + 3] = Math.min(255, m * af); } else gd[i] = gd[i + 1] = gd[i + 2] = gd[i + 3] = 0; } gx.putImageData(gi, 0, 0);
  const fin = (c) => { const o = document.createElement("canvas"); o.width = o.height = out; const q = o.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, out, out); return o.toDataURL("image/png").split(",")[1]; };
  root.traverse((o) => o.geometry?.dispose()); sun.dispose(); return { body: fin(F), glow: fin(G) };
};
