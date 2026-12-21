"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type BottleSize = "500ml" | "5l" | "18l";
export type CapStyle = "classic" | "sports";

type Props = {
  size: BottleSize;
  capStyle?: CapStyle;
  className?: string;
};

/**
 * High-contrast commercial studio HDRI environment map (black contrast flags + bright vertical softbox strips).
 * Clear PET & glass look photorealistic when grazing angles reflect dark contrast strips next to gleaming white softboxes.
 */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  // Deep cool studio slate-navy base gives clear PET authentic dark-blue Fresnel rim definition
  envScene.background = new THREE.Color(0x030d18);

  const addPanel = (
    color: number,
    intensity: number,
    w: number,
    h: number,
    pos: [number, number, number],
    rot: [number, number, number]
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
  };

  // Primary razor-sharp vertical white softbox strips (left-front & right-side) for iconic bottle specular lines
  addPanel(0xffffff, 6.4, 1.7, 15, [-5.6, 1.2, 4.4], [0, Math.PI / 3.0, 0]);
  addPanel(0xd8f8ff, 5.6, 1.4, 15, [5.8, 1.0, 3.2], [0, -Math.PI / 2.6, 0]);

  // Secondary narrow rim softboxes behind the bottle to light up the clear PET silhouette edges
  addPanel(0x67e8f9, 5.2, 1.5, 14, [-4.5, 1.5, -5.4], [0, Math.PI / 1.35, 0]);
  addPanel(0xffffff, 5.2, 1.5, 14, [4.5, 1.5, -5.4], [0, -Math.PI / 1.35, 0]);

  // Dark studio "black cards" flanking the front softboxes for crisp dark refraction edges
  addPanel(0x07182d, 1.0, 2.8, 14, [-7.2, 0.5, 0.4], [0, Math.PI / 2, 0]);
  addPanel(0x07182d, 1.0, 2.8, 14, [7.2, 0.5, 0.4], [0, -Math.PI / 2, 0]);

  // Overhead studio silk diffuser & cool aqua floor bounce
  addPanel(0xffffff, 3.0, 10, 10, [0, 8.2, 0.5], [Math.PI / 2, 0, 0]);
  addPanel(0xa9ddf7, 1.4, 14, 14, [0, -7.2, 0], [-Math.PI / 2, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.028);
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();
  return rt.texture;
}

/** High-resolution glossy BOPP Kabudho Springs wrap-around label matched to the exact cylinder circumference/height ratio. */
function createKabudhoLabelTexture(
  volumeText: string,
  maxAnisotropy: number,
  cylinderAspect: number
): THREE.CanvasTexture {
  const H = 768;
  const W = Math.round(H * cylinderAspect);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // 1. Rich Kabudho turquoise-cyan BOPP gradient
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0.0, "#1291CC");
  bg.addColorStop(0.24, "#1EA4DD");
  bg.addColorStop(0.5, "#2AB6EA");
  bg.addColorStop(0.76, "#1CA2DC");
  bg.addColorStop(1.0, "#1291CC");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top & bottom film edge highlight/bevel
  const edgeSheen = ctx.createLinearGradient(0, 0, 0, H);
  edgeSheen.addColorStop(0.0, "rgba(255,255,255,0.28)");
  edgeSheen.addColorStop(0.03, "rgba(255,255,255,0.06)");
  edgeSheen.addColorStop(0.14, "rgba(255,255,255,0)");
  edgeSheen.addColorStop(0.88, "rgba(8,35,72,0)");
  edgeSheen.addColorStop(0.97, "rgba(8,35,72,0.12)");
  edgeSheen.addColorStop(1.0, "rgba(8,35,72,0.24)");
  ctx.fillStyle = edgeSheen;
  ctx.fillRect(0, 0, W, H);

  // 2. Crisp white circular medallion (centered at u = 0.5 -> faces +Z)
  const cx = W * 0.5;
  const cy = H * 0.5;
  const medR = H * 0.43;

  ctx.save();
  ctx.shadowColor = "rgba(8, 36, 78, 0.2)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, medR, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  // Subtle crisp inner hairline ring on medallion
  ctx.beginPath();
  ctx.arc(cx, cy, medR - 6, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(20, 120, 185, 0.10)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Water-drop + snow-capped mountain + flowing spring emblem
  const dropCx = cx;
  const dropTopY = cy - 266;
  const dropBotY = cy - 48;
  const dropW = 74;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dropCx, dropTopY);
  ctx.bezierCurveTo(
    dropCx + dropW * 0.46,
    dropTopY + 74,
    dropCx + dropW * 1.12,
    dropBotY - 92,
    dropCx + dropW,
    dropBotY - 46
  );
  ctx.arc(dropCx, dropBotY - 48, dropW, 0.05, Math.PI - 0.05, false);
  ctx.bezierCurveTo(
    dropCx - dropW * 1.12,
    dropBotY - 92,
    dropCx - dropW * 0.46,
    dropTopY + 74,
    dropCx,
    dropTopY
  );
  ctx.closePath();
  ctx.clip();

  // Sky layers inside drop
  ctx.fillStyle = "#DFF3FC";
  ctx.fillRect(dropCx - dropW - 12, dropTopY, dropW * 2 + 24, dropBotY - dropTopY + 30);
  ctx.fillStyle = "#196CB5";
  ctx.fillRect(dropCx - dropW - 12, dropTopY, dropW * 2 + 24, 78);
  ctx.fillStyle = "#09336D";
  ctx.fillRect(dropCx - dropW - 12, dropTopY, dropW * 2 + 24, 42);

  // Mountain peaks
  const baseMtnY = dropBotY - 50;
  ctx.fillStyle = "#529FD4";
  ctx.beginPath();
  ctx.moveTo(dropCx - 86, baseMtnY);
  ctx.lineTo(dropCx - 38, baseMtnY - 56);
  ctx.lineTo(dropCx - 6, baseMtnY - 26);
  ctx.lineTo(dropCx + 30, baseMtnY - 64);
  ctx.lineTo(dropCx + 86, baseMtnY);
  ctx.closePath();
  ctx.fill();

  // Crisp snow caps
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(dropCx - 38, baseMtnY - 56);
  ctx.lineTo(dropCx - 56, baseMtnY - 28);
  ctx.lineTo(dropCx - 34, baseMtnY - 35);
  ctx.lineTo(dropCx - 20, baseMtnY - 28);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(dropCx + 30, baseMtnY - 64);
  ctx.lineTo(dropCx + 8, baseMtnY - 32);
  ctx.lineTo(dropCx + 32, baseMtnY - 40);
  ctx.lineTo(dropCx + 50, baseMtnY - 28);
  ctx.closePath();
  ctx.fill();

  // Flowing highland spring river waves
  ctx.fillStyle = "#88C9E8";
  ctx.fillRect(dropCx - 86, baseMtnY, 172, 80);

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(dropCx - 56, baseMtnY + 18);
  ctx.bezierCurveTo(dropCx - 18, baseMtnY + 6, dropCx + 12, baseMtnY + 32, dropCx + 54, baseMtnY + 16);
  ctx.stroke();

  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(dropCx - 40, baseMtnY + 42);
  ctx.bezierCurveTo(dropCx - 6, baseMtnY + 30, dropCx + 16, baseMtnY + 50, dropCx + 46, baseMtnY + 38);
  ctx.stroke();
  ctx.restore();

  // 4. Sharp brand typography inside medallion
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#082555";
  ctx.font = 'italic 700 116px Georgia, "Times New Roman", serif';
  ctx.fillText("Kabudho", cx, cy + 38);

  ctx.fillStyle = "#145096";
  ctx.font = 'italic 500 50px Georgia, "Times New Roman", serif';
  ctx.fillText("— Springs —", cx, cy + 114);

  // Tapered wave underline
  ctx.strokeStyle = "#114687";
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 142, cy + 154);
  ctx.bezierCurveTo(cx - 54, cy + 144, cx + 36, cy + 170, cx + 142, cy + 152);
  ctx.stroke();

  ctx.fillStyle = "#0A2D5E";
  ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("DRINK  THE  CALM", cx, cy + 206);

  // 5. Crisp white volume mark on left of medallion
  ctx.textAlign = "right";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 72px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(volumeText, cx - medR - 64, H * 0.78);

  // 6. Mineral composition table on right side of label
  const rx = cx + medR + 90;
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.96)";
  ctx.font = '700 25px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("NATURAL HIGHLAND SPRING WATER", rx, H * 0.29);

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = '500 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("Typical Analysis (mg/L)", rx, H * 0.37);

  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rx, H * 0.41);
  ctx.lineTo(rx + 360, H * 0.41);
  ctx.stroke();

  const minerals = [
    ["Calcium (Ca²⁺)", "18.4"],
    ["Magnesium (Mg²⁺)", "6.2"],
    ["Sodium (Na⁺)", "11.0"],
    ["Bicarbonate (HCO₃⁻)", "84.0"],
    ["pH at Source", "7.4"],
  ];
  ctx.font = '500 19px ui-monospace, Menlo, monospace';
  minerals.forEach(([k, v], idx) => {
    const y = H * 0.47 + idx * 34;
    ctx.textAlign = "left";
    ctx.fillText(k, rx, y);
    ctx.textAlign = "right";
    ctx.fillText(v, rx + 360, y);
  });

  // 7. Back-of-bottle EAN barcode & bottling info
  const bx = W * 0.06;
  const by = H * 0.24;
  ctx.fillStyle = "rgba(255,255,255,0.96)";
  ctx.fillRect(bx, by, 210, 260);
  ctx.fillStyle = "#0B2E66";
  for (let i = 0; i < 28; i++) {
    const bw = i % 4 === 0 ? 6 : i % 2 === 0 ? 3 : 4;
    ctx.fillRect(bx + 20 + i * 6.1, by + 24, bw, 178);
  }
  ctx.font = '600 19px ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.fillText("6 161100 408219", bx + 105, by + 232);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Studio floor shadow with realistic dark contact core + cool cyan refractive caustic glow. */
function createCausticShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  // Outer soft studio shadow
  const outer = ctx.createRadialGradient(256, 256, 40, 256, 256, 240);
  outer.addColorStop(0.0, "rgba(2, 10, 20, 0.68)");
  outer.addColorStop(0.36, "rgba(8, 36, 62, 0.36)");
  outer.addColorStop(0.62, "rgba(28, 130, 185, 0.08)");
  outer.addColorStop(1.0, "rgba(28, 130, 185, 0)");
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle bright refractive caustic ring where light passes through the water base
  const caustic = ctx.createRadialGradient(256, 256, 10, 256, 256, 135);
  caustic.addColorStop(0.0, "rgba(103, 232, 249, 0.46)");
  caustic.addColorStop(0.45, "rgba(27, 168, 190, 0.26)");
  caustic.addColorStop(0.75, "rgba(20, 130, 195, 0)");
  ctx.fillStyle = caustic;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** Subdivides a 2D Lathe profile so sculpted ribs and flutes have smooth high-resolution normals. */
function subdivideProfile(points: [number, number][], stepsPerSegment = 4): THREE.Vector2[] {
  const out: THREE.Vector2[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.min(12, Math.ceil(dist * stepsPerSegment * 18)));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push(new THREE.Vector2(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t));
    }
  }
  const last = points[points.length - 1];
  out.push(new THREE.Vector2(last[0], last[1]));
  return out;
}

/** Sculpts dense LatheGeometry with custom 3D ribs, spiral flutes, or petal base dimples. */
function sculptLathe(
  points: [number, number][],
  radialSegments: number,
  displace?: (r: number, y: number, theta: number) => number,
  subdivide = true
): THREE.LatheGeometry {
  const vecs = subdivide ? subdivideProfile(points, 3) : points.map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(vecs, radialSegments);
  if (displace) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 0.002) continue;
      const theta = Math.atan2(z, x);
      const dr = displace(r, y, theta);
      if (dr !== 0) {
        const scale = (r + dr) / r;
        pos.setX(i, x * scale);
        pos.setZ(i, z * scale);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return geo;
}

/** Shared photorealistic material set for Kabudho Springs PET bottles. */
function createBottleMaterials() {
  // Outer crystal-clear PET shell with gleaming specular clearcoat & studio reflections
  const petFront = new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    transparent: true,
    opacity: 0.36,
    roughness: 0.03,
    metalness: 0.06,
    ior: 1.49,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 3.3,
    side: THREE.FrontSide,
    depthWrite: false,
  });

  // Inner back-wall PET refraction pass for deep sapphire/sky-blue grazing edges & rib contrast
  const petBack = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.26,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 0.8,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.9,
    side: THREE.BackSide,
    depthWrite: false,
  });

  // Thick refractive blue PET base tint (visible at bottom of every real PET bottle)
  const baseGlass = new THREE.MeshPhysicalMaterial({
    color: 0x22a8df,
    transparent: true,
    opacity: 0.54,
    roughness: 0.09,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 2.0,
    depthWrite: false,
  });

  // Crystal-clear inner spring water volume
  const water = new THREE.MeshPhysicalMaterial({
    color: 0xaadcf8,
    transparent: true,
    opacity: 0.20,
    roughness: 0.05,
    metalness: 0.02,
    ior: 1.333,
    clearcoat: 0.9,
    envMapIntensity: 1.5,
    depthWrite: false,
  });

  // Bright curved waterline meniscus highlight + deep refraction underside
  const meniscusRim = new THREE.MeshPhysicalMaterial({
    color: 0xeefbff,
    transparent: true,
    opacity: 0.78,
    roughness: 0.02,
    metalness: 0.12,
    clearcoat: 1.0,
    envMapIntensity: 2.4,
  });

  const meniscusUnder = new THREE.MeshPhysicalMaterial({
    color: 0x1e6eb0,
    transparent: true,
    opacity: 0.36,
    roughness: 0.08,
    metalness: 0.05,
    depthWrite: false,
  });

  // Deep cobalt-blue moulded HDPE cap plastic
  const capBlue = new THREE.MeshPhysicalMaterial({
    color: 0x0f3d9e,
    roughness: 0.21,
    metalness: 0.04,
    clearcoat: 0.78,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.4,
  });

  // Translucent cobalt sports cap flip-top hood
  const sportsHood = new THREE.MeshPhysicalMaterial({
    color: 0x3b76e0,
    transparent: true,
    opacity: 0.68,
    roughness: 0.1,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.8,
  });

  // Micro condensation droplets
  const droplet = new THREE.MeshPhysicalMaterial({
    color: 0xeefaff,
    transparent: true,
    opacity: 0.72,
    roughness: 0.02,
    metalness: 0.05,
    clearcoat: 1.0,
    envMapIntensity: 2.6,
  });

  return { petFront, petBack, baseGlass, water, meniscusRim, meniscusUnder, capBlue, sportsHood, droplet };
}

/** Adds both FrontSide and BackSide glass shells so the bottle has true refracted rim depth. */
function addDualGlassBody(
  root: THREE.Group,
  geo: THREE.LatheGeometry,
  mats: ReturnType<typeof createBottleMaterials>
) {
  const backMesh = new THREE.Mesh(geo, mats.petBack);
  backMesh.scale.set(0.992, 0.996, 0.992);
  backMesh.renderOrder = 1;
  root.add(backMesh);

  const frontMesh = new THREE.Mesh(geo, mats.petFront);
  frontMesh.renderOrder = 3;
  root.add(frontMesh);
}

/** Adds a realistic curved waterline meniscus (surface disc + bright rim + deep cyan refraction under-ring). */
function addMeniscus(
  root: THREE.Group,
  radius: number,
  y: number,
  mats: ReturnType<typeof createBottleMaterials>
) {
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.0085, 12, 64), mats.meniscusRim);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = y;
  rim.renderOrder = 2;
  root.add(rim);

  const under = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.995, 0.014, 10, 64), mats.meniscusUnder);
  under.rotation.x = Math.PI / 2;
  under.position.y = y - 0.014;
  under.renderOrder = 2;
  root.add(under);

  // Subtle concave surface disc
  const surfGeo = sculptLathe(
    [
      [0.0, y - 0.008],
      [radius * 0.72, y - 0.006],
      [radius * 0.94, y - 0.001],
      [radius, y + 0.007],
    ],
    48,
    undefined,
    false
  );
  const surf = new THREE.Mesh(surfGeo, mats.water);
  surf.renderOrder = 2;
  root.add(surf);
}

/** Adds subtle chilled micro-condensation droplets organically onto the bottle surface. */
function addCondensation(
  root: THREE.Group,
  mat: THREE.Material,
  samples: { r: number; y: number; theta: number; scale: number }[]
) {
  const geo = new THREE.SphereGeometry(0.012, 8, 8);
  const inst = new THREE.InstancedMesh(geo, mat, samples.length);
  const dummy = new THREE.Object3D();
  samples.forEach((s, i) => {
    dummy.position.set(Math.cos(s.theta) * s.r, s.y, Math.sin(s.theta) * s.r);
    dummy.rotation.set(0, -s.theta, 0);
    dummy.scale.set(s.scale * 0.55, s.scale * 1.15, s.scale * 0.9);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.renderOrder = 4;
  root.add(inst);
}

/** Builds a ribbed cobalt-blue screw cap with vertical grip knurling + tamper-evident neck ring. */
function buildRibbedCap(radius: number, height: number, mat: THREE.Material, ribs = 48): THREE.Group {
  const g = new THREE.Group();
  const capGeo = new THREE.CylinderGeometry(radius, radius * 1.012, height, 80, 6);
  const pos = capGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > radius * 0.85 && Math.abs(y) < height * 0.42) {
      const theta = Math.atan2(z, x);
      const bump = 0.0085 * Math.sin(theta * ribs);
      const s = (r + bump) / r;
      pos.setX(i, x * s);
      pos.setZ(i, z * s);
    }
  }
  pos.needsUpdate = true;
  capGeo.computeVertexNormals();
  g.add(new THREE.Mesh(capGeo, mat));

  // Beveled top rim of cap
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, radius * 0.06, 12, 48), mat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = height * 0.48;
  g.add(topRim);

  // Tamper-evident breakaway security collar below cap
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.05, radius * 1.07, height * 0.24, 48), mat);
  collar.position.y = -height * 0.64;
  g.add(collar);

  return g;
}

/** Builds a realistic sports flip-top cap (matching the 500 ml sports photo). */
function buildSportsCap(radius: number, mat: THREE.Material, hoodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(buildRibbedCap(radius, 0.145, mat, 34));

  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.84, radius * 0.98, 0.075, 48), mat);
  shoulder.position.y = 0.105;
  g.add(shoulder);

  // Moulded drinking spout nozzle
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.30, radius * 0.40, 0.10, 28), mat);
  spout.position.set(0.012, 0.175, 0.02);
  g.add(spout);

  // Hinged translucent blue dust-cover hood
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.84, 0.125, 40), hoodMat);
  hood.position.set(0, 0.17, 0);
  g.add(hood);

  const hoodTop = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.72, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.35), hoodMat);
  hoodTop.scale.y = 0.38;
  hoodTop.position.set(0, 0.228, 0);
  g.add(hoodTop);

  return g;
}

/** Builds an ergonomic flat-profile cobalt carry handle flush with the 5 L neck collar. */
function build5LHandle(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  // Flush injection-moulded neck locking ring seated cleanly below the cap
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.242, 0.058, 48), mat);
  collar.position.y = 0.845;
  g.add(collar);

  // Sleek thin-profile ergonomic carry strap pivoting from the neck collar (tilted slightly back for natural silhouette)
  const strapGroup = new THREE.Group();
  strapGroup.position.y = 0.845;
  strapGroup.rotation.x = -0.16;

  const shape = new THREE.Shape();
  shape.moveTo(-0.238, 0.0);
  shape.bezierCurveTo(-0.295, 0.10, -0.325, 0.29, -0.215, 0.365);
  shape.bezierCurveTo(-0.10, 0.405, 0.10, 0.405, 0.215, 0.365);
  shape.bezierCurveTo(0.325, 0.29, 0.295, 0.10, 0.238, 0.0);
  shape.lineTo(0.205, 0.0);
  shape.bezierCurveTo(0.255, 0.10, 0.28, 0.26, 0.185, 0.325);
  // Subtle ergonomic finger scallops under the grip bar
  shape.bezierCurveTo(0.11, 0.355, 0.055, 0.34, 0.0, 0.355);
  shape.bezierCurveTo(-0.055, 0.34, -0.11, 0.355, -0.185, 0.325);
  shape.bezierCurveTo(-0.28, 0.26, -0.255, 0.10, -0.205, 0.0);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 4,
    curveSegments: 32,
  });
  extrudeGeo.translate(0, 0, -0.014);
  strapGroup.add(new THREE.Mesh(extrudeGeo, mat));
  g.add(strapGroup);
  return g;
}

/** Deterministic pseudo-random helper so condensation droplets stay consistent across renders. */
function seeded(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Constructs one of the 3 photorealistic Kabudho Springs 3D bottles. */
function buildBottle(size: BottleSize, capStyle: CapStyle, maxAnisotropy: number): THREE.Group {
  const root = new THREE.Group();
  const mats = createBottleMaterials();

  if (size === "500ml") {
    const profile: [number, number][] = [
      [0.0, -1.06],
      [0.185, -1.06],
      [0.265, -1.01],
      [0.296, -0.91],
      [0.30, -0.70],
      [0.288, -0.50],
      [0.252, -0.34], // sleek contoured waist
      [0.278, -0.20],
      [0.302, -0.12], // lower label shoulder
      [0.298, 0.35],  // upper label shoulder
      [0.308, 0.42],
      [0.30, 0.55],
      [0.272, 0.70],
      [0.205, 0.84],
      [0.138, 0.93],
      [0.118, 0.97],
      [0.118, 1.04],
    ];

    const bodyGeo = sculptLathe(profile, 96, (_r, y, theta) => {
      // Sculpted ergonomic teardrop grip flutes on lower body (photos 4 & 5)
      if (y > -0.82 && y < -0.26) {
        const env = Math.sin(((y + 0.82) / 0.56) * Math.PI);
        const flute = Math.pow(Math.max(0, Math.cos(theta * 6)), 2.4);
        return -0.026 * env * flute;
      }
      // Subtle horizontal structural ring just above label
      if (y > 0.38 && y < 0.44) {
        return -0.008 * Math.sin(((y - 0.38) / 0.06) * Math.PI);
      }
      // 5-petal dimpled PET base
      if (y <= -0.86 && y > -1.01) {
        const env = Math.sin(((y + 1.01) / 0.15) * Math.PI);
        return -0.018 * env * Math.cos(theta * 5);
      }
      return 0;
    });
    addDualGlassBody(root, bodyGeo, mats);

    // Thick blue refracted 5-petal base
    const baseGeo = sculptLathe(
      [
        [0.0, -1.055],
        [0.185, -1.052],
        [0.26, -1.00],
        [0.285, -0.91],
      ],
      64,
      (_r, _y, theta) => -0.014 * Math.cos(theta * 5),
      false
    );
    const baseMesh = new THREE.Mesh(baseGeo, mats.baseGlass);
    baseMesh.renderOrder = 2;
    root.add(baseMesh);

    // Inner water fill + crisp meniscus at y = 0.62
    const waterProfile: [number, number][] = [
      [0.0, -1.01],
      [0.245, -0.99],
      [0.28, -0.80],
      [0.265, -0.50],
      [0.236, -0.34],
      [0.28, -0.12],
      [0.28, 0.36],
      [0.284, 0.55],
      [0.256, 0.68],
    ];
    const waterMesh = new THREE.Mesh(sculptLathe(waterProfile, 64, undefined, false), mats.water);
    waterMesh.renderOrder = 1;
    root.add(waterMesh);
    addMeniscus(root, 0.258, 0.68, mats);

    // Glossy BOPP Kabudho Springs wrap label
    const labelTex = createKabudhoLabelTexture("500 ml", maxAnisotropy, (2 * Math.PI * 0.303) / 0.46);
    const labelMat = new THREE.MeshPhysicalMaterial({
      map: labelTex,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.9,
    });
    const labelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.303, 0.305, 0.46, 96, 1, true), labelMat);
    labelMesh.position.y = 0.115;
    labelMesh.rotation.y = Math.PI;
    labelMesh.renderOrder = 4;
    root.add(labelMesh);

    // Clear PET neck ring
    const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.011, 12, 48), mats.petFront);
    neckRing.rotation.x = Math.PI / 2;
    neckRing.position.y = 0.955;
    root.add(neckRing);

    // Subtle chilled condensation droplets on shoulder & lower waist
    const drops: { r: number; y: number; theta: number; scale: number }[] = [];
    for (let i = 0; i < 42; i++) {
      const upper = i < 20;
      const y = upper ? 0.42 + seeded(i) * 0.22 : -0.80 + seeded(i) * 0.56;
      const r = upper ? 0.30 - (y - 0.42) * 0.14 : 0.286;
      drops.push({ r, y, theta: seeded(i + 99) * Math.PI * 2, scale: 0.65 + seeded(i + 200) * 0.9 });
    }
    addCondensation(root, mats.droplet, drops);

    const cap =
      capStyle === "sports"
        ? buildSportsCap(0.132, mats.capBlue, mats.sportsHood)
        : buildRibbedCap(0.132, 0.16, mats.capBlue, 48);
    cap.position.y = 1.075;
    root.add(cap);
  } else if (size === "5l") {
    // 5 L jug with pronounced spiral shoulder ribs, deep horizontal lower ribs & moulded handle (photo 1)
    const profile: [number, number][] = [
      [0.0, -1.0],
      [0.42, -1.0],
      [0.56, -0.95],
      [0.62, -0.86],
      [0.63, -0.28], // lower ribbed barrel
      [0.615, -0.25], // label recess
      [0.615, 0.29],
      [0.642, 0.35],
      [0.625, 0.48],
      [0.555, 0.60],
      [0.42, 0.72],
      [0.255, 0.805],
      [0.195, 0.845],
      [0.195, 0.92],
    ];

    const bodyGeo = sculptLathe(profile, 108, (_r, y, theta) => {
      // 5 deep horizontal reinforcement rings on lower barrel (photo 1)
      if (y > -0.83 && y < -0.30) {
        const env = Math.sin(((y + 0.83) / 0.53) * Math.PI);
        return -0.030 * Math.pow(Math.abs(Math.sin(((y + 0.83) / 0.53) * Math.PI * 5)), 1.35) * (0.65 + 0.35 * env);
      }
      // 10 crisp swept spiral shoulder ribs (photo 1)
      if (y > 0.36 && y < 0.76) {
        const env = Math.sin(((y - 0.36) / 0.40) * Math.PI);
        return 0.034 * env * Math.sin(theta * 10 + y * 12.5);
      }
      // 5-petal base indentations
      if (y <= -0.88 && y > -0.99) {
        return -0.016 * Math.cos(theta * 5);
      }
      return 0;
    });
    addDualGlassBody(root, bodyGeo, mats);

    // Thick blue refracted base ring
    const baseGeo = sculptLathe(
      [
        [0.0, -0.995],
        [0.42, -0.992],
        [0.55, -0.94],
        [0.60, -0.87],
      ],
      64,
      (_r, _y, theta) => -0.014 * Math.cos(theta * 5),
      false
    );
    const baseMesh = new THREE.Mesh(baseGeo, mats.baseGlass);
    baseMesh.renderOrder = 2;
    root.add(baseMesh);

    // Inner water fill + crisp meniscus at y = 0.62
    const waterProfile: [number, number][] = [
      [0.0, -0.95],
      [0.54, -0.91],
      [0.59, -0.78],
      [0.59, 0.34],
      [0.58, 0.48],
      [0.50, 0.62],
    ];
    const waterMesh = new THREE.Mesh(sculptLathe(waterProfile, 64, undefined, false), mats.water);
    waterMesh.renderOrder = 1;
    root.add(waterMesh);
    addMeniscus(root, 0.502, 0.62, mats);

    // Glossy BOPP 5 L label
    const labelTex = createKabudhoLabelTexture("5 L", maxAnisotropy, (2 * Math.PI * 0.622) / 0.53);
    const labelMat = new THREE.MeshPhysicalMaterial({
      map: labelTex,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.9,
    });
    const labelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.622, 0.622, 0.53, 96, 1, true), labelMat);
    labelMesh.position.y = 0.02;
    labelMesh.rotation.y = Math.PI;
    labelMesh.renderOrder = 4;
    root.add(labelMesh);

    // Cobalt ribbed screw cap + flush moulded ergonomic handle
    const cap = buildRibbedCap(0.208, 0.165, mats.capBlue, 44);
    cap.position.y = 0.955;
    root.add(cap);
    root.add(build5LHandle(mats.capBlue));
  } else {
    // 18 L dispenser carboy with chamfered spiral shoulder & deep horizontal wave ribs (photo 2)
    const profile: [number, number][] = [
      [0.0, -1.03],
      [0.52, -1.03],
      [0.66, -0.97],
      [0.72, -0.84],
      [0.715, -0.17],
      [0.692, -0.12], // label recess
      [0.692, 0.40],
      [0.732, 0.46],
      [0.72, 0.58],
      [0.62, 0.70],
      [0.44, 0.82],
      [0.23, 0.92],
      [0.185, 0.97],
      [0.185, 1.04],
    ];

    const bodyGeo = sculptLathe(profile, 112, (_r, y, theta) => {
      // 6 pronounced woven/wave horizontal ribs on lower barrel (photo 2)
      if (y > -0.82 && y < -0.18) {
        const env = Math.sin(((y + 0.82) / 0.64) * Math.PI);
        const horiz = 0.024 * Math.sin(y * 38);
        const weave = 0.012 * Math.sin(theta * 10 + y * 19);
        return (0.45 + 0.55 * env) * (horiz + weave);
      }
      // 12 bold diagonal spiral ribs on conical dome shoulder (photo 2)
      if (y > 0.47 && y < 0.87) {
        const env = Math.sin(((y - 0.47) / 0.40) * Math.PI);
        return 0.028 * env * Math.sin(theta * 12 + y * 10.5);
      }
      return 0;
    });
    addDualGlassBody(root, bodyGeo, mats);

    // Thick aqua-blue dispenser base refraction
    const baseGeo = sculptLathe(
      [
        [0.0, -1.022],
        [0.52, -1.018],
        [0.65, -0.96],
        [0.70, -0.86],
      ],
      64,
      undefined,
      false
    );
    const baseMesh = new THREE.Mesh(baseGeo, mats.baseGlass);
    baseMesh.renderOrder = 2;
    root.add(baseMesh);

    // Inner water fill + crisp meniscus at y = 0.70
    const waterProfile: [number, number][] = [
      [0.0, -0.98],
      [0.63, -0.93],
      [0.68, -0.80],
      [0.68, 0.46],
      [0.665, 0.58],
      [0.57, 0.70],
    ];
    const waterMesh = new THREE.Mesh(sculptLathe(waterProfile, 64, undefined, false), mats.water);
    waterMesh.renderOrder = 1;
    root.add(waterMesh);
    addMeniscus(root, 0.572, 0.70, mats);

    // Glossy BOPP 18 L label
    const labelTex = createKabudhoLabelTexture("18 L", maxAnisotropy, (2 * Math.PI * 0.699) / 0.51);
    const labelMat = new THREE.MeshPhysicalMaterial({
      map: labelTex,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.9,
    });
    const labelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.699, 0.699, 0.51, 96, 1, true), labelMat);
    labelMesh.position.y = 0.14;
    labelMesh.rotation.y = Math.PI;
    labelMesh.renderOrder = 4;
    root.add(labelMesh);

    // Wide cobalt dispenser cap with peel-seal top rim & tamper neck collar
    const capGroup = new THREE.Group();
    capGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.206, 0.21, 56), mats.capBlue));
    const capTop = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.016, 12, 48), mats.capBlue);
    capTop.rotation.x = Math.PI / 2;
    capTop.position.y = 0.10;
    capGroup.add(capTop);
    const sealRecess = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.012, 36), mats.sportsHood);
    sealRecess.position.y = 0.104;
    capGroup.add(sealRecess);
    const capCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.216, 0.222, 0.045, 48), mats.capBlue);
    capCollar.position.y = -0.115;
    capGroup.add(capCollar);
    capGroup.position.y = 1.08;
    root.add(capGroup);
  }

  return root;
}

/** Properly disposes every geometry, material, and texture inside a Three.js Object3D tree. */
function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.InstancedMesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!m) continue;
        if ("map" in m && m.map instanceof THREE.Texture) m.map.dispose();
        m.dispose();
      }
    }
  });
}

/**
 * Interactive photorealistic 3D Kabudho Springs water bottle stage.
 * - Drag horizontally to rotate 360° with smooth inertia
 * - Continuous gentle spin & float ALWAYS runs (even when prefers-reduced-motion is set)
 * - Gracefully falls back if WebGL is unavailable
 */
export default function WaterBottle3D({ size, capStyle = "classic", className = "" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef<{
    scene: THREE.Scene | null;
    renderer: THREE.WebGLRenderer | null;
    bottleHolder: THREE.Group | null;
    activeBottle: THREE.Group | null;
    targetScale: number;
    currentScale: number;
    rotY: number;
    velY: number;
    dragging: boolean;
    lastX: number;
  }>({
    scene: null,
    renderer: null,
    bottleHolder: null,
    activeBottle: null,
    targetScale: 1,
    currentScale: 0.84,
    rotY: -0.06,
    velY: 0,
    dragging: false,
    lastX: 0,
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(29, Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight), 0.1, 40);
    camera.position.set(0, 0.08, 5.25);
    camera.lookAt(0, 0.02, 0);

    // Commercial studio three-point lighting
    scene.add(new THREE.HemisphereLight(0xf6fcff, 0x99c8e6, 0.65));

    const key = new THREE.DirectionalLight(0xffffff, 1.55);
    key.position.set(3.5, 4.8, 4.4);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x6bd0ff, 1.35);
    rim.position.set(-4.2, 2.8, -3.2);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0xd9f2ff, 0.55);
    fill.position.set(-2.6, -0.8, 4.0);
    scene.add(fill);

    // Grounded refractive caustic + studio contact shadow
    const shadowTex = createCausticShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 2.35), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.07;
    scene.add(shadowPlane);

    const holder = new THREE.Group();
    scene.add(holder);

    const s = stateRef.current;
    s.scene = scene;
    s.renderer = renderer;
    s.bottleHolder = holder;

    const firstBottle = buildBottle(size, capStyle, renderer.capabilities.getMaxAnisotropy());
    holder.add(firstBottle);
    s.activeBottle = firstBottle;
    s.currentScale = 0.85;
    s.targetScale = 1;

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.position.z = w < 380 ? 5.85 : 5.25;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const dom = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      s.dragging = true;
      s.lastX = e.clientX;
      s.velY = 0;
      dom.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!s.dragging) return;
      const dx = e.clientX - s.lastX;
      s.lastX = e.clientX;
      const delta = dx * 0.0115;
      s.rotY += delta;
      s.velY = delta;
    };
    const onUp = (e: PointerEvent) => {
      s.dragging = false;
      dom.releasePointerCapture?.(e.pointerId);
    };
    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerup", onUp);
    dom.addEventListener("pointercancel", onUp);

    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;

      if (!s.dragging) {
        s.rotY += s.velY + dt * 0.4;
        s.velY *= Math.pow(0.08, dt);
      }

      s.currentScale += (s.targetScale - s.currentScale) * Math.min(1, dt * 10);
      holder.scale.setScalar(s.currentScale);

      const t = now * 0.001;
      holder.position.y = Math.sin(t * 1.45) * 0.038;
      holder.rotation.y = s.rotY;
      holder.rotation.z = Math.sin(t * 0.7) * 0.015;

      const shadowScale = 1 - Math.sin(t * 1.45) * 0.04;
      shadowPlane.scale.setScalar(shadowScale);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerup", onUp);
      dom.removeEventListener("pointercancel", onUp);
      if (s.activeBottle) {
        holder.remove(s.activeBottle);
        disposeObject(s.activeBottle);
        s.activeBottle = null;
      }
      shadowPlane.geometry.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (dom.parentNode === host) host.removeChild(dom);
      s.scene = null;
      s.renderer = null;
      s.bottleHolder = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const s = stateRef.current;
    if (!s.bottleHolder || !s.renderer) return;

    if (s.activeBottle) {
      s.bottleHolder.remove(s.activeBottle);
      disposeObject(s.activeBottle);
    }

    const next = buildBottle(size, capStyle, s.renderer.capabilities.getMaxAnisotropy());
    s.bottleHolder.add(next);
    s.activeBottle = next;
    s.rotY = -0.68;
    s.velY = 0.088;
    s.currentScale = 0.82;
    s.targetScale = 1;
  }, [size, capStyle]);

  if (webglFailed) {
    const label = size === "500ml" ? "500 ml" : size === "5l" ? "5 L" : "18 L";
    return (
      <div className={"flex flex-col items-center justify-center rounded-2xl bg-[#E6F4F8] p-8 text-center " + className}>
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-sm">
          <span className="font-display text-[22px] italic text-[#0B2545]">{label}</span>
        </div>
        <p className="mt-4 font-display text-[22px] text-[#0B2545]">Kabudho Springs</p>
        <p className="label mt-1 text-[#103A6E]">Drink the calm · {label}</p>
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className={"relative h-full w-full cursor-grab select-none touch-pan-y active:cursor-grabbing " + className}
      aria-label={"Interactive 3D Kabudho Springs " + size + " water bottle. Drag horizontally to rotate."}
      role="img"
      data-water-3d={size}
    />
  );
}
