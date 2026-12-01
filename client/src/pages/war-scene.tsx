import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/*
 * The war room table (owner, 30 Nov 2026: "a modern 3D game UI", GTA 6 as the quality bar).
 * A real three.js scene: a lit radar table seen in depth, YOU in the centre, every rival a lit
 * 3D marker standing on the table. Distance from YOU and size follow risk (owner, 30 Nov 16:38:
 * "who is more dangerous should be presented closer to us"). Same points as the pressure gauge:
 * copied your main claim 80, weakened a claim 20, worth knowing 5, capped at 100.
 * Labels are DOM, projected from 3D every frame, so text stays sharp.
 */

export type SceneRival = { name: string; risk: number; off: boolean; moves: number; last: string | null };

const TABLE_R = 5.6;
export const radiusOf = (risk: number) => 1.35 + 3.9 * (1 - Math.sqrt(Math.min(100, risk) / 100));
export const toneOf = (risk: number) => (risk >= 80 ? "#FF3346" : risk >= 20 ? "#FFB020" : risk > 0 ? "#7FE7FF" : "#5A6670");
// most dangerous at the front right, next to the intel panel; the rest spread round the table
const ANGLES = [-30, 200, 25, 140, 85, -105];

const TOP_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const TOP_FS = `
precision highp float;
varying vec2 vUv;
uniform float uTime; uniform float uR80; uniform float uR20; uniform float uR5;
float line(float d, float w){ return 1.0 - smoothstep(0.0, w, abs(d)); }
void main(){
  vec2 p = (vUv - 0.5) * 2.0 * ${TABLE_R.toFixed(2)};
  float r = length(p);
  float a = atan(p.y, p.x);
  vec3 col = vec3(0.012, 0.03, 0.04) + vec3(0.0, 0.05, 0.06) * (1.0 - r / ${TABLE_R.toFixed(2)});
  // fine square grid
  vec2 g = abs(fract(p * 2.0) - 0.5);
  float grid = 1.0 - smoothstep(0.0, 0.03, min(g.x, g.y));
  col += vec3(0.0, 0.10, 0.12) * grid * 0.35;
  // spokes every 30 degrees
  float sp = abs(fract(a / 0.5235988 + 0.5) - 0.5) * 0.5235988 * r;
  col += vec3(0.1, 0.55, 0.6) * line(sp, 0.012) * 0.35 * smoothstep(0.6, 1.2, r);
  // danger rings: code red (80), weakened (20), worth knowing (5)
  col += vec3(1.0, 0.12, 0.16) * line(r - uR80, 0.025) * 1.6;
  col += vec3(1.0, 0.12, 0.16) * 0.06 * (1.0 - smoothstep(0.0, uR80, r));
  col += vec3(1.0, 0.62, 0.1) * line(r - uR20, 0.018) * 0.9;
  col += vec3(0.4, 0.9, 1.0) * line(r - uR5, 0.014) * 0.6;
  // outer scale ticks
  float tk = abs(fract(a / 0.0872665 + 0.5) - 0.5);
  col += vec3(0.6, 0.95, 1.0) * (1.0 - smoothstep(0.0, 0.08, tk)) * step(${(TABLE_R - 0.32).toFixed(2)}, r) * step(r, ${(TABLE_R - 0.08).toFixed(2)}) * 0.8;
  col += vec3(0.6, 0.95, 1.0) * line(r - ${(TABLE_R - 0.34).toFixed(2)}, 0.012) * 0.7;
  // sweep beam with a fading trail
  float d = mod(uTime * 0.9 - a, 6.2831853);
  float trail = exp(-d * 2.6) * smoothstep(${TABLE_R.toFixed(2)}, ${(TABLE_R - 0.6).toFixed(2)}, r);
  col += vec3(0.25, 1.0, 0.85) * trail * 0.55;
  col += vec3(0.6, 1.0, 0.95) * (1.0 - smoothstep(0.0, 0.04, d)) * 0.9 * step(r, ${(TABLE_R - 0.34).toFixed(2)});
  float alpha = 1.0 - smoothstep(${(TABLE_R - 0.05).toFixed(2)}, ${TABLE_R.toFixed(2)}, r);
  gl_FragColor = vec4(col, alpha);
}`;

const DASH_FS = `
precision highp float; varying vec2 vUv; uniform float uTime; uniform vec3 uColor; uniform float uOp;
void main(){ float s = fract(vUv.x * 14.0 - uTime * 1.4); float on = smoothstep(0.0,0.1,s) * (1.0 - smoothstep(0.45,0.55,s));
  float fade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
  gl_FragColor = vec4(uColor * (0.6 + on * 1.6), (0.15 + on * 0.85) * fade * uOp); }`;

function glowSprite(color: string, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color);
  g.addColorStop(0.25, color + "88");
  g.addColorStop(1, color + "00");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(size);
  return s;
}

type Unit = {
  name: string;
  group: THREE.Group;
  crystal: THREE.Mesh;
  core: THREE.Mesh;
  beam: THREE.Mesh;
  ring: THREE.Mesh;
  halo: THREE.Sprite;
  link: THREE.Mesh;
  linkMat: THREE.ShaderMaterial;
  cur: THREE.Vector3;
  tgt: THREE.Vector3;
  hover: number;
  size: number;
  tone: THREE.Color;
  risk: number;
  off: boolean;
};

export default function WarScene({
  rivals,
  locked,
  onLock,
  labels,
  you,
  onFrame,
}: {
  rivals: SceneRival[];
  locked: string;
  onLock: (name: string) => void;
  labels: React.MutableRefObject<Record<string, HTMLElement | null>>;
  you: React.MutableRefObject<HTMLElement | null>;
  onFrame?: (lockedXY: { x: number; y: number } | null) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ set: (r: SceneRival[], locked: string) => void } | null>(null);
  const lockRef = useRef(onLock);
  lockRef.current = onLock;
  const frameRef = useRef(onFrame);
  frameRef.current = onFrame;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let W = el.clientWidth;
    let H = el.clientHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#020406");
    scene.fog = new THREE.FogExp2("#020406", 0.045);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.35;

    const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
    const look = new THREE.Vector3(0, 0, 0.3);

    // light: a cool key from above, a warm rim from the back, red bounce from the danger zone
    scene.add(new THREE.AmbientLight("#1a2a30", 0.6));
    const key = new THREE.SpotLight("#dff6ff", 260, 40, 0.55, 0.6, 1.6);
    key.position.set(-3, 14, 6);
    key.target.position.set(0, 0, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    scene.add(key, key.target);
    const rim = new THREE.PointLight("#ff9a5a", 40, 30, 2);
    rim.position.set(6, 4, -8);
    scene.add(rim);
    const redGlow = new THREE.PointLight("#ff2a3a", 18, 8, 2);
    redGlow.position.set(0, 1.2, 0);
    scene.add(redGlow);

    // floor: dark polished concrete that catches the table's light
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: "#05080a", roughness: 0.32, metalness: 0.4 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.6;
    floor.receiveShadow = true;
    scene.add(floor);

    // the table: brushed graphite body, a polished aluminium lip, the radar glass on top
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(TABLE_R + 0.35, TABLE_R - 0.2, 1.6, 128, 1, false),
      new THREE.MeshStandardMaterial({ color: "#14181b", roughness: 0.42, metalness: 0.85 }),
    );
    body.position.y = -0.8;
    body.castShadow = body.receiveShadow = true;
    scene.add(body);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R + 0.2, 0.16, 32, 200), new THREE.MeshStandardMaterial({ color: "#d9dee2", roughness: 0.16, metalness: 1 }));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.02;
    scene.add(lip);
    const under = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R - 0.15, 0.03, 8, 200), new THREE.MeshBasicMaterial({ color: "#39f0ff" }));
    under.rotation.x = Math.PI / 2;
    under.position.y = -1.45;
    scene.add(under);

    const topU = { uTime: { value: 0 }, uR80: { value: radiusOf(80) }, uR20: { value: radiusOf(20) }, uR5: { value: radiusOf(5) } };
    const top = new THREE.Mesh(new THREE.PlaneGeometry(TABLE_R * 2, TABLE_R * 2), new THREE.ShaderMaterial({ vertexShader: TOP_VS, fragmentShader: TOP_FS, uniforms: topU, transparent: true }));
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.03;
    scene.add(top);
    // a sheet of glass over the radar: catches the studio reflection
    const glass = new THREE.Mesh(
      new THREE.CircleGeometry(TABLE_R + 0.05, 128),
      new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.07, envMapIntensity: 0.6 }),
    );
    glass.rotation.x = -Math.PI / 2;
    glass.position.y = 0.06;
    glass.receiveShadow = true;
    scene.add(glass);

    // YOU: a white-hot core with a pulsing ring
    const youG = new THREE.Group();
    const youCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#bff9ff", emissiveIntensity: 2.2, roughness: 0.2, metalness: 0.1, flatShading: true }));
    youCore.position.y = 0.55;
    youCore.castShadow = true;
    const youPad = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.16, 64), new THREE.MeshStandardMaterial({ color: "#c9d0d4", roughness: 0.2, metalness: 1 }));
    youPad.position.y = 0.1;
    youPad.castShadow = youPad.receiveShadow = true;
    const pulse = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.78, 96), new THREE.MeshBasicMaterial({ color: "#7ff6ff", transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    pulse.rotation.x = -Math.PI / 2;
    pulse.position.y = 0.08;
    const youHalo = glowSprite("#9ff8ff", 2.4);
    youHalo.position.y = 0.55;
    youG.add(youPad, youCore, pulse, youHalo);
    scene.add(youG);

    // dust in the light
    const dustN = 700;
    const dp = new Float32Array(dustN * 3);
    for (let i = 0; i < dustN; i++) {
      const r = Math.sqrt(Math.random()) * 9;
      const a = Math.random() * Math.PI * 2;
      dp[i * 3] = Math.cos(a) * r;
      dp[i * 3 + 1] = Math.random() * 6;
      dp[i * 3 + 2] = Math.sin(a) * r;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: "#8fdfff", size: 0.025, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(dust);

    // the rival markers
    const crystalGeo = new THREE.OctahedronGeometry(1, 0);
    crystalGeo.scale(0.62, 1.15, 0.62);
    const coreGeo = new THREE.OctahedronGeometry(0.42, 0);
    coreGeo.scale(0.62, 1.15, 0.62);
    const units = new Map<string, Unit>();
    const pickables: THREE.Object3D[] = [];
    const unitFor = (name: string): Unit => {
      let u = units.get(name);
      if (u) return u;
      const group = new THREE.Group();
      const tone = new THREE.Color("#7fe7ff");
      const crystal = new THREE.Mesh(
        crystalGeo,
        new THREE.MeshPhysicalMaterial({ color: "#1b2226", metalness: 0.9, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: tone.clone(), emissiveIntensity: 0.12, flatShading: true }),
      );
      crystal.castShadow = true;
      crystal.userData.name = name;
      const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: tone.clone() }));
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(crystalGeo), new THREE.LineBasicMaterial({ color: tone.clone(), transparent: true, opacity: 0.9 }));
      crystal.add(wire, core);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.2, 1, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: tone.clone(), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 64), new THREE.MeshBasicMaterial({ color: tone.clone(), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.09;
      const halo = glowSprite("#ffffff", 1.6);
      (halo.material as THREE.SpriteMaterial).color = tone.clone();
      group.add(crystal, beam, ring, halo);
      scene.add(group);
      const linkMat = new THREE.ShaderMaterial({
        vertexShader: TOP_VS,
        fragmentShader: DASH_FS,
        uniforms: { uTime: { value: 0 }, uColor: { value: tone.clone() }, uOp: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const link = new THREE.Mesh(new THREE.BufferGeometry(), linkMat);
      scene.add(link);
      pickables.push(crystal);
      u = { name, group, crystal, core, beam, ring, halo, link, linkMat, cur: new THREE.Vector3(TABLE_R + 3, 0, 0), tgt: new THREE.Vector3(), hover: 0, size: 0.4, tone, risk: 0, off: false };
      units.set(name, u);
      return u;
    };

    // a shockwave on the table when you lock a rival or flip its lever: the scene answers every control
    const waves: { m: THREE.Mesh; t0: number }[] = [];
    const waveGeo = new THREE.RingGeometry(0.9, 1, 96);
    const wave = (at: THREE.Vector3, color: THREE.Color) => {
      const m = new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(at.x, 0.1, at.z);
      scene.add(m);
      waves.push({ m, t0: performance.now() });
      flare = 1;
    };
    let flare = 0;
    let lockedName = "";
    const set = (rs: SceneRival[], locked: string) => {
      if (lockedName && locked !== lockedName) {
        const u = units.get(locked);
        if (u) wave(u.cur, u.tone);
      }
      rs.forEach((r) => {
        const u = units.get(r.name);
        if (u && u.off !== r.off) wave(u.cur, new THREE.Color(r.off ? "#5a6670" : toneOf(r.risk)));
      });
      lockedName = locked;
      const rank = [...rs].sort((a, b) => b.risk - a.risk);
      rank.forEach((r, i) => {
        const u = unitFor(r.name);
        const R = radiusOf(r.risk);
        const a = (ANGLES[i % ANGLES.length] * Math.PI) / 180;
        u.tgt.set(Math.cos(a) * R, 0, -Math.sin(a) * R);
        u.risk = r.risk;
        u.off = r.off;
        const k = Math.sqrt(Math.min(100, r.risk) / 100);
        u.size = 0.26 + 0.42 * k;
        u.hover = 0.45 + 0.6 * k;
        u.tone.set(r.off ? "#3a4248" : toneOf(r.risk));
        const m = u.crystal.material as THREE.MeshPhysicalMaterial;
        m.emissive.copy(u.tone);
        (u.core.material as THREE.MeshBasicMaterial).color.copy(u.tone).multiplyScalar(r.off ? 0.3 : 1.6);
        ((u.crystal.children[0] as THREE.LineSegments).material as THREE.LineBasicMaterial).color.copy(u.tone);
        (u.beam.material as THREE.MeshBasicMaterial).color.copy(u.tone);
        (u.ring.material as THREE.MeshBasicMaterial).color.copy(u.tone);
        (u.halo.material as THREE.SpriteMaterial).color.copy(u.tone);
        u.linkMat.uniforms.uColor.value.copy(u.tone);
      });
      redGlow.intensity = rs.some((r) => r.risk >= 80 && !r.off) ? 9 : 0;
    };
    api.current = { set };

    // the camera opens high above the table and settles in (one signature move), then follows the mouse
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const c = (n: number) => Math.max(-1, Math.min(1, n));
      mouse.tx = c(((e.clientX - b.left) / b.width) * 2 - 1);
      mouse.ty = c(((e.clientY - b.top) / b.height) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove);
    const ray = new THREE.Raycaster();
    const onClick = (e: MouseEvent) => {
      const b = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      if (hit) lockRef.current(hit.object.userData.name);
    };
    el.addEventListener("click", onClick);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.85, 0.55, 0.62);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    const ro = new ResizeObserver(() => {
      W = el.clientWidth;
      H = el.clientHeight;
      renderer.setSize(W, H);
      composer.setSize(W, H);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    const t0 = performance.now();
    const v = new THREE.Vector3();
    let raf = 0;
    let last = performance.now();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;
      const intro = 1 - Math.pow(1 - Math.min(1, t / 2.6), 3);
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      const dist = (W / H < 1.2 ? 24 : 21) - 3.5 * intro;
      const elev = THREE.MathUtils.lerp(1.3, 0.92, intro) - mouse.y * 0.06;
      const az = THREE.MathUtils.lerp(-0.6, 0.18, intro) + mouse.x * 0.12 + Math.sin(t * 0.08) * 0.03;
      camera.position.set(look.x + Math.sin(az) * Math.cos(elev) * dist, Math.sin(elev) * dist, look.z + Math.cos(az) * Math.cos(elev) * dist);
      camera.lookAt(look);

      topU.uTime.value = t;
      youCore.rotation.y = t * 0.6;
      youCore.position.y = 0.55 + Math.sin(t * 2) * 0.04;
      const ph = (t * 0.55) % 1;
      pulse.scale.setScalar(1 + ph * 2.6);
      (pulse.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.8;
      dust.rotation.y = t * 0.01;

      let lockedXY: { x: number; y: number } | null = null;
      units.forEach((u) => {
        u.cur.lerp(u.tgt, 1 - Math.exp(-dt * 3.5));
        const isLock = u.name === lockedName;
        const s = u.size * (isLock ? 1.12 : 1);
        u.group.position.copy(u.cur);
        u.crystal.position.y = u.hover + Math.sin(t * 1.6 + u.cur.x) * 0.06;
        u.crystal.scale.setScalar(s);
        u.crystal.rotation.y = t * (u.risk >= 80 ? 1.2 : 0.5);
        u.crystal.visible = true;
        (u.crystal.material as THREE.MeshPhysicalMaterial).emissiveIntensity = u.off ? 0.02 : u.risk >= 80 ? 0.45 + 0.25 * Math.sin(t * 6) : 0.16;
        u.beam.scale.set(s * 1.4, u.hover, s * 1.4);
        u.beam.position.y = u.hover / 2;
        (u.beam.material as THREE.MeshBasicMaterial).opacity = u.off ? 0.03 : 0.2;
        u.halo.position.y = u.crystal.position.y;
        u.halo.scale.setScalar(s * (u.off ? 1.2 : u.risk >= 80 ? 3.2 : 2.6));
        const rr = isLock ? 1.3 + 0.15 * Math.sin(t * 5) : 1;
        u.ring.scale.setScalar(s * 2 * rr);
        (u.ring.material as THREE.MeshBasicMaterial).opacity = u.off ? 0.15 : isLock ? 1 : 0.6;
        // the link to YOU: a dashed arc that flows inward when the rival presses on you
        const show = !u.off && u.risk >= 20;
        u.link.visible = show;
        if (show) {
          const a = new THREE.Vector3(u.cur.x, 0.12, u.cur.z);
          const b = new THREE.Vector3(0, 0.12, 0);
          const mid = a.clone().add(b).multiplyScalar(0.5);
          mid.y = 0.5 + a.length() * 0.12;
          const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
          u.link.geometry.dispose();
          u.link.geometry = new THREE.TubeGeometry(curve, 48, u.risk >= 80 ? 0.035 : 0.02, 6, false);
          u.linkMat.uniforms.uTime.value = t;
          u.linkMat.uniforms.uOp.value = isLock ? 1 : 0.55;
        }
        // project the label
        v.set(u.cur.x, u.crystal.position.y + s * 1.6 + 0.15, u.cur.z).project(camera);
        const x = (v.x * 0.5 + 0.5) * W;
        const y = (-v.y * 0.5 + 0.5) * H;
        const lab = labels.current[u.name];
        if (lab) lab.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        if (isLock) lockedXY = { x, y: y + 40 };
      });
      v.set(0, 0, 0.95).project(camera);
      if (you.current) you.current.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * H).toFixed(1)}px)`;
      frameRef.current?.(lockedXY);
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        const p = (performance.now() - w.t0) / 1100;
        if (p >= 1) {
          scene.remove(w.m);
          (w.m.material as THREE.Material).dispose();
          waves.splice(i, 1);
          continue;
        }
        w.m.scale.setScalar(0.3 + p * 2.4);
        (w.m.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (1 - p);
      }
      flare *= 0.92;
      bloom.strength = 0.85 + flare * 0.9;
      composer.render();
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("click", onClick);
      composer.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    api.current?.set(rivals, locked);
  }, [rivals, locked]);

  return <div ref={host} className="absolute inset-0 cursor-crosshair" aria-label="3D radar table: rivals closer to you are more dangerous" />;
}
