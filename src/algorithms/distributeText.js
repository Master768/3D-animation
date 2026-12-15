import * as THREE from 'three';
import { generateFlowerGeometry } from '../geometry/generateFlowerGeometry.js';
import { generateStemGeometry } from '../geometry/generateStemGeometry.js';
import { generateLeafGeometry } from '../geometry/generateLeafGeometry.js';
import {
  packBotanicalSurface,
  packCurvedRowsOnSurface,
} from './packSurfaceTypography.js';
import { createSeededRandom } from './seededRandom.js';
import { createLanguageAssignment } from '../typography/languageDistribution.js';

/**
 * Constructs the entire flower sculpture exclusively from surface-conforming
 * curved rows of multilingual "I love you" phrases across all 57 petals,
 * the slender curved stem, receptacle, sepals, and 3 botanical leaves.
 */
export function distributeTextAcrossFlower(flowerConfig, typographyConfig, atlasEntries) {
  const rng = createSeededRandom(typographyConfig.seed + 77);
  const sizes = typographyConfig.textSizes;
  const offsets = typographyConfig.surfaceOffset;

  // Deterministic 117-language shuffled deck cycling across all components
  const deckSize = 40000;
  const langDeck = createLanguageAssignment(deckSize, atlasEntries.length, typographyConfig.seed);
  let deckCursor = 0;
  const nextLanguageIndex = () => langDeck[deckCursor++ % deckSize];

  const allInstances = [];

  // ---------------------------------------------------------------------------
  // 1. FLOWER HEAD PETALS (57 petals across Outer, Middle, Inner layers)
  // ---------------------------------------------------------------------------
  const layers = generateFlowerGeometry(flowerConfig);
  const headMatrix = new THREE.Matrix4().compose(
    new THREE.Vector3(...flowerConfig.flowerHead.position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...flowerConfig.flowerHead.rotation)),
    new THREE.Vector3(
      flowerConfig.flowerHead.scale || 1,
      flowerConfig.flowerHead.scale || 1,
      flowerConfig.flowerHead.scale || 1
    )
  );

  for (const layer of layers) {
    const palette =
      layer.id === 'inner'
        ? typographyConfig.colors.innerPetalPalette
        : typographyConfig.colors.petalPalette;

    const componentId = layer.id === 'outer' ? 0 : layer.id === 'middle' ? 1 : 2;

    for (const petal of layer.petals) {
      const yawQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0, petal.rotation[1], 0)
      );
      const tiltQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(petal.rotation[0], 0, petal.rotation[2])
      );
      const petalLocalMatrix = new THREE.Matrix4().compose(
        new THREE.Vector3(...petal.position),
        yawQuat.multiply(tiltQuat),
        new THREE.Vector3(1, 1, 1)
      );
      const worldMatrix = headMatrix.clone().multiply(petalLocalMatrix);

      const packed = packBotanicalSurface({
        evaluateSurface: petal.geometry.userData.evaluateSurface,
        worldMatrix,
        atlasEntries,
        nextLanguageIndex,
        sizeRange: sizes[layer.id],
        surfaceOffset: offsets.petal,
        palette,
        componentId,
        rng,
        includeTopRim: true,
      });

      allInstances.push(...packed);
      petal.geometry.dispose();
    }
  }

  // ---------------------------------------------------------------------------
  // 2. SLENDER CURVED STEM (Curved typographic rings/strands along CatmullRomCurve3)
  // ---------------------------------------------------------------------------
  const { stemGeometry, receptacleGeometry, curve } = generateStemGeometry({
    length: flowerConfig.stem.length,
    thickness: flowerConfig.stem.thickness,
    curvature: flowerConfig.stem.curvature,
    radialSegments: flowerConfig.stem.radialSegments,
    tubularSegments: flowerConfig.stem.tubularSegments,
    receptacleTopRadius: flowerConfig.receptacle.topRadius,
    receptacleBottomRadius: flowerConfig.receptacle.bottomRadius,
    receptacleHeight: flowerConfig.receptacle.height,
    headPosition: flowerConfig.flowerHead.position,
    headRotation: flowerConfig.flowerHead.rotation,
  });

  const stemRadius = flowerConfig.stem.thickness * 0.52;
  const stemEvaluator = (u, v) => {
    const pt = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const ref = new THREE.Vector3(0, 0, 1);
    const right = new THREE.Vector3().crossVectors(ref, tangent).normalize();
    const forward = new THREE.Vector3().crossVectors(tangent, right).normalize();
    const angle = (v + 1) * Math.PI; // -1..1 -> 0..2pi
    return pt
      .clone()
      .addScaledVector(right, Math.cos(angle) * stemRadius)
      .addScaledVector(forward, Math.sin(angle) * stemRadius);
  };

  const stemPacked = packCurvedRowsOnSurface({
    evaluateSurface: stemEvaluator,
    worldMatrix: new THREE.Matrix4(),
    atlasEntries,
    nextLanguageIndex,
    sizeRange: sizes.stem,
    rowSpacingFactor: 0.74,
    wordGapFactor: 0.12,
    surfaceOffset: offsets.stem,
    palette: typographyConfig.colors.stemPalette,
    componentId: 3,
    rng,
    uStart: 0.01,
    uEnd: 0.99,
    vRange: 0.98,
  });
  allInstances.push(...stemPacked);

  // ---------------------------------------------------------------------------
  // 3. RECEPTACLE & 6 CALYX SEPALS
  // ---------------------------------------------------------------------------
  const recepHeadMatrix = new THREE.Matrix4().compose(
    new THREE.Vector3(...flowerConfig.flowerHead.position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...flowerConfig.flowerHead.rotation)),
    new THREE.Vector3(1, 1, 1)
  );

  const recepH = flowerConfig.receptacle.height;
  const recepTopR = flowerConfig.receptacle.topRadius;
  const recepBotR = flowerConfig.receptacle.bottomRadius;
  const recepEvaluator = (u, v) => {
    const y = -recepH + u * recepH;
    const bell = Math.pow(u, 0.68);
    const r = recepBotR + (recepTopR - recepBotR) * bell;
    const angle = (v + 1) * Math.PI;
    return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
  };

  const recepPacked = packCurvedRowsOnSurface({
    evaluateSurface: recepEvaluator,
    worldMatrix: recepHeadMatrix,
    atlasEntries,
    nextLanguageIndex,
    sizeRange: sizes.receptacle,
    rowSpacingFactor: 0.78,
    wordGapFactor: 0.14,
    surfaceOffset: offsets.receptacle,
    palette: typographyConfig.colors.receptaclePalette,
    componentId: 4,
    rng,
    uStart: 0.08,
    uEnd: 0.96,
    vRange: 0.98,
  });
  allInstances.push(...recepPacked);

  const { geometry: sepalGeo, veinGeometry: sepalVeinGeo } = generateLeafGeometry({
    length: 0.85,
    maxWidth: 0.34,
    curvature: 0.24,
    thickness: 0.02,
    uSegments: 20,
    vSegments: 12,
    seed: 777,
  });
  for (let s = 0; s < 6; s++) {
    const az = (s / 6) * Math.PI * 2 + 0.25;
    const azMat = new THREE.Matrix4().makeRotationY(az);
    const localMat = new THREE.Matrix4().compose(
      new THREE.Vector3(0.46, -0.08, 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.36)),
      new THREE.Vector3(1, 1, 1)
    );
    const worldMat = recepHeadMatrix.clone().multiply(azMat).multiply(localMat);
    const sPacked = packCurvedRowsOnSurface({
      evaluateSurface: sepalGeo.userData.evaluateSurface,
      worldMatrix: worldMat,
      atlasEntries,
      nextLanguageIndex,
      sizeRange: sizes.receptacle,
      rowSpacingFactor: 0.78,
      wordGapFactor: 0.15,
      surfaceOffset: offsets.receptacle,
      palette: typographyConfig.colors.receptaclePalette,
      componentId: 4,
      rng,
      uStart: 0.08,
      uEnd: 0.95,
      vRange: 0.92,
    });
    allInstances.push(...sPacked);
  }

  stemGeometry.dispose();
  receptacleGeometry.dispose();
  sepalGeo.dispose();
  sepalVeinGeo.dispose();

  // ---------------------------------------------------------------------------
  // 4. LEAVES (3 elongated botanical leaves packed with curved rows)
  // ---------------------------------------------------------------------------
  const leafAttachments = flowerConfig.leaves.attachments.slice(0, flowerConfig.leaves.count);
  leafAttachments.forEach((att, idx) => {
    const pt = curve.getPointAt(att.stemT);
    const { geometry, veinGeometry } = generateLeafGeometry({
      length: flowerConfig.leaves.size * att.scale,
      maxWidth: flowerConfig.leaves.size * 0.45 * att.scale,
      curvature: flowerConfig.leaves.curvature,
      seed: flowerConfig.seed + 500 + idx * 31,
    });
    const yawMat = new THREE.Matrix4().compose(
      pt,
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, att.yaw, 0)),
      new THREE.Vector3(1, 1, 1)
    );
    const tiltMat = new THREE.Matrix4().makeRotationFromEuler(
      new THREE.Euler(att.roll, 0, att.pitch)
    );
    const worldMat = yawMat.multiply(tiltMat);

    const leafPacked = packBotanicalSurface({
      evaluateSurface: geometry.userData.evaluateSurface,
      worldMatrix: worldMat,
      atlasEntries,
      nextLanguageIndex,
      sizeRange: sizes.leaves,
      surfaceOffset: offsets.leaf,
      palette: typographyConfig.colors.leafPalette,
      componentId: 5,
      rng,
      includeTopRim: false,
    });
    allInstances.push(...leafPacked);

    geometry.dispose();
    veinGeometry.dispose();
  });

  // Guarantee exact target count (22,000) by either trimming deterministically
  // or adding surface-aligned micro-fill phrases on existing packed positions.
  const target = typographyConfig.totalTarget || 22000;
  if (allInstances.length > target) {
    // Deterministic stride down to exact target while preserving all regions
    const step = allInstances.length / target;
    const trimmed = new Array(target);
    for (let i = 0; i < target; i++) {
      trimmed[i] = allInstances[Math.floor(i * step)];
    }
    return trimmed;
  }

  const baseLen = allInstances.length;
  if (baseLen > 0 && baseLen < target) {
    while (allInstances.length < target) {
      const src = allInstances[Math.floor(rng() * baseLen)];
      const langIdx = nextLanguageIndex();
      const entry = atlasEntries[langIdx];
      const jitterT = (rng() - 0.5) * 0.025;
      const jitterB = (rng() - 0.5) * 0.025;
      const pos = src.position
        .clone()
        .addScaledVector(src.tangent, jitterT)
        .addScaledVector(src.bitangent, jitterB)
        .addScaledVector(src.normal, 0.0015);
      allInstances.push({
        ...src,
        position: pos,
        height: src.height * (0.72 + rng() * 0.28),
        aspect: entry.aspect,
        uvRect: entry.uvRect,
        opacity: 0.55 + rng() * 0.35,
      });
    }
  }

  return allInstances;
}
