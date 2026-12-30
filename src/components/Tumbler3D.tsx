"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Layers, Pause, Play, RefreshCw, RotateCw } from "lucide-react";

type ModelKind = "bottle" | "coffee" | "pet" | "retro" | "sport" | "tumbler";

const MODEL_KIND_BY_ID: Record<string, ModelKind> = {
  "shield-aerolight-16oz": "bottle",
  "shield-pocket-coffee-10oz": "coffee",
  "shield-pet-ceramic-480ml": "pet",
  "shield-retro-chrome-500ml": "retro",
  "shield-fluted-sport-650ml": "sport",
  "shield-classic-tumbler-20oz": "tumbler",
};

interface Tumbler3DProps {
  productId?: string;
  colorHex: string;
  colorName: string;
  heightCm: number;
  diameterCm: number;
  heightLabel: string;
  diameterLabel: string;
  capacityLabel: string;
  weightLabel: string;
  engravingText?: string;
  showDimensions?: boolean;
}

// ---------------------------------------------------------------------------
// Texture caches & procedural texture helpers
// ---------------------------------------------------------------------------
const logoImgCache = new Map<string, Promise<HTMLImageElement>>();

function loadLogoImage(src: string): Promise<HTMLImageElement> {
  const cached = logoImgCache.get(src);
  if (cached) return cached;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
  logoImgCache.set(src, p);
  return p;
}

function tintLogoCanvas(img: HTMLImageElement, colorCss: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = colorCss;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = "source-over";
  return c;
}

function makeBackdropTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(256, 235, 20, 256, 256, 360);
  g.addColorStop(0, "#252b35");
  g.addColorStop(0.55, "#181c24");
  g.addColorStop(1, "#0e1116");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  // Tight dark contact core + soft ambient penumbra (no flat ellipse mat)
  const g = ctx.createRadialGradient(256, 256, 8, 256, 256, 256);
  g.addColorStop(0, "rgba(0,0,0,0.86)");
  g.addColorStop(0.28, "rgba(0,0,0,0.58)");
  g.addColorStop(0.52, "rgba(0,0,0,0.2)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

function makePowderBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const imgData = ctx.createImageData(256, 256);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = 118 + Math.floor(Math.random() * 22);
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v;
    imgData.data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  return tex;
}

function makeBrushedBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 512, 512);
  // Fine circumferential lathe-brushing lines wrapping around the cylinder
  for (let i = 0; i < 2600; i++) {
    const y = Math.random() * 512;
    const v = Math.floor(104 + Math.random() * 48);
    ctx.strokeStyle = `rgba(${v},${v},${v},0.55)`;
    ctx.lineWidth = 0.6 + Math.random() * 0.9;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + (Math.random() - 0.5) * 1.5);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  return tex;
}

function makeVerticalRibsBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  for (let x = 0; x < 512; x++) {
    const s = Math.sin((x / 512) * Math.PI * 2 * 48);
    const v = Math.round(128 + s * 100);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeBraidTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1d352b";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = -16; i < 32; i++) {
    ctx.strokeStyle = "rgba(96,138,114,0.55)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(i * 16, 0);
    ctx.lineTo(i * 16 + 256, 256);
    ctx.stroke();
    ctx.strokeStyle = "rgba(12,26,20,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i * 16 + 8, 0);
    ctx.lineTo(i * 16 + 264, 256);
    ctx.stroke();

    ctx.strokeStyle = "rgba(175,146,92,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(i * 16, 256);
    ctx.lineTo(i * 16 + 256, 0);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Clean body color texture (flat physical albedo — NO painted highlight bands!)
function makeBodyAlbedoTexture(colorHex: string, isOmbre: boolean, isCow: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  if (isOmbre) {
    const g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, "#7cc4f2");
    g.addColorStop(0.4, "#b4d6f0");
    g.addColorStop(0.72, "#eec0d4");
    g.addColorStop(1, "#f1a4c4");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
  } else {
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, c.width, c.height);
  }

  if (isCow) {
    // Organic dairy cow spots
    ctx.fillStyle = "#1d1e22";
    const spots: [number, number, number, number][] = [
      [130, 220, 85, 110], [420, 360, 110, 90], [760, 190, 95, 125], [930, 620, 110, 95],
      [260, 760, 95, 80], [640, 860, 120, 85], [60, 520, 70, 90], [880, 90, 80, 70],
    ];
    for (const [sx, sy, rx, ry] of spots) {
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.25) {
        const rMod = 1 + 0.22 * Math.sin(a * 3 + sx) + 0.14 * Math.cos(a * 5 + sy);
        const px = sx + Math.cos(a) * rx * rMod;
        const py = sy + Math.sin(a) * ry * rMod;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const LOGO_HW_RATIO = 1008 / 992;

// Curved decal band texture with REAL brand master logo + live engraving preview.
// Canvas aspect ratio matches physical unwrapped arc length / band height so UVs never stretch the logo.
async function makeDecalTexture(opts: {
  logoSrc: string;
  inkColor?: string;
  engravingText?: string;
  metalInk?: boolean;
  arcLenCm: number;
  bandHCm: number;
  logoWidthCm: number;
}): Promise<THREE.CanvasTexture> {
  const img = await loadLogoImage(opts.logoSrc);
  const W = 2048;
  const H = Math.max(256, Math.round(W * (opts.bandHCm / Math.max(1, opts.arcLenCm))));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  const ink = opts.inkColor;
  const logoDrawable: CanvasImageSource = ink ? tintLogoCanvas(img, ink) : img;

  const custom = (opts.engravingText ?? "").trim().toUpperCase().slice(0, 18);
  let lw = W * (opts.logoWidthCm / Math.max(1, opts.arcLenCm));
  let lh = lw * LOGO_HW_RATIO;
  if (lh > H * 0.62) {
    lh = H * 0.62;
    lw = lh / LOGO_HW_RATIO;
  }

  const cx = W * 0.5;
  let cy = custom ? H * 0.34 : H * 0.5;
  if (cy - lh / 2 < H * 0.06) cy = H * 0.06 + lh / 2;
  ctx.drawImage(logoDrawable, cx - lw / 2, cy - lh / 2, lw, lh);

  if (custom) {
    ctx.save();
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "5px";
    let fontPx = Math.max(20, Math.floor(H * 0.105));
    ctx.font = `600 ${fontPx}px Arial, Helvetica, sans-serif`;
    while (fontPx > 16 && ctx.measureText(custom).width > W * 0.7) {
      fontPx -= 2;
      ctx.font = `600 ${fontPx}px Arial, Helvetica, sans-serif`;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const ty = H * 0.8;
    ctx.fillStyle = opts.metalInk
      ? "rgba(210,216,224,0.95)"
      : opts.inkColor ?? (opts.logoSrc.includes("white") ? "rgba(245,245,245,0.95)" : "rgba(28,28,28,0.92)");
    ctx.fillText(custom, cx, ty);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------------------
// Studio HDRI environment: dim photo studio room + HDR rectangular softbox strips
// ---------------------------------------------------------------------------
function buildStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0d11);

  // Surrounding studio walls/ceiling gradient so chrome reflects a room, not a black void
  const domeC = document.createElement("canvas");
  domeC.width = 64;
  domeC.height = 256;
  const dctx = domeC.getContext("2d")!;
  const dg = dctx.createLinearGradient(0, 0, 0, 256);
  dg.addColorStop(0, "#a6aeb8");
  dg.addColorStop(0.35, "#7b838e");
  dg.addColorStop(0.52, "#484f59");
  dg.addColorStop(0.75, "#272c33");
  dg.addColorStop(1, "#1b1f25");
  dctx.fillStyle = dg;
  dctx.fillRect(0, 0, 64, 256);
  const domeTex = new THREE.CanvasTexture(domeC);
  domeTex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(45, 48, 24),
    new THREE.MeshBasicMaterial({
      map: domeTex,
      side: THREE.BackSide,
      color: new THREE.Color(0.85, 0.86, 0.88),
      toneMapped: false,
    })
  );
  envScene.add(dome);

  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    intensity: number,
    tint: [number, number, number] = [1, 1, 1]
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(tint[0] * intensity, tint[1] * intensity, tint[2] * intensity),
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 2, 0);
    envScene.add(m);
  };

  // Key tall vertical softbox (left-front) -> signature elongated highlight strip
  addSoftbox(4.5, 16, [-8, 4, 9], 4.2);
  // Narrow rim strip (right-back, slightly warm) -> crisp contour edge light
  addSoftbox(1.8, 16, [8.5, 3, -4], 5.4, [1, 0.88, 0.76]);
  // Secondary soft fill card (right-front)
  addSoftbox(3.2, 13, [7, 2.5, 10], 2.1, [0.96, 0.98, 1]);
  // Overhead softbox -> lid top reflections
  addSoftbox(10, 8, [0, 14, 1.5], 3.0);
  // Subtle cool back fill to separate silhouette from dark backdrop
  addSoftbox(9, 10, [-2, 3, -12], 0.7, [0.85, 0.92, 1]);
  // Tabletop bounce cards so chrome rims and steel base rings reflect light instead of black void
  addSoftbox(18, 18, [0, -9, 2], 0.95, [0.92, 0.94, 0.98]);
  addSoftbox(16, 3.5, [0, -0.5, 12], 1.25, [1, 1, 1]);

  const envRT = pmrem.fromScene(envScene, 0.018);
  pmrem.dispose();
  return envRT;
}

// ---------------------------------------------------------------------------
// Profile helpers (built in cm, later uniformly normalized to unit height = 1)
// ---------------------------------------------------------------------------
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

// Interpolate body radius at a given y from sorted [r, y] profile points (ignores r=0 bottom axis points)
function makeRadiusAt(profile: THREE.Vector2[]) {
  const pts = profile.filter((p) => p.x > 0.01).sort((a, b) => a.y - b.y);
  return (y: number) => {
    if (y <= pts[0].y) return pts[0].x;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (y >= a.y && y <= b.y) {
        const t = (y - a.y) / Math.max(1e-6, b.y - a.y);
        return lerp(a.x, b.x, t);
      }
    }
    return pts[pts.length - 1].x;
  };
}

function latheFromProfile(profile: THREE.Vector2[], segments = 128) {
  // phiStart = PI puts seam at -Z (back), u=0.5 at +Z (front facing camera)
  return new THREE.LatheGeometry(profile, segments, Math.PI, Math.PI * 2);
}

function addMesh(
  parent: THREE.Object3D,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  clip?: THREE.Plane,
  castShadowCut = true
) {
  if (clip && castShadowCut && "clippingPlanes" in mat) {
    (mat as THREE.MeshStandardMaterial).clippingPlanes = [clip];
    (mat as THREE.MeshStandardMaterial).needsUpdate = true;
  }
  const m = new THREE.Mesh(geom, mat);
  parent.add(m);
  return m;
}

export default function Tumbler3D({
  productId = "",
  colorHex,
  colorName,
  heightCm,
  diameterCm,
  heightLabel,
  diameterLabel,
  capacityLabel,
  weightLabel,
  engravingText = "",
  showDimensions = true,
}: Tumbler3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const decalMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const coffeeLidMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const sportCapMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const cutCapMeshRef = useRef<THREE.Object3D | null>(null);
  const cutawayRef = useRef(false);
  const clipPlaneRef = useRef<THREE.Plane | null>(null);
  const decalMeshRef = useRef<THREE.Mesh | null>(null);

  const modelKind: ModelKind = MODEL_KIND_BY_ID[productId] ?? "bottle";
  const modelKindRef = useRef(modelKind);
  modelKindRef.current = modelKind;

  // Camera & interaction state
  const viewRef = useRef({
    vel: 0.0032,
    tilt: 0.05,
    tiltTarget: 0.05,
    zoom: 1.0,
    zoomTarget: 1.0,
    fitDist: 2.8,
    halfWidthNorm: 0.24,
  });
  const autoRotateRef = useRef(true);

  const [autoRotate, setAutoRotate] = useState(() => {
    if (typeof window === "undefined") return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [cutaway, setCutaway] = useState(false);
  const [webglOk] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    cutawayRef.current = cutaway;
    const plane = clipPlaneRef.current;
    if (plane) plane.constant = cutaway ? 0.0 : 100;
    if (cutCapMeshRef.current) cutCapMeshRef.current.visible = cutaway;
    viewRef.current.tiltTarget = cutaway ? 0.2 : 0.05;
  }, [cutaway]);

  // Shared disposable tracking per model build
  const disposablesRef = useRef<{ dispose: () => void }[]>([]);

  // Build full scene + product-specific model once per mount
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !webglOk) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      return;
    }

    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    const backdropTex = makeBackdropTexture();
    scene.background = backdropTex;

    const FOV = 30;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 50);
    const camTarget = new THREE.Vector3(0, 0.48, 0);

    const envRT = buildStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.95;

    // Subtle directional lights to complement softbox IBL
    const keyLight = new THREE.DirectionalLight(0xfff5ea, 0.65);
    keyLight.position.set(3.5, 5, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xffb37a, 0.4);
    rimLight.position.set(-4, 2.5, -3.5);
    scene.add(rimLight);

    const outerPivot = new THREE.Group(); // tilts around base contact point
    scene.add(outerPivot);

    // Ground contact shadow (stays on floor, scales with base radius)
    const shadowTex = makeContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.0015;
    shadowPlane.renderOrder = 1;
    scene.add(shadowPlane);

    const CUT_THETA = 0.39; // angled cut so cross-section faces the camera cleanly
    const cutNormal = new THREE.Vector3(-Math.sin(CUT_THETA), 0, -Math.cos(CUT_THETA));
    const clipPlane = new THREE.Plane(cutNormal, 100);
    clipPlaneRef.current = clipPlane;

    // -----------------------------------------------------------------------
    // Build product-specific geometry in CM, then normalize group scale by 1/H
    // -----------------------------------------------------------------------
    const H = heightCm;
    const R = diameterCm / 2;
    const kind = modelKindRef.current;
    const group = new THREE.Group();
    group.scale.setScalar(1 / H);
    outerPivot.add(group);
    modelGroupRef.current = group;

    const isDark = colorLuminance(colorHex) < 0.16;
    const isSteel = colorName.toLowerCase().includes("brushed") || colorHex.toLowerCase() === "#c8ccd0";
    const isOmbre = kind === "sport" && colorName.toLowerCase().includes("ombre");
    const isCow = kind === "pet" && colorName.toLowerCase().includes("cow");

    const powderBump = makePowderBumpTexture();
    const brushedBump = makeBrushedBumpTexture();
    const ribBump = makeVerticalRibsBumpTexture();

    // Body material: physical powder-coat / brushed steel / gloss enamel
    const bodyAlbedo = makeBodyAlbedoTexture(colorHex, isOmbre, isCow);
    const bodyMat = new THREE.MeshPhysicalMaterial({
      map: bodyAlbedo,
      metalness: isSteel ? 0.94 : kind === "retro" ? 0.02 : 0.04,
      roughness: isSteel ? 0.26 : kind === "retro" ? 0.18 : 0.5,
      clearcoat: isSteel ? 0.1 : kind === "retro" ? 1.0 : 0.14,
      clearcoatRoughness: kind === "retro" ? 0.07 : isSteel ? 0.3 : 0.5,
      bumpMap: isSteel ? brushedBump : powderBump,
      bumpScale: isSteel ? 0.01 : kind === "retro" ? 0.002 : 0.004,
      envMapIntensity: isSteel ? 1.25 : kind === "retro" ? 1.1 : 0.65,
      side: THREE.DoubleSide,
    });
    bodyMat.userData = { powderBump, brushedBump };
    bodyMatRef.current = bodyMat;

    // Common polished materials
    const steelMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6dade,
      metalness: 1.0,
      roughness: 0.12,
      envMapIntensity: 1.45,
      side: THREE.DoubleSide,
    });
    const brushedSteelInnerMat = new THREE.MeshPhysicalMaterial({
      color: 0xc9ced4,
      metalness: 0.95,
      roughness: 0.24,
      bumpMap: brushedBump,
      bumpScale: 0.01,
      envMapIntensity: 1.2,
      side: THREE.DoubleSide,
    });
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f6f8,
      metalness: 1.0,
      roughness: 0.085,
      envMapIntensity: 1.35,
      side: THREE.DoubleSide,
    });
    const clearTritanMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7fbff,
      metalness: 0.0,
      roughness: 0.035,
      transmission: 0.96,
      thickness: 0.25,
      ior: 1.49,
      envMapIntensity: 1.3,
      bumpMap: ribBump,
      bumpScale: 0.002,
      side: THREE.DoubleSide,
    });
    const rimSteelMat = new THREE.MeshPhysicalMaterial({
      color: 0xdde1e6,
      metalness: 1.0,
      roughness: 0.17,
      envMapIntensity: 1.35,
      side: THREE.DoubleSide,
    });
    const darkPlasticMat = new THREE.MeshPhysicalMaterial({
      color: 0x191b1f,
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.2,
      side: THREE.DoubleSide,
    });

    let bodyProfile: THREE.Vector2[] = [];
    let decalCenterY = H * 0.46;
    let decalBandH = H * 0.22;
    let baseRadiusCm = R;
    let hasSeparateLid = false;

    if (kind === "bottle") {
      // Slim DuneShield transit bottle: straight wall + stepped shoulder + clear Tritan cap
      bodyProfile = [
        new THREE.Vector2(0.001, 0.12),
        new THREE.Vector2(R * 0.86, 0.12),
        new THREE.Vector2(R * 0.97, 0.35),
        new THREE.Vector2(R, 0.75),
        new THREE.Vector2(R, H * 0.805),
        new THREE.Vector2(R * 0.96, H * 0.822),
        new THREE.Vector2(R * 0.83, H * 0.835),
        new THREE.Vector2(R * 0.83, H * 0.875),
      ];
      baseRadiusCm = R;
      decalCenterY = H * 0.44;
      decalBandH = H * 0.22;

      const body = addMesh(group, latheFromProfile(bodyProfile), bodyMat, clipPlane);

      // Stainless collar band under clear cap
      const collar = new THREE.CylinderGeometry(R * 0.845, R * 0.845, H * 0.018, 96, 1, true);
      const collarM = addMesh(group, collar, steelMat, clipPlane);
      collarM.position.y = H * 0.862;

      // Inner stainless neck & rim visible THROUGH clear Tritan lid
      const innerNeckPts = [
        new THREE.Vector2(0.001, H * 0.88),
        new THREE.Vector2(R * 0.6, H * 0.88),
        new THREE.Vector2(R * 0.68, H * 0.9),
        new THREE.Vector2(R * 0.69, H * 0.962),
        new THREE.Vector2(R * 0.64, H * 0.966),
        new THREE.Vector2(R * 0.62, H * 0.9),
      ];
      addMesh(group, latheFromProfile(innerNeckPts, 64), brushedSteelInnerMat, clipPlane, true);

      // Clear Tritan cap shell (no clipping on transparent so refractive surface stays clean unless cut)
      const capPts = [
        new THREE.Vector2(R * 0.85, H * 0.875),
        new THREE.Vector2(R * 0.875, H * 0.885),
        new THREE.Vector2(R * 0.875, H * 0.965),
        new THREE.Vector2(R * 0.85, H * 0.982),
        new THREE.Vector2(R * 0.72, H * 0.993),
        new THREE.Vector2(0.001, H),
      ];
      addMesh(group, latheFromProfile(capPts, 96), clearTritanMat, clipPlane, true);
      // Fine silicone seal ring under cap lip (clipped in section view)
      const seal = addMesh(
        group,
        new THREE.TorusGeometry(R * 0.81, H * 0.004, 12, 64),
        darkPlasticMat,
        clipPlane
      );
      seal.rotation.x = Math.PI / 2;
      seal.position.y = H * 0.877;
      void body;
    } else if (kind === "coffee") {
      // Tapered coffee cup with barista lid, gold clasp and braided wrist strap
      bodyProfile = [
        new THREE.Vector2(0.001, 0.1),
        new THREE.Vector2(R * 0.78, 0.1),
        new THREE.Vector2(R * 0.81, 0.32),
        new THREE.Vector2(R * 0.99, H * 0.845),
        new THREE.Vector2(R, H * 0.86),
      ];
      baseRadiusCm = R * 0.79;
      decalCenterY = H * 0.45;
      decalBandH = H * 0.26;
      addMesh(group, latheFromProfile(bodyProfile), bodyMat, clipPlane);

      const goldMat = new THREE.MeshPhysicalMaterial({
        color: 0xd6b475,
        metalness: 1.0,
        roughness: 0.2,
        envMapIntensity: 1.4,
      });
      const clasp = addMesh(group, new THREE.CylinderGeometry(R * 1.004, R * 1.004, H * 0.022, 96), goldMat, clipPlane);
      clasp.position.y = H * 0.856;

      const lidColor = isDark ? "#1b1d1e" : "#234236";
      const lidMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(lidColor),
        roughness: 0.55,
        metalness: 0.04,
        clearcoat: 0.15,
        bumpMap: powderBump,
        bumpScale: 0.008,
      });
      coffeeLidMatRef.current = lidMat;
      const lidPts = [
        new THREE.Vector2(R * 0.99, H * 0.86),
        new THREE.Vector2(R * 1.02, H * 0.87),
        new THREE.Vector2(R * 1.02, H * 0.91),
        new THREE.Vector2(R * 0.98, H * 0.925),
        new THREE.Vector2(R * 0.97, H * 0.965),
        new THREE.Vector2(R * 0.92, H * 0.99),
        new THREE.Vector2(0.001, H),
      ];
      addMesh(group, latheFromProfile(lidPts), lidMat, clipPlane);

      // Sip spout lip bump on front-left edge
      const spout = new THREE.Mesh(new THREE.SphereGeometry(R * 0.16, 24, 16), lidMat);
      spout.scale.set(1, 0.55, 0.8);
      spout.position.set(-R * 0.35, H * 0.978, R * 0.78);
      group.add(spout);

      // Braided lanyard strap on the right side (x+) with bronze medallion charm
      const strapGroup = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.085, R * 0.018, 16, 40), goldMat);
      ring.position.set(R * 1.05, H * 0.858, 0);
      ring.rotation.y = Math.PI / 2 - 0.25;
      strapGroup.add(ring);

      const braidTex = makeBraidTexture();
      const strapMat = new THREE.MeshPhysicalMaterial({
        map: braidTex,
        bumpMap: braidTex,
        bumpScale: 0.03,
        roughness: 0.78,
        metalness: 0.02,
      });
      const curvePts = [
        new THREE.Vector3(R * 1.12, H * 0.83, 0.0),
        new THREE.Vector3(R * 1.5, H * 0.66, 0.15),
        new THREE.Vector3(R * 1.56, H * 0.32, 0.24),
        new THREE.Vector3(R * 1.32, H * 0.15, 0.22),
        new THREE.Vector3(R * 1.04, H * 0.28, 0.12),
        new THREE.Vector3(R * 1.02, H * 0.72, 0.04),
      ];
      const strapCurve = new THREE.CatmullRomCurve3(curvePts);
      const strapTube = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 96, R * 0.045, 12, false), strapMat);
      strapGroup.add(strapTube);

      // Bronze charm medallion hanging on the loop
      const charmR = R * 0.19;
      const charm = new THREE.Mesh(
        new THREE.CylinderGeometry(charmR, charmR, R * 0.045, 64),
        new THREE.MeshPhysicalMaterial({ color: 0xb99a66, metalness: 0.85, roughness: 0.3, bumpMap: brushedBump, bumpScale: 0.004 })
      );
      charm.rotation.x = Math.PI / 2 - 0.2;
      charm.rotation.z = 0.12;
      charm.position.set(R * 1.34, H * 0.3, 0.32);
      strapGroup.add(charm);
      const charmRim = new THREE.Mesh(new THREE.TorusGeometry(charmR, R * 0.018, 12, 48), goldMat);
      charmRim.position.copy(charm.position);
      charmRim.rotation.copy(charm.rotation);
      charmRim.translateZ(R * 0.024);
      strapGroup.add(charmRim);

      group.add(strapGroup);
      hasSeparateLid = true;
    } else if (kind === "pet") {
      // Straight blush ceramic-coated body + polished steel base ring + 3D kitten lid
      const bodyTopY = H * 0.835;
      bodyProfile = [
        new THREE.Vector2(0.001, 0.1),
        new THREE.Vector2(R * 0.98, 0.1),
        new THREE.Vector2(R, H * 0.055),
        new THREE.Vector2(R, bodyTopY - H * 0.015),
        new THREE.Vector2(R * 0.96, bodyTopY),
        new THREE.Vector2(R * 0.88, H * 0.855),
      ];
      baseRadiusCm = R;
      decalCenterY = H * 0.15; // Signature camel mark sits low above the base rim on this model
      decalBandH = H * 0.12;
      addMesh(group, latheFromProfile(bodyProfile), bodyMat, clipPlane);

      const baseSteel = addMesh(group, new THREE.CylinderGeometry(R * 1.002, R * 0.985, H * 0.05, 96), rimSteelMat, clipPlane);
      baseSteel.position.y = H * 0.025;

      // Kitten head lid (soft matte white silicone)
      const whiteSilicone = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(isCow ? "#f7f7f8" : "#fdfbfa"),
        roughness: 0.56,
        metalness: 0.0,
        clearcoat: 0.12,
        side: THREE.DoubleSide,
      });
      const pinkEarMat = new THREE.MeshPhysicalMaterial({ color: 0xf294b2, roughness: 0.5 });
      const lidWhiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f5f7, roughness: 0.48, clearcoat: 0.3 });

      // Lower lid collar
      const lidCollar = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.9, H * 0.025, 64), lidWhiteMat);
      lidCollar.position.y = H * 0.865;
      group.add(lidCollar);

      // Rounded 3D head
      const headCenterY = H * 0.918;
      const headRx = R * 1.02;
      const headRy = H * 0.068;
      const headRz = R * 0.96;
      const head = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), whiteSilicone);
      head.scale.set(headRx, headRy, headRz);
      head.position.y = headCenterY;
      group.add(head);

      // Rounded ears (lathe teardrop profile)
      const earPts = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(R * 0.28, 0),
        new THREE.Vector2(R * 0.26, H * 0.02),
        new THREE.Vector2(R * 0.15, H * 0.045),
        new THREE.Vector2(R * 0.05, H * 0.062),
        new THREE.Vector2(0.001, H * 0.066),
      ];
      const earGeom = new THREE.LatheGeometry(earPts, 32);
      const innerEarGeom = new THREE.ConeGeometry(R * 0.15, H * 0.042, 24);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeom, whiteSilicone);
        ear.position.set(side * headRx * 0.56, headCenterY + headRy * 0.68, -R * 0.05);
        ear.rotation.z = -side * 0.32;
        ear.scale.set(1, 1, 0.72);
        group.add(ear);

        const innerEar = new THREE.Mesh(innerEarGeom, pinkEarMat);
        innerEar.position.set(side * headRx * 0.565, headCenterY + headRy * 0.98, headRz * 0.26);
        innerEar.rotation.z = -side * 0.32;
        innerEar.scale.set(1, 1, 0.45);
        group.add(innerEar);
      }

      // Face details on +Z front
      const faceZAt = (x: number, yOff: number) => {
        const nx = x / headRx;
        const ny = yOff / headRy;
        return headRz * Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny));
      };
      const darkFeatureMat = new THREE.MeshStandardMaterial({ color: 0x3a2a2e, roughness: 0.45 });
      for (const side of [-1, 1]) {
        const ex = side * headRx * 0.34;
        const ey = H * 0.008;
        const eye = new THREE.Mesh(new THREE.TorusGeometry(R * 0.085, R * 0.015, 10, 24, Math.PI), darkFeatureMat);
        eye.position.set(ex, headCenterY + ey, faceZAt(ex, ey) + 0.02);
        eye.rotation.z = 0; // upper arch ∩ (happy closed eye)
        group.add(eye);

        const blush = new THREE.Mesh(
          new THREE.CircleGeometry(R * 0.085, 24),
          new THREE.MeshBasicMaterial({ color: 0xf6a8bc, transparent: true, opacity: 0.65 })
        );
        const bx = side * headRx * 0.53;
        const by = -headRy * 0.22;
        blush.position.set(bx, headCenterY + by, faceZAt(bx, by) + 0.025);
        group.add(blush);

        // Whiskers
        for (let w = 0; w < 2; w++) {
          const wx = side * headRx * 0.67;
          const wy = -headRy * 0.05 - w * headRy * 0.2;
          const whisk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, R * 0.18, 8), darkFeatureMat);
          whisk.position.set(wx, headCenterY + wy, faceZAt(wx * 0.88, wy) + 0.015);
          whisk.rotation.z = Math.PI / 2 + side * (w === 0 ? 0.18 : -0.18);
          group.add(whisk);
        }
      }
      const nose = new THREE.Mesh(new THREE.SphereGeometry(R * 0.052, 24, 16), pinkEarMat);
      nose.scale.set(1.2, 0.8, 0.7);
      nose.position.set(0, headCenterY - headRy * 0.08, faceZAt(0, -headRy * 0.08) + 0.03);
      group.add(nose);

      // Pink satin bow between ears on top-front
      const bowMat = new THREE.MeshPhysicalMaterial({
        color: 0xee76a2,
        roughness: 0.32,
        clearcoat: 0.4,
      });
      const bowGroup = new THREE.Group();
      const knot = new THREE.Mesh(new THREE.SphereGeometry(R * 0.1, 24, 16), bowMat);
      bowGroup.add(knot);
      for (const side of [-1, 1]) {
        const loop = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), bowMat);
        loop.scale.set(R * 0.22, R * 0.145, R * 0.09);
        loop.position.set(side * R * 0.19, R * 0.03, 0);
        loop.rotation.z = side * 0.32;
        bowGroup.add(loop);
      }
      bowGroup.position.set(0, headCenterY + headRy * 0.86, headRz * 0.68);
      bowGroup.rotation.x = -0.45;
      group.add(bowGroup);
      hasSeparateLid = true;
    } else if (kind === "retro") {
      // Vintage glossy lacquer body with rounded shoulder + mirror chrome dome cap
      const capBaseY = H * 0.865;
      bodyProfile = [
        new THREE.Vector2(0.001, 0.14),
        new THREE.Vector2(R * 0.85, 0.14),
        new THREE.Vector2(R * 0.97, H * 0.025),
        new THREE.Vector2(R, H * 0.05),
        new THREE.Vector2(R * 0.985, H * 0.74),
        new THREE.Vector2(R * 0.97, H * 0.79),
        new THREE.Vector2(R * 0.92, H * 0.83),
        new THREE.Vector2(R * 0.88, capBaseY),
      ];
      baseRadiusCm = R;
      decalCenterY = H * 0.48;
      decalBandH = H * 0.2;
      addMesh(group, latheFromProfile(bodyProfile), bodyMat, clipPlane);

      // Mirror chrome low cylindrical dome cap
      const capPts = [
        new THREE.Vector2(R * 0.89, capBaseY),
        new THREE.Vector2(R * 0.915, capBaseY + H * 0.01),
        new THREE.Vector2(R * 0.915, H * 0.95),
        new THREE.Vector2(R * 0.89, H * 0.975),
        new THREE.Vector2(R * 0.78, H * 0.99),
        new THREE.Vector2(R * 0.5, H * 0.998),
        new THREE.Vector2(0.001, H),
      ];
      addMesh(group, latheFromProfile(capPts), chromeMat, clipPlane);
    } else if (kind === "sport") {
      // Fluted straight body + flat color-matched cap + dark seal ring
      const shoulderY = H * 0.845;
      bodyProfile = [
        new THREE.Vector2(0.001, 0.1),
        new THREE.Vector2(R * 0.95, 0.1),
        new THREE.Vector2(R * 0.99, 0.35),
        new THREE.Vector2(R, H * 0.04),
        new THREE.Vector2(R, shoulderY),
        new THREE.Vector2(R * 0.96, shoulderY + H * 0.012),
        new THREE.Vector2(R * 0.89, shoulderY + H * 0.022),
      ];
      baseRadiusCm = R;
      decalCenterY = H * 0.52;
      decalBandH = H * 0.2;
      const bodyGeo = latheFromProfile(bodyProfile);
      // Subtle vertical flutes on body wall
      const pos = bodyGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const r = Math.hypot(x, z);
        if (r > R * 0.9 && y > H * 0.04 && y < shoulderY - H * 0.02) {
          const ang = Math.atan2(x, z);
          const flute = 1 + 0.006 * Math.cos(ang * 44);
          pos.setX(i, x * flute);
          pos.setZ(i, z * flute);
        }
      }
      bodyGeo.computeVertexNormals();
      addMesh(group, bodyGeo, bodyMat, clipPlane);

      // Dark thin seal ring under flat cap
      const sealRing = addMesh(group, new THREE.CylinderGeometry(R * 0.9, R * 0.9, H * 0.008, 96), darkPlasticMat, clipPlane);
      sealRing.position.y = shoulderY + H * 0.025;

      const capCol = isOmbre ? "#7cc4f2" : colorHex;
      const sportCapMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(capCol),
        roughness: 0.5,
        metalness: 0.02,
        clearcoat: 0.18,
        bumpMap: powderBump,
        bumpScale: 0.006,
      });
      sportCapMatRef.current = sportCapMat;
      const capPts = [
        new THREE.Vector2(R * 0.9, shoulderY + H * 0.028),
        new THREE.Vector2(R * 0.91, shoulderY + H * 0.036),
        new THREE.Vector2(R * 0.91, H * 0.975),
        new THREE.Vector2(R * 0.88, H * 0.992),
        new THREE.Vector2(R * 0.6, H),
        new THREE.Vector2(0.001, H),
      ];
      addMesh(group, latheFromProfile(capPts), sportCapMat, clipPlane);
    } else {
      // Classic 20oz tapered tumbler: oatmeal/matte cone + top & bottom steel rings + clear slider lid
      const collarY = H * 0.86;
      bodyProfile = [
        new THREE.Vector2(0.001, 0.1),
        new THREE.Vector2(R * 0.8, 0.1),
        new THREE.Vector2(R * 0.81, H * 0.038),
        new THREE.Vector2(R * 0.83, H * 0.05),
        new THREE.Vector2(R * 0.995, collarY),
        new THREE.Vector2(R, collarY + H * 0.005),
      ];
      baseRadiusCm = R * 0.8;
      decalCenterY = H * 0.46;
      decalBandH = H * 0.24;
      addMesh(group, latheFromProfile(bodyProfile), bodyMat, clipPlane);

      // Polished stainless bottom ring
      const botRing = addMesh(group, new THREE.CylinderGeometry(R * 0.808, R * 0.795, H * 0.038, 96), rimSteelMat, clipPlane);
      botRing.position.y = H * 0.019;

      // Polished stainless top collar ring
      const topRing = addMesh(group, new THREE.CylinderGeometry(R * 1.004, R * 1.004, H * 0.035, 96), rimSteelMat, clipPlane);
      topRing.position.y = collarY + H * 0.018;
      group.add(topRing);

      // Smoked translucent lid + slider tab
      const smokeMat = new THREE.MeshPhysicalMaterial({
        color: 0x4a525c,
        roughness: 0.12,
        metalness: 0,
        transmission: 0.82,
        thickness: 0.25,
        ior: 1.49,
        side: THREE.DoubleSide,
      });
      const lidPts = [
        new THREE.Vector2(R * 1.01, collarY + H * 0.034),
        new THREE.Vector2(R * 1.015, collarY + H * 0.05),
        new THREE.Vector2(R * 1.01, H * 0.985),
        new THREE.Vector2(R * 0.97, H),
        new THREE.Vector2(0.001, H),
      ];
      addMesh(group, latheFromProfile(lidPts), smokeMat, clipPlane, true);

      const slider = new THREE.Mesh(new THREE.BoxGeometry(R * 0.48, H * 0.018, R * 0.42), darkPlasticMat);
      slider.position.set(0, H * 0.996, R * 0.42);
      group.add(slider);
    }

    // Inner double-wall stainless liner (clipped together with outer shell in cutaway)
    const innerPts = [
      new THREE.Vector2(0.001, H * 0.055),
      new THREE.Vector2(R * 0.7, H * 0.055),
      new THREE.Vector2(R * 0.82, H * 0.085),
      new THREE.Vector2(R * 0.88, H * 0.855),
    ];
    addMesh(group, latheFromProfile(innerPts, 96), brushedSteelInnerMat, clipPlane, true);

    // Cross-section wall-thickness ribbons lying exactly in the cut plane (visible only in cutaway)
    const cutCapGroup = new THREE.Group();
    cutCapGroup.scale.setScalar(1 / H);
    cutCapGroup.rotation.y = CUT_THETA;
    cutCapGroup.position.set(0, 0, 0);
    cutCapGroup.visible = false;
    scene.add(cutCapGroup);
    {
      const rOutAt = makeRadiusAt(bodyProfile);
      const rInAt = makeRadiusAt(innerPts);
      const wallT = R * 0.03;
      const verts: number[] = [];
      const zOff = 0.008;
      const quad = (ax0: number, ax1: number, ay: number, bx0: number, bx1: number, by: number) => {
        verts.push(ax0, ay, zOff, bx0, by, zOff, ax1, ay, zOff);
        verts.push(ax1, ay, zOff, bx0, by, zOff, bx1, by, zOff);
      };
      const steps = 32;
      for (let i = 0; i < steps; i++) {
        const y0 = lerp(H * 0.055, H * 0.855, i / steps);
        const y1 = lerp(H * 0.055, H * 0.855, (i + 1) / steps);
        const ro0 = rOutAt(y0) - 0.02;
        const ro1 = rOutAt(y1) - 0.02;
        const rn0 = rInAt(y0);
        const rn1 = rInAt(y1);
        // Outer wall left / right
        quad(-ro0, -ro0 + wallT, y0, -ro1, -ro1 + wallT, y1);
        quad(ro0 - wallT, ro0, y0, ro1 - wallT, ro1, y1);
        // Inner liner wall left / right (vacuum gap left open between them)
        quad(-rn0, -rn0 + wallT, y0, -rn1, -rn1 + wallT, y1);
        quad(rn0 - wallT, rn0, y0, rn1 - wallT, rn1, y1);
      }
      // Bottom floor cross-section connecting inner vessel base
      const rb = Math.min(rOutAt(H * 0.055), rInAt(H * 0.055) + wallT);
      quad(-rb - wallT, rb + wallT, H * 0.01, -rb, rb, H * 0.055);
      const secGeo = new THREE.BufferGeometry();
      secGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      secGeo.computeVertexNormals();
      const secMat = new THREE.MeshStandardMaterial({
        color: 0xd8b48a,
        metalness: 0.78,
        roughness: 0.32,
        side: THREE.DoubleSide,
      });
      const secMesh = new THREE.Mesh(secGeo, secMat);
      cutCapGroup.add(secMesh);
      cutCapMeshRef.current = cutCapGroup;
    }

    // Physical logo placement per model (kept on clean body zone above steel rings / shoulders)
    let logoWidthCm = R * 0.7;
    if (kind === "bottle") {
      decalCenterY = H * 0.43;
      logoWidthCm = R * 0.76;
    } else if (kind === "coffee") {
      decalCenterY = H * 0.44;
      logoWidthCm = R * 0.68;
    } else if (kind === "pet") {
      decalCenterY = H * 0.17;
      logoWidthCm = R * 0.64;
    } else if (kind === "retro") {
      decalCenterY = H * 0.48;
      logoWidthCm = R * 0.68;
    } else if (kind === "sport") {
      decalCenterY = H * 0.56;
      logoWidthCm = R * 0.68;
    } else {
      decalCenterY = H * 0.45;
      logoWidthCm = R * 0.76;
    }
    decalBandH = logoWidthCm * LOGO_HW_RATIO * 1.95;

    // Curved decal mesh conforming to exact tapered body radius (non-mirrored UV facing +Z)
    const yBot = decalCenterY - decalBandH / 2;
    const yTop = decalCenterY + decalBandH / 2;
    const rAt = makeRadiusAt(bodyProfile);
    const decalOffset = kind === "sport" ? 0.035 : 0.016;
    const rBotD = rAt(yBot) + decalOffset;
    const rTopD = rAt(yTop) + decalOffset;
    const thetaStart = Math.PI * 1.425;
    const thetaLen = Math.PI * 1.15;
    const decalGeo = new THREE.CylinderGeometry(rTopD, rBotD, decalBandH, 96, 1, true, thetaStart, thetaLen);
    decalGeo.userData = {
      rMid: (rBotD + rTopD) / 2,
      bandHCm: decalBandH,
      logoWidthCm,
    };
    const decalMat = new THREE.MeshPhysicalMaterial({
      transparent: true,
      depthWrite: false,
      roughness: 0.38,
      metalness: 0.12,
      envMapIntensity: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.FrontSide,
    });
    decalMatRef.current = decalMat;
    const decalMesh = new THREE.Mesh(decalGeo, decalMat);
    decalMesh.position.y = decalCenterY;
    decalMesh.renderOrder = 3;
    group.add(decalMesh);
    decalMeshRef.current = decalMesh;

    // Tight ground contact shadow sized to actual base radius (in normalized world units)
    const baseNorm = baseRadiusCm / H;
    shadowPlane.scale.set(baseNorm * 4.4, baseNorm * 4.4, 1);

    // Camera fit & interaction
    const halfWidthNorm = (kind === "coffee" ? R * 1.72 : R) / H;
    viewRef.current.halfWidthNorm = halfWidthNorm;
    viewRef.current.tilt = 0.05;
    viewRef.current.tiltTarget = 0.05;
    viewRef.current.zoom = 1;
    viewRef.current.zoomTarget = 1;
    group.rotation.set(0, 0, 0); // logo at u=0.5 faces +Z camera directly

    const computeFitDist = (aspect: number) => {
      const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const vNeed = 0.66 / 0.72; // height fills ~72% of viewport height
      const hNeed = (halfWidthNorm * 1.32) / Math.max(0.4, aspect);
      return Math.max(vNeed, hNeed) / halfTan;
    };

    const view = viewRef.current;
    view.fitDist = computeFitDist(mount.clientWidth / Math.max(1, mount.clientHeight));

    const pointers = new Map<number, { x: number; y: number }>();
    let dragging = false;
    let pinchStartSpan = 0;
    let pinchStartZoom = view.zoomTarget;
    let lastX = 0;
    let lastY = 0;

    const pointerSpan = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
      if (pointers.size === 1) {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        canvas.style.cursor = "grabbing";
      } else if (pointers.size === 2) {
        dragging = false;
        pinchStartSpan = pointerSpan();
        pinchStartZoom = view.zoomTarget;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2 && pinchStartSpan > 0) {
        view.zoomTarget = THREE.MathUtils.clamp((pinchStartZoom * pinchStartSpan) / pointerSpan(), 0.62, 1.65);
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      group.rotation.y += dx * 0.0085;
      view.vel = dx * 0.0085;
      view.tiltTarget = THREE.MathUtils.clamp(view.tiltTarget + dy * 0.0035, -0.3, 0.5);
    };
    const onPointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStartSpan = 0;
      if (pointers.size === 0) {
        dragging = false;
        canvas.style.cursor = "grab";
      } else if (pointers.size === 1) {
        const p = [...pointers.values()][0];
        dragging = true;
        lastX = p.x;
        lastY = p.y;
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      view.zoomTarget = THREE.MathUtils.clamp(view.zoomTarget + e.deltaY * 0.0007, 0.62, 1.65);
    };
    const onDblClick = () => {
      view.zoomTarget = 1;
      view.tiltTarget = 0.05;
      group.rotation.y = 0;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("dblclick", onDblClick);

    const resize = () => {
      const w = Math.max(280, mount.clientWidth || 320);
      const h = Math.max(280, mount.clientHeight || 320);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      view.fitDist = computeFitDist(camera.aspect);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // Dispose helper for group-owned geometries/materials on cleanup
    const disposeGroupResources = () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            const std = m as THREE.MeshStandardMaterial;
            if (m !== bodyMat && m !== decalMat) {
              std.map?.dispose();
              m.dispose();
            }
          }
        }
      });
      bodyMat.map?.dispose();
      bodyMat.dispose();
      decalMat.map?.dispose();
      decalMat.dispose();
      powderBump.dispose();
      brushedBump.dispose();
      ribBump.dispose();
      cutCapGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      scene.remove(cutCapGroup);
      cutCapMeshRef.current = null;
    };
    disposablesRef.current = [{ dispose: disposeGroupResources }];

    let raf = 0;
    const camDir = new THREE.Vector3(0, 0.21, 0.978).normalize();
    const secN = new THREE.Vector3();
    const secX = new THREE.Vector3();
    const secY = new THREE.Vector3();
    const secZ = new THREE.Vector3();
    const secMat4 = new THREE.Matrix4();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (cutawayRef.current) view.vel *= 0.85;
      if (!dragging) {
        if (autoRotateRef.current && !cutawayRef.current) {
          view.vel += (0.0032 - view.vel) * 0.04;
          view.tiltTarget += (0.05 - view.tiltTarget) * 0.012;
        } else {
          view.vel *= 0.92;
        }
        group.rotation.y += view.vel;
      }
      if (cutCapGroup.visible) {
        secN.copy(clipPlane.normal).normalize();
        secZ.copy(secN).negate();
        secY.set(0, 1, 0).applyQuaternion(outerPivot.quaternion);
        secY.addScaledVector(secN, -secY.dot(secN)).normalize();
        secX.crossVectors(secY, secZ).normalize();
        secMat4.makeBasis(secX, secY, secZ);
        cutCapGroup.quaternion.setFromRotationMatrix(secMat4);
      }
      view.tilt += (view.tiltTarget - view.tilt) * 0.08;
      outerPivot.rotation.x = view.tilt;
      view.zoom += (view.zoomTarget - view.zoom) * 0.12;
      const dist = view.fitDist * view.zoom;
      camera.position.copy(camTarget).addScaledVector(camDir, dist);
      camera.lookAt(camTarget);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("dblclick", onDblClick);
      disposablesRef.current.forEach((d) => d.dispose());
      disposablesRef.current = [];
      shadowTex.dispose();
      shadowMat.dispose();
      backdropTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (canvas.parentElement === mount) mount.removeChild(canvas);
      modelGroupRef.current = null;
      bodyMatRef.current = null;
      decalMatRef.current = null;
      decalMeshRef.current = null;
      clipPlaneRef.current = null;
    };
    // Rebuild geometry if core product model / dimensions change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, modelKind, heightCm, diameterCm, webglOk]);

  // Live recolor & custom engraving decal update (debounced)
  useEffect(() => {
    const bodyMat = bodyMatRef.current;
    const decalMat = decalMatRef.current;
    if (!bodyMat || !decalMat) return;

    let cancelled = false;
    const t = setTimeout(async () => {
      const kind = modelKindRef.current;
      const isSteel = colorName.toLowerCase().includes("brushed") || colorHex.toLowerCase() === "#c8ccd0";
      const isOmbre = kind === "sport" && colorName.toLowerCase().includes("ombre");
      const isCow = kind === "pet" && colorName.toLowerCase().includes("cow");

      // Update body physical parameters for finish (no baked fake shading)
      const bodyAlbedo = makeBodyAlbedoTexture(colorHex, isOmbre, isCow);
      bodyMat.map?.dispose();
      bodyMat.map = bodyAlbedo;
      bodyMat.metalness = isSteel ? 0.94 : kind === "retro" ? 0.02 : 0.04;
      bodyMat.roughness = isSteel ? 0.26 : kind === "retro" ? 0.18 : 0.5;
      bodyMat.clearcoat = isSteel ? 0.1 : kind === "retro" ? 1.0 : 0.14;
      bodyMat.clearcoatRoughness = kind === "retro" ? 0.07 : isSteel ? 0.3 : 0.5;
      bodyMat.bumpMap = isSteel ? bodyMat.userData.brushedBump : bodyMat.userData.powderBump;
      bodyMat.bumpScale = isSteel ? 0.01 : kind === "retro" ? 0.002 : 0.004;
      bodyMat.envMapIntensity = isSteel ? 1.25 : kind === "retro" ? 1.1 : 0.65;
      bodyMat.needsUpdate = true;

      const lum = colorLuminance(colorHex);
      if (coffeeLidMatRef.current) {
        coffeeLidMatRef.current.color.set(lum < 0.16 ? "#1b1d1e" : "#234236");
      }
      if (sportCapMatRef.current) {
        sportCapMatRef.current.color.set(isOmbre ? "#7cc4f2" : colorHex);
      }

      // Choose master logo ink color
      let logoSrc =
        isSteel || lum > 0.45
          ? "/images/brand/logo-master-dark.png"
          : "/images/brand/logo-master-white.png";
      let inkColor: string | undefined;
      let metalInk = false;
      if (kind === "coffee") {
        inkColor = isSteel || lum > 0.4 ? "#2b1d12" : undefined;
        logoSrc = inkColor ? "/images/brand/logo-master-dark.png" : "/images/brand/logo-master-white.png";
      } else if (kind === "retro") {
        // Metallic champagne-gold emblem on cream, chrome-silver on deep red/black
        const isCream = lum > 0.55;
        logoSrc = "/images/brand/logo-master-dark.png";
        inkColor = isCream ? "#a8843f" : "#d5d9df";
        metalInk = true;
      } else if (kind === "pet") {
        inkColor = isCow ? "#26272b" : "#5c4147";
        logoSrc = "/images/brand/logo-master-dark.png";
      }

      const ud = (decalMeshRef.current?.geometry.userData ?? {}) as {
        rMid?: number;
        bandHCm?: number;
        logoWidthCm?: number;
      };
      const halfD = diameterCm / 2;
      const arcLenCm = (ud.rMid ?? halfD * 0.95) * Math.PI * 1.15;
      const bandHCm = ud.bandHCm ?? heightCm * 0.22;
      const logoWidthCmResolved = ud.logoWidthCm ?? halfD * 0.65;

      const tex = await makeDecalTexture({
        logoSrc,
        inkColor,
        engravingText,
        metalInk,
        arcLenCm,
        bandHCm,
        logoWidthCm: logoWidthCmResolved,
      });
      if (cancelled) {
        tex.dispose();
        return;
      }
      decalMat.map?.dispose();
      decalMat.map = tex;
      decalMat.metalness = metalInk ? 0.75 : 0.0;
      decalMat.roughness = metalInk ? 0.28 : 0.42;
      decalMat.needsUpdate = true;
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [colorHex, colorName, engravingText, modelKind, productId, heightCm, diameterCm]);

  // Cutaway clipping applied to decal as well so logo never floats in section view
  useEffect(() => {
    const decalMat = decalMatRef.current;
    if (!decalMat) return;
    decalMat.clippingPlanes = cutaway ? [clipPlaneRef.current!] : [];
    decalMat.needsUpdate = true;
  }, [cutaway, productId, colorHex, engravingText]);

  const resetView = () => {
    const view = viewRef.current;
    view.zoomTarget = 1;
    view.tiltTarget = cutaway ? 0.2 : 0.05;
    if (modelGroupRef.current) modelGroupRef.current.rotation.y = 0;
  };

  if (!webglOk) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 text-sm">
        3D view requires WebGL support.
      </div>
    );
  }

  const controlBtn =
    "w-9 h-9 rounded-full border bg-black/60 backdrop-blur-sm flex items-center justify-center transition-colors";

  return (
    <div className="relative w-full h-full select-none">
      <div ref={mountRef} className="absolute inset-0" />

      {/* Dimension callouts (HTML overlay) */}
      {showDimensions && (
        <div className="absolute inset-0 pointer-events-none hidden sm:block">
          <div className="absolute right-2 top-[18%] bottom-[16%] flex items-center gap-2">
            <div className="flex flex-col items-center h-full">
              <div className="w-2 h-px bg-orange-500" />
              <div className="w-px flex-1 bg-orange-500/60" />
              <div className="w-2 h-px bg-orange-500" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-gray-500">Height</span>
              <span className="text-xs font-mono text-orange-500">{heightLabel}</span>
            </div>
          </div>
          <div className="absolute left-[24%] right-[24%] bottom-[7%] flex flex-col items-center gap-1">
            <div className="flex items-center w-full">
              <div className="h-2 w-px bg-orange-500" />
              <div className="h-px flex-1 bg-orange-500/60" />
              <div className="h-2 w-px bg-orange-500" />
            </div>
            <span className="text-xs font-mono text-orange-500">⌀ {diameterLabel}</span>
          </div>
          <div className="absolute left-3 top-3 border border-white/10 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2">
            <span className="block text-[9px] uppercase tracking-widest text-gray-500">Capacity</span>
            <span className="text-xs font-mono text-white">{capacityLabel}</span>
          </div>
          <div className="absolute left-3 bottom-3 border border-white/10 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2">
            <span className="block text-[9px] uppercase tracking-widest text-gray-500">Weight</span>
            <span className="text-xs font-mono text-white">{weightLabel}</span>
          </div>
        </div>
      )}

      {/* Cutaway annotations */}
      {cutaway && (
        <div className="absolute left-3 top-[34%] hidden sm:flex flex-col gap-2 pointer-events-none">
          {["Powder-Coated Shell", "Vacuum Insulation Layer", "316L Inner Vessel"].map((label) => (
            <span
              key={label}
              className="flex items-center gap-2 border border-orange-500/20 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0" />
              <span className="text-[10px] uppercase tracking-widest text-gray-300">{label}</span>
            </span>
          ))}
        </div>
      )}

      {/* Viewer controls */}
      <div
        className={`absolute z-10 flex gap-2 ${
          showDimensions ? "top-3 right-3 flex-row" : "bottom-12 right-3 flex-col"
        }`}
      >
        <button
          onClick={() => setAutoRotate((v) => !v)}
          aria-pressed={autoRotate}
          title={autoRotate ? "Pause rotation" : "Auto-rotate"}
          className={`${controlBtn} ${
            autoRotate
              ? "border-white/10 text-gray-400 hover:text-white hover:border-white/30"
              : "border-orange-500/50 text-orange-500"
          }`}
        >
          {autoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <button
          onClick={() => setCutaway((v) => !v)}
          aria-pressed={cutaway}
          title={cutaway ? "Exit cutaway view" : "Cutaway view — see the double wall"}
          className={`${controlBtn} ${
            cutaway
              ? "border-orange-500/50 text-orange-500"
              : "border-white/10 text-gray-400 hover:text-white hover:border-white/30"
          }`}
        >
          <Layers className="w-4 h-4" />
        </button>
        <button
          onClick={resetView}
          title="Reset view"
          className={`${controlBtn} border-white/10 text-gray-400 hover:text-white hover:border-white/30`}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Hint + current color */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 text-gray-400/80 text-[10px] uppercase tracking-[0.25em] pointer-events-none whitespace-nowrap">
        <RotateCw className="w-3 h-3 text-orange-500 flex-shrink-0" />
        <span className="hidden sm:inline">Drag to rotate · Scroll to zoom — {colorName}</span>
        <span className="sm:hidden">Drag · Pinch to zoom</span>
      </div>
    </div>
  );
}

function colorLuminance(hex: string): number {
  try {
    const n = parseInt(hex.replace("#", ""), 16);
    if (!Number.isFinite(n)) return 0.5;
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  } catch {
    return 0.5;
  }
}
