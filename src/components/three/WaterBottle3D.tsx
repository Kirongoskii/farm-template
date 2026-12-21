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

/** Procedural studio environment map so translucent PET & glossy caps catch clean photography reflections with zero network assets. */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xeaf5fc);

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

  // Tall left & right softbox strips for crisp vertical PET bottle highlights
  addPanel(0xffffff, 2.2, 3.2, 11, [-6.5, 1.5, 3.5], [0, Math.PI / 2.6, 0]);
  addPanel(0xdcf3ff, 1.9, 2.8, 11, [6.5, 1.0, 2.8], [0, -Math.PI / 2.4, 0]);
  // Overhead bright studio diffuser
  addPanel(0xffffff, 1.7, 9, 9, [0, 7.5, 0], [Math.PI / 2, 0, 0]);
  // Back-rim cool accent strip
  addPanel(0x9ed8f8, 1.5, 6, 9, [0, 2.0, -7.5], [0, 0, 0]);
  // Warm subtle floor bounce
  addPanel(0xf5f9fc, 0.9, 12, 12, [0, -6.5, 0], [-Math.PI / 2, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.035);
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();
  return rt.texture;
}

/** High-resolution procedural Kabudho Springs wrap-around label matching the product photos. */
function createKabudhoLabelTexture(volumeText: string, maxAnisotropy: number, cylinderAspect: number): THREE.CanvasTexture {
  const H = 512;
  const W = Math.round(H * cylinderAspect);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // 1. Vibrant turquoise-cyan background band with subtle studio lighting gradient
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0.0, "#1595D0");
  bg.addColorStop(0.25, "#1FA5DD");
  bg.addColorStop(0.5, "#28B2E8");
  bg.addColorStop(0.75, "#1DA2DA");
  bg.addColorStop(1.0, "#1595D0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top/bottom sheen bars
  const vSheen = ctx.createLinearGradient(0, 0, 0, H);
  vSheen.addColorStop(0, "rgba(255,255,255,0.16)");
  vSheen.addColorStop(0.14, "rgba(255,255,255,0)");
  vSheen.addColorStop(0.86, "rgba(0,40,85,0)");
  vSheen.addColorStop(1, "rgba(0,40,85,0.14)");
  ctx.fillStyle = vSheen;
  ctx.fillRect(0, 0, W, H);

  // 2. Center white circular medallion (centered at u=0.5, which faces +Z when cylinder is rotated PI)
  const cx = W * 0.5;
  const cy = H * 0.5;
  const medR = H * 0.435;

  ctx.save();
  ctx.shadowColor = "rgba(8, 45, 92, 0.16)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, medR, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  // 3. Water-drop + snow-capped mountain + spring river emblem at top of medallion
  const dropCx = cx;
  const dropTopY = cy - 166;
  const dropBotY = cy - 30;
  const dropW = 46;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dropCx, dropTopY);
  ctx.bezierCurveTo(
    dropCx + dropW * 0.48,
    dropTopY + 46,
    dropCx + dropW * 1.12,
    dropBotY - 58,
    dropCx + dropW,
    dropBotY - 28
  );
  ctx.arc(dropCx, dropBotY - 30, dropW, 0.05, Math.PI - 0.05, false);
  ctx.bezierCurveTo(
    dropCx - dropW * 1.12,
    dropBotY - 58,
    dropCx - dropW * 0.48,
    dropTopY + 46,
    dropCx,
    dropTopY
  );
  ctx.closePath();
  ctx.clip();

  // Upper drop sky layers (dark navy apex, cobalt band, pale blue sky)
  ctx.fillStyle = "#DDF1FA";
  ctx.fillRect(dropCx - dropW - 8, dropTopY, dropW * 2 + 16, dropBotY - dropTopY + 20);

  ctx.fillStyle = "#1D70B8";
  ctx.fillRect(dropCx - dropW - 8, dropTopY, dropW * 2 + 16, 48);

  ctx.fillStyle = "#0B3A77";
  ctx.fillRect(dropCx - dropW - 8, dropTopY, dropW * 2 + 16, 26);

  // Mountain peaks
  const baseMtnY = dropBotY - 32;
  ctx.fillStyle = "#5DA7D8";
  ctx.beginPath();
  ctx.moveTo(dropCx - 54, baseMtnY);
  ctx.lineTo(dropCx - 24, baseMtnY - 34);
  ctx.lineTo(dropCx - 4, baseMtnY - 16);
  ctx.lineTo(dropCx + 18, baseMtnY - 40);
  ctx.lineTo(dropCx + 54, baseMtnY);
  ctx.closePath();
  ctx.fill();

  // Snow highlights on mountain slopes
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(dropCx - 24, baseMtnY - 34);
  ctx.lineTo(dropCx - 35, baseMtnY - 18);
  ctx.lineTo(dropCx - 22, baseMtnY - 22);
  ctx.lineTo(dropCx - 14, baseMtnY - 18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(dropCx + 18, baseMtnY - 40);
  ctx.lineTo(dropCx + 5, baseMtnY - 20);
  ctx.lineTo(dropCx + 19, baseMtnY - 25);
  ctx.lineTo(dropCx + 30, baseMtnY - 18);
  ctx.closePath();
  ctx.fill();

  // Flowing spring water waves at bottom of drop
  ctx.fillStyle = "#91CCE9";
  ctx.fillRect(dropCx - 54, baseMtnY, 108, 52);

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(dropCx - 34, baseMtnY + 12);
  ctx.bezierCurveTo(dropCx - 12, baseMtnY + 4, dropCx + 8, baseMtnY + 20, dropCx + 34, baseMtnY + 10);
  ctx.stroke();

  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(dropCx - 24, baseMtnY + 26);
  ctx.bezierCurveTo(dropCx - 4, baseMtnY + 19, dropCx + 10, baseMtnY + 32, dropCx + 28, baseMtnY + 24);
  ctx.stroke();
  ctx.restore();

  // 4. Brand wordmark inside white circle
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#0D346E";
  ctx.font = 'italic 700 72px Georgia, "Times New Roman", serif';
  ctx.fillText("Kabudho", cx, cy + 24);

  ctx.fillStyle = "#165296";
  ctx.font = 'italic 500 32px Georgia, "Times New Roman", serif';
  ctx.fillText("— Springs —", cx, cy + 72);

  // Subtle navy wave underline
  ctx.strokeStyle = "#144B8C";
  ctx.lineWidth = 4.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 88, cy + 96);
  ctx.bezierCurveTo(cx - 34, cy + 90, cx + 22, cy + 107, cx + 88, cy + 95);
  ctx.stroke();

  // Tagline
  ctx.fillStyle = "#18477D";
  ctx.font = '600 18px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("DRINK  THE  CALM", cx, cy + 128);

  // 5. Crisp white volume text on the left of the medallion
  ctx.textAlign = "right";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '600 46px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(volumeText, cx - medR - 42, H * 0.78);

  // 6. Clean side micro-copy on the right of the medallion
  const rx = cx + medR + 60;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = '700 17px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("NATURAL SPRING WATER", rx, H * 0.42);
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.font = '500 14px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("BOTTLED AT SOURCE · KENYA", rx, H * 0.50);
  ctx.fillText("pH 7.4 · BALANCED MINERALS", rx, H * 0.57);
  ctx.fillText("STORE IN A COOL DRY PLACE", rx, H * 0.64);

  // 7. Tidy back-of-bottle barcode panel (visible when dragging 360°)
  const bx = W * 0.08;
  const by = H * 0.28;
  ctx.fillStyle = "rgba(255,255,255,0.94)";
  ctx.fillRect(bx, by, 140, 175);
  ctx.fillStyle = "#0D346E";
  for (let i = 0; i < 24; i++) {
    const bw = i % 3 === 0 ? 4 : i % 2 === 0 ? 2 : 3;
    ctx.fillRect(bx + 14 + i * 4.8, by + 18, bw, 118);
  }
  ctx.font = '500 13px ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.fillText("6161100 408219", bx + 70, by + 156);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Soft studio contact shadow texture beneath the bottle. */
function createShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  g.addColorStop(0, "rgba(18, 62, 112, 0.28)");
  g.addColorStop(0.45, "rgba(28, 96, 158, 0.12)");
  g.addColorStop(1, "rgba(28, 96, 158, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** Helper to sculpt radial/spiral/grip displacement onto a LatheGeometry for realistic PET ribs. */
function sculptLathe(
  points: [number, number][],
  radialSegments: number,
  displace?: (r: number, y: number, theta: number) => number
): THREE.LatheGeometry {
  const vecs = points.map(([x, y]) => new THREE.Vector2(x, y));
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

/** Shared material palette for Kabudho Springs PET bottles. */
function createBottleMaterials() {
  const pet = new THREE.MeshPhysicalMaterial({
    color: 0xbde2fc,
    transmission: 0.36,
    opacity: 0.52,
    transparent: true,
    roughness: 0.07,
    metalness: 0.04,
    ior: 1.49,
    thickness: 0.4,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.95,
    envMapIntensity: 1.75,
    attenuationColor: new THREE.Color(0x7cc4f0),
    attenuationDistance: 2.2,
  });

  const baseTint = new THREE.MeshPhysicalMaterial({
    color: 0x6cb4ea,
    transmission: 0.62,
    opacity: 0.92,
    transparent: true,
    roughness: 0.14,
    ior: 1.49,
    clearcoat: 0.9,
    envMapIntensity: 1.3,
  });

  const water = new THREE.MeshPhysicalMaterial({
    color: 0xaad8f7,
    transmission: 0.32,
    opacity: 0.36,
    transparent: true,
    roughness: 0.06,
    ior: 1.333,
    envMapIntensity: 1.2,
    depthWrite: false,
  });

  const meniscus = new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    opacity: 0.62,
    transparent: true,
    roughness: 0.04,
    metalness: 0.08,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
  });

  const capBlue = new THREE.MeshPhysicalMaterial({
    color: 0x1540a4,
    roughness: 0.26,
    metalness: 0.04,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.15,
  });

  const sportsHood = new THREE.MeshPhysicalMaterial({
    color: 0x3b6fd8,
    transmission: 0.42,
    opacity: 0.84,
    transparent: true,
    roughness: 0.16,
    clearcoat: 0.9,
    envMapIntensity: 1.3,
  });

  return { pet, baseTint, water, meniscus, capBlue, sportsHood };
}

/** Builds a ribbed cobalt-blue screw cap mesh (classic cap or 5 L cap). */
function buildRibbedCap(radius: number, height: number, mat: THREE.Material, ribs = 38): THREE.Group {
  const g = new THREE.Group();
  const capGeo = new THREE.CylinderGeometry(radius, radius * 1.01, height, 64, 4);
  const pos = capGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > radius * 0.85 && Math.abs(y) < height * 0.44) {
      const theta = Math.atan2(z, x);
      const bump = 0.006 * Math.sin(theta * ribs);
      const s = (r + bump) / r;
      pos.setX(i, x * s);
      pos.setZ(i, z * s);
    }
  }
  pos.needsUpdate = true;
  capGeo.computeVertexNormals();
  g.add(new THREE.Mesh(capGeo, mat));

  // Tamper-evident neck collar ring below cap
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.02, radius * 0.085, 14, 48), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -height * 0.56;
  g.add(ring);

  return g;
}

/** Builds a sports flip-top cap (matching the 500 ml sports photo). */
function buildSportsCap(radius: number, mat: THREE.Material, hoodMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  // Lower ribbed collar
  const base = buildRibbedCap(radius, 0.145, mat, 32);
  g.add(base);

  // Upper stepped sports dome
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius * 0.96, 0.08, 40), mat);
  upper.position.y = 0.105;
  g.add(upper);

  // Flip-top spout nozzle
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.42, 0.09, 24), mat);
  spout.position.set(0.015, 0.165, 0.02);
  g.add(spout);

  // Translucent blue hinged protective sports hood
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.84, 0.11, 36), hoodMat);
  hood.position.set(0, 0.16, 0);
  g.add(hood);

  return g;
}

/** Constructs one of the 3 Kabudho Springs 3D bottles. */
function buildBottle(
  size: BottleSize,
  capStyle: CapStyle,
  maxAnisotropy: number
): THREE.Group {
  const root = new THREE.Group();
  const mats = createBottleMaterials();

  if (size === "500ml") {
    // Contoured 500 ml PET bottle (matching photos 3–5)
    const profile: [number, number][] = [
      [0.0, -1.0],
      [0.24, -1.0],
      [0.33, -0.96],
      [0.365, -0.88],
      [0.37, -0.68],
      [0.36, -0.50],
      [0.325, -0.34], // contoured waist pinch
      [0.345, -0.22],
      [0.375, -0.14], // lower label shoulder
      [0.372, 0.32],  // upper label shoulder
      [0.382, 0.38],
      [0.375, 0.50],
      [0.35, 0.62],
      [0.27, 0.75],
      [0.18, 0.84],
      [0.14, 0.89],
      [0.14, 0.96],
    ];

    const bodyGeo = sculptLathe(profile, 72, (_r, y, theta) => {
      // Sculpted vertical oval grip recesses on lower half
      if (y > -0.82 && y < -0.26) {
        const env = Math.sin(((y + 0.82) / 0.56) * Math.PI);
        const flute = Math.pow(Math.max(0, Math.cos(theta * 6)), 2.2);
        return -0.018 * env * flute;
      }
      // Subtle 5-petal base dimples
      if (y <= -0.86 && y > -0.99) {
        return -0.01 * Math.cos(theta * 5);
      }
      return 0;
    });
    root.add(new THREE.Mesh(bodyGeo, mats.pet));

    // Base refraction ring
    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.24, 0.09, 48), mats.baseTint);
    baseCap.position.y = -0.955;
    root.add(baseCap);

    // Inner water fill + meniscus
    const waterProfile: [number, number][] = [
      [0.0, -0.96],
      [0.31, -0.94],
      [0.34, -0.78],
      [0.33, -0.50],
      [0.30, -0.34],
      [0.345, -0.14],
      [0.345, 0.34],
      [0.35, 0.50],
      [0.32, 0.61],
    ];
    root.add(new THREE.Mesh(sculptLathe(waterProfile, 56), mats.water));

    const meniscus = new THREE.Mesh(new THREE.CylinderGeometry(0.322, 0.322, 0.018, 48), mats.meniscus);
    meniscus.position.y = 0.61;
    root.add(meniscus);

    // Wrap-around Kabudho Springs label
    const labelTex = createKabudhoLabelTexture("500 ml", maxAnisotropy, (2 * Math.PI * 0.377) / 0.45);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.26,
      metalness: 0.02,
      envMapIntensity: 0.9,
    });
    const labelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.376, 0.378, 0.45, 72, 1, true), labelMat);
    labelMesh.position.y = 0.09;
    labelMesh.rotation.y = Math.PI;
    root.add(labelMesh);

    // Neck ring + Classic or Sports cap
    const cap =
      capStyle === "sports"
        ? buildSportsCap(0.155, mats.capBlue, mats.sportsHood)
        : buildRibbedCap(0.155, 0.165, mats.capBlue, 36);
    cap.position.y = 0.985;
    root.add(cap);
  } else if (size === "5l") {
    // 5 L bottle with spiral-ribbed shoulder, horizontal lower ribs & cobalt carry handle (photo 1)
    const profile: [number, number][] = [
      [0.0, -1.0],
      [0.44, -1.0],
      [0.58, -0.95],
      [0.64, -0.86],
      [0.65, -0.74],
      [0.635, -0.68],
      [0.655, -0.62],
      [0.635, -0.55],
      [0.655, -0.49],
      [0.635, -0.42],
      [0.655, -0.35],
      [0.64, -0.28], // lower label recess
      [0.64, 0.30],  // upper label recess
      [0.665, 0.36],
      [0.65, 0.48],
      [0.58, 0.60],
      [0.44, 0.72],
      [0.27, 0.80],
      [0.20, 0.84],
      [0.20, 0.92],
    ];

    const bodyGeo = sculptLathe(profile, 80, (_r, y, theta) => {
      // Spiral shoulder ribs (photo 1)
      if (y > 0.37 && y < 0.76) {
        const env = Math.sin(((y - 0.37) / 0.39) * Math.PI);
        return 0.016 * env * Math.sin(theta * 10 + y * 11);
      }
      // Subtle 5-petal base
      if (y <= -0.88 && y > -0.99) {
        return -0.012 * Math.cos(theta * 5);
      }
      return 0;
    });
    root.add(new THREE.Mesh(bodyGeo, mats.pet));

    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.44, 0.10, 56), mats.baseTint);
    baseCap.position.y = -0.945;
    root.add(baseCap);

    // Inner water
    const waterProfile: [number, number][] = [
      [0.0, -0.95],
      [0.56, -0.91],
      [0.61, -0.78],
      [0.61, 0.34],
      [0.60, 0.48],
      [0.52, 0.61],
    ];
    root.add(new THREE.Mesh(sculptLathe(waterProfile, 60), mats.water));

    const meniscus = new THREE.Mesh(new THREE.CylinderGeometry(0.522, 0.522, 0.02, 56), mats.meniscus);
    meniscus.position.y = 0.61;
    root.add(meniscus);

    // Wrap-around 5 L label
    const labelTex = createKabudhoLabelTexture("5 L", maxAnisotropy, (2 * Math.PI * 0.646) / 0.56);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.25,
      metalness: 0.02,
      envMapIntensity: 0.9,
    });
    const labelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.646, 0.646, 0.56, 80, 1, true), labelMat);
    labelMesh.position.y = 0.01;
    labelMesh.rotation.y = Math.PI;
    root.add(labelMesh);

    // Cobalt ribbed screw cap
    const cap = buildRibbedCap(0.215, 0.17, mats.capBlue, 42);
    cap.position.y = 0.95;
    root.add(cap);

    // Moulded cobalt-blue carry handle loop attached to neck collar (photo 1)
    const handleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.25, 0.06, 40), mats.capBlue);
    handleCollar.position.y = 0.855;
    root.add(handleCollar);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.235, 0.86, 0),
      new THREE.Vector3(-0.31, 0.99, 0),
      new THREE.Vector3(-0.29, 1.15, 0),
      new THREE.Vector3(-0.14, 1.21, 0),
      new THREE.Vector3(0.0, 1.225, 0),
      new THREE.Vector3(0.14, 1.21, 0),
      new THREE.Vector3(0.29, 1.15, 0),
      new THREE.Vector3(0.31, 0.99, 0),
      new THREE.Vector3(0.235, 0.86, 0),
    ]);
    const handleMesh = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 44, 0.028, 12, false), mats.capBlue);
    root.add(handleMesh);
  } else {
    // 18 L dispenser barrel (photo 2)
    const profile: [number, number][] = [
      [0.0, -1.02],
      [0.54, -1.02],
      [0.68, -0.96],
      [0.74, -0.84],
      [0.735, -0.18],
      [0.71, -0.13], // lower label recess
      [0.71, 0.41],  // upper label recess
      [0.75, 0.46],
      [0.74, 0.58],
      [0.64, 0.70],
      [0.46, 0.81],
      [0.24, 0.91],
      [0.19, 0.96],
      [0.19, 1.03],
    ];

    const bodyGeo = sculptLathe(profile, 88, (_r, y, theta) => {
      // Textured horizontal wave ribs on lower barrel (photo 2)
      if (y > -0.82 && y < -0.19) {
        const env = Math.sin(((y + 0.82) / 0.63) * Math.PI);
        const horiz = 0.017 * Math.sin(y * 36);
        const wave = 0.008 * Math.sin(theta * 10 + y * 18);
        return env * (horiz + wave);
      }
      // Spiral shoulder ribs (photo 2)
      if (y > 0.47 && y < 0.86) {
        const env = Math.sin(((y - 0.47) / 0.39) * Math.PI);
        return 0.018 * env * Math.sin(theta * 12 + y * 9);
      }
      return 0;
    });
    root.add(new THREE.Mesh(bodyGeo, mats.pet));

    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.56, 0.12, 60), mats.baseTint);
    baseCap.position.y = -0.955;
    root.add(baseCap);

    // Inner water
    const waterProfile: [number, number][] = [
      [0.0, -0.97],
      [0.65, -0.92],
      [0.695, -0.80],
      [0.695, 0.46],
      [0.68, 0.58],
      [0.58, 0.70],
    ];
    root.add(new THREE.Mesh(sculptLathe(waterProfile, 64), mats.water));

    const meniscus = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.022, 60), mats.meniscus);
    meniscus.position.y = 0.70;
    root.add(meniscus);

    // Wrap-around 18 L label
    const labelTex = createKabudhoLabelTexture("18 L", maxAnisotropy, (2 * Math.PI * 0.718) / 0.52);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.25,
      metalness: 0.02,
      envMapIntensity: 0.9,
    });
    const labelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.718, 0.718, 0.52, 88, 1, true), labelMat);
    labelMesh.position.y = 0.14;
    labelMesh.rotation.y = Math.PI;
    root.add(labelMesh);

    // Wide smooth cobalt-blue dispenser cap with rounded top & collar
    const capGroup = new THREE.Group();
    const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.21, 0.21, 48), mats.capBlue);
    capGroup.add(capBody);
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.205, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.28), mats.capBlue);
    capTop.scale.y = 0.35;
    capTop.position.y = 0.095;
    capGroup.add(capTop);
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.02, 12, 48), mats.capBlue);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = -0.105;
    capGroup.add(capRing);
    capGroup.position.y = 1.07;
    root.add(capGroup);
  }

  return root;
}

/** Properly disposes every geometry, material, and texture inside a Three.js Object3D tree. */
function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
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
 * Interactive 3D Kabudho Springs water bottle stage.
 * - Drag horizontally to rotate 360°
 * - Continuous gentle spin & float ALWAYS runs (even when prefers-reduced-motion is set)
 * - Gracefully falls back if WebGL is unavailable
 */
export default function WaterBottle3D({ size, capStyle = "classic", className = "" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Store mutable refs so size/cap changes swap the 3D bottle smoothly without recreating the WebGL context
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
    currentScale: 0.82,
    rotY: 0,
    velY: 0,
    dragging: false,
    lastX: 0,
  });

  // Boot Three.js scene once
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
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(30, Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight), 0.1, 40);
    camera.position.set(0, 0.1, 5.45);
    camera.lookAt(0, 0.02, 0);

    // Studio three-point lighting
    scene.add(new THREE.HemisphereLight(0xf6fbff, 0xcbe3f5, 0.85));

    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(3.2, 4.5, 4.2);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x88d4ff, 1.05);
    rim.position.set(-4.0, 2.5, -2.5);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0xffffff, 0.55);
    fill.position.set(-2.5, -1.0, 3.8);
    scene.add(fill);

    // Soft studio floor shadow
    const shadowTex = createShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.1;
    scene.add(shadowPlane);

    const holder = new THREE.Group();
    scene.add(holder);

    const s = stateRef.current;
    s.scene = scene;
    s.renderer = renderer;
    s.bottleHolder = holder;

    // Initial bottle
    const firstBottle = buildBottle(size, capStyle, renderer.capabilities.getMaxAnisotropy());
    holder.add(firstBottle);
    s.activeBottle = firstBottle;
    s.currentScale = 0.84;
    s.targetScale = 1;

    // Resize observer
    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      // Slightly pull back on narrow portrait viewports so wide 18 L fits with margin
      camera.position.z = w < 380 ? 5.95 : 5.45;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // Pointer drag to spin 360°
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

    // Continuous animation loop — always plays regardless of prefers-reduced-motion
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;

      if (!s.dragging) {
        s.rotY += s.velY + dt * 0.42;
        s.velY *= Math.pow(0.08, dt);
      }

      // Smooth entrance scale interpolation
      s.currentScale += (s.targetScale - s.currentScale) * Math.min(1, dt * 10);
      holder.scale.setScalar(s.currentScale);

      // Gentle studio float & slight editorial tilt
      const t = now * 0.001;
      holder.position.y = Math.sin(t * 1.45) * 0.042;
      holder.rotation.y = s.rotY;
      holder.rotation.z = Math.sin(t * 0.7) * 0.018;

      // Subtle shadow breathing with float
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

  // Swap bottle geometry smoothly when size or capStyle changes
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
    // Reset facing slightly front-angled so the Kabudho Springs medallion greets the visitor immediately
    s.rotY = -0.06;
    s.velY = 0;
    s.currentScale = 0.78;
    s.targetScale = 1;
  }, [size, capStyle]);

  if (webglFailed) {
    const label = size === "500ml" ? "500 ml" : size === "5l" ? "5 L" : "18 L";
    return (
      <div className={"flex flex-col items-center justify-center rounded-2xl bg-[#e8f6fd] p-8 text-center " + className}>
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-sm">
          <span className="font-display text-[22px] italic text-[#0D346E]">{label}</span>
        </div>
        <p className="mt-4 font-display text-[22px] text-[#0D346E]">Kabudho Springs</p>
        <p className="label mt-1 text-[#165296]">Drink the calm · {label}</p>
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
