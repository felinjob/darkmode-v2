import * as THREE from 'three';
import type { FloppyExperiment } from '../../data/siteManifest';
import { createFloppyLabelTexture } from './LabelTextureGenerator';

export interface SharedFloppyMaps {
  brushedSteel: THREE.CanvasTexture;
  absBump: THREE.CanvasTexture;
  platterTex: THREE.CanvasTexture;
}

export interface FloppyDiskUnit {
  id: string;
  index: number;
  group: THREE.Group;
  shutterGroup: THREE.Group;
  platterGroup: THREE.Group;
  hitTarget: THREE.Mesh;
  shutterOpen: number;
  dispose: () => void;
}

/**
 * Cores autênticas de caixas de disquetes clássicos anos 90 (Sony / Verbatim / Maxell):
 * Carvão Obsidiana, Azul Cobalto Verbatim, Bege Clássico PC, Borgonha Óxido, Verde Petróleo Dev e Grafite!
 */
const SHELL_PALETTE = [
  { color: 0x181b22, roughness: 0.44 }, // 01 Digiente: Carvão Obsidiana
  { color: 0x1b3b6b, roughness: 0.46 }, // 02 EchoOrganize: Azul Verbatim Clássico
  { color: 0xc8bfb0, roughness: 0.50 }, // 03 Robô de Fretes: Bege Industrial PC 90s!
  { color: 0x5c1d24, roughness: 0.46 }, // 04 IMDb NLP: Borgonha Magnético
  { color: 0x14423b, roughness: 0.45 }, // 05 Pescando v2.0: Verde Petróleo
  { color: 0x2d3646, roughness: 0.47 }, // 06 Resumos Campinas: Ardósia Cobalto
];

export const FLOPPY_HALF_EXTENTS: [number, number, number] = [1.82, 0.092, 1.90];

export function createFloppyDiskUnit(
  disk: FloppyExperiment,
  index: number,
  sharedMaps: SharedFloppyMaps
): FloppyDiskUnit {
  const group = new THREE.Group();
  group.name = `floppy-${disk.id}`;

  const W = 3.60;
  const D = 3.76;
  const halfW = W / 2;
  const halfD = D / 2;
  const chamfer = 0.32;
  const cornerR = 0.08;

  const shape = new THREE.Shape();
  shape.moveTo(-halfW + cornerR, -halfD);
  shape.lineTo(halfW - cornerR, -halfD);
  shape.quadraticCurveTo(halfW, -halfD, halfW, -halfD + cornerR);
  shape.lineTo(halfW, halfD - chamfer);
  shape.lineTo(halfW - chamfer, halfD);
  shape.lineTo(-halfW + cornerR, halfD);
  shape.quadraticCurveTo(-halfW, halfD, -halfW, halfD - cornerR);
  shape.lineTo(-halfW, -halfD + cornerR);
  shape.quadraticCurveTo(-halfW, -halfD, -halfW + cornerR, -halfD);

  // Furo real da janela de leitura
  const readWindowHole = new THREE.Path();
  readWindowHole.moveTo(-0.46, 0.62);
  readWindowHole.lineTo(-0.04, 0.62);
  readWindowHole.lineTo(-0.04, 1.66);
  readWindowHole.lineTo(-0.46, 1.66);
  readWindowHole.closePath();
  shape.holes.push(readWindowHole);

  // Furo Write-Protect + Furo HD
  const wpHole = new THREE.Path();
  wpHole.moveTo(-1.64, -1.68);
  wpHole.lineTo(-1.46, -1.68);
  wpHole.lineTo(-1.46, -1.48);
  wpHole.lineTo(-1.64, -1.48);
  wpHole.closePath();
  shape.holes.push(wpHole);

  const hdHole = new THREE.Path();
  hdHole.moveTo(1.46, -1.68);
  hdHole.lineTo(1.64, -1.68);
  hdHole.lineTo(1.64, -1.48);
  hdHole.lineTo(1.46, -1.48);
  hdHole.closePath();
  shape.holes.push(hdHole);

  const coreDepth = 0.112;
  const bevel = 0.012;
  const shellGeo = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  shellGeo.translate(0, 0, -coreDepth / 2);
  shellGeo.rotateX(-Math.PI / 2);

  const spec = SHELL_PALETTE[index % SHELL_PALETTE.length];
  const shellMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: spec.roughness,
    metalness: 0.06,
    bumpMap: sharedMaps.absBump,
    bumpScale: 0.0045,
    envMapIntensity: 1.35,
  });

  const shellMesh = new THREE.Mesh(shellGeo, shellMat);
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  shellMesh.userData = { diskIndex: index };
  group.add(shellMesh);

  // Disco magnético interno + hub central prateado
  const platterGroup = new THREE.Group();
  const platterGeo = new THREE.CylinderGeometry(1.58, 1.58, 0.014, 48);
  const platterMat = new THREE.MeshStandardMaterial({
    map: sharedMaps.platterTex,
    color: 0x222630,
    roughness: 0.16,
    metalness: 0.72,
    envMapIntensity: 1.7,
  });
  const platterDisk = new THREE.Mesh(platterGeo, platterMat);
  platterGroup.add(platterDisk);

  const spindleGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.032, 32);
  const spindleMat = new THREE.MeshStandardMaterial({
    map: sharedMaps.brushedSteel,
    color: 0xe2e8f2,
    metalness: 0.75,
    roughness: 0.25,
    envMapIntensity: 1.6,
  });
  const spindleMesh = new THREE.Mesh(spindleGeo, spindleMat);
  spindleMesh.position.y = -0.056;
  platterGroup.add(spindleMesh);
  group.add(platterGroup);

  // Chave Write-Protect vermelha/laranja clássica nos discos pares
  if (index % 2 === 0) {
    const wpTabGeo = new THREE.BoxGeometry(0.15, 0.05, 0.09);
    const wpTabMat = new THREE.MeshStandardMaterial({
      color: 0xe85028,
      roughness: 0.42,
      metalness: 0.1,
    });
    const wpTab = new THREE.Mesh(wpTabGeo, wpTabMat);
    wpTab.position.set(-1.55, 0, 1.54);
    group.add(wpTab);
  }

  // OBTURADOR DE AÇO INOX ESCOVADO REALISTA (calibrado para refletir prata vivo sob qualquer ângulo!)
  const shutterGroup = new THREE.Group();
  const shutterMat = new THREE.MeshStandardMaterial({
    color: 0xe8eef8,
    emissive: 0x181d26,
    emissiveIntensity: 0.45,
    map: sharedMaps.brushedSteel,
    bumpMap: sharedMaps.brushedSteel,
    bumpScale: 0.006,
    metalness: 0.72,
    roughness: 0.26,
    envMapIntensity: 1.95,
  });

  const sw = 1.44;
  const sd = 1.32;
  const shutterShape = new THREE.Shape();
  shutterShape.moveTo(-sw / 2, -sd / 2);
  shutterShape.lineTo(sw / 2, -sd / 2);
  shutterShape.lineTo(sw / 2, sd / 2);
  shutterShape.lineTo(-sw / 2, sd / 2);
  shutterShape.closePath();

  const shutterCutout = new THREE.Path();
  shutterCutout.moveTo(0.06, -0.50);
  shutterCutout.lineTo(0.48, -0.50);
  shutterCutout.lineTo(0.48, 0.50);
  shutterCutout.lineTo(0.06, 0.50);
  shutterCutout.closePath();
  shutterShape.holes.push(shutterCutout);

  const sheetGeo = new THREE.ExtrudeGeometry(shutterShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
  });
  sheetGeo.rotateX(-Math.PI / 2);

  const shutterTop = new THREE.Mesh(sheetGeo, shutterMat);
  shutterTop.position.set(0, 0.074, 0);
  shutterTop.castShadow = true;
  shutterGroup.add(shutterTop);

  const shutterBottom = new THREE.Mesh(sheetGeo, shutterMat);
  shutterBottom.position.set(0, -0.086, 0);
  shutterGroup.add(shutterBottom);

  const spineBendGeo = new THREE.BoxGeometry(sw + 0.008, 0.172, 0.018);
  const spineBend = new THREE.Mesh(spineBendGeo, shutterMat);
  spineBend.position.set(0, 0, -sd / 2 - 0.008);
  shutterGroup.add(spineBend);

  shutterGroup.position.set(-0.02, 0, -halfD + sd / 2 - 0.01);
  group.add(shutterGroup);

  // Etiqueta adesiva pautada 1024x1024
  const labelTex = createFloppyLabelTexture(disk, index);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const labelW = 2.66;
  const labelD = 2.16;
  const labelGeo = new THREE.PlaneGeometry(labelW, labelD);
  labelGeo.rotateX(-Math.PI / 2);
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.set(0, 0.0715, 0.70);
  labelMesh.receiveShadow = true;
  group.add(labelMesh);

  // Dobra de etiqueta na lombada frontal
  const wrapSpineGeo = new THREE.BoxGeometry(labelW, 0.118, 0.01);
  const wrapSpineMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(disk.accentColor),
    roughness: 0.7,
    metalness: 0.05,
  });
  const wrapSpine = new THREE.Mesh(wrapSpineGeo, wrapSpineMat);
  wrapSpine.position.set(0, 0, halfD + 0.016);
  group.add(wrapSpine);

  // Seta direcional em relevo
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.15);
  arrowShape.lineTo(-0.085, -0.04);
  arrowShape.lineTo(0.085, -0.04);
  arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  arrowGeo.rotateX(-Math.PI / 2);
  const arrowMat = new THREE.MeshStandardMaterial({
    color: index === 2 ? 0x8b8476 : 0x454c5e,
    roughness: 0.4,
    metalness: 0.15,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
  arrowMesh.position.set(-halfW + 0.28, 0.071, -halfD + 0.34);
  group.add(arrowMesh);

  const dispose = () => {
    labelTex.dispose();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return {
    id: disk.id,
    index,
    group,
    shutterGroup,
    platterGroup,
    hitTarget: shellMesh,
    shutterOpen: 0,
    dispose,
  };
}
