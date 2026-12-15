import * as THREE from 'three';
import { createSeededRng } from './generatePetalGeometry.js';

/**
 * Generates a procedural, curved, lance-ovate leaf BufferGeometry with:
 * - Elongated oval/lance silhouette with a pointed tip and wider middle
 * - Curved central vein ridge + subtle side-vein undulations
 * - Solid thickness (upper + lower + stitched perimeter)
 */
export function generateLeafGeometry({
  length = 1.45,
  maxWidth = 0.62,
  curvature = 0.28,
  thickness = 0.022,
  uSegments = 32,
  vSegments = 18,
  seed = 101,
} = {}) {
  const rng = createSeededRng(seed);
  const wavePhase = rng() * Math.PI * 2;
  const cols = vSegments + 1;
  const rows = uSegments + 1;
  const gridCount = cols * rows;

  const midPoints = new Float32Array(gridCount * 3);
  const uvs = new Float32Array(gridCount * 2);

  for (let iu = 0; iu <= uSegments; iu++) {
    const u = iu / uSegments; // 0 (stem petiole) -> 1 (pointed tip)

    // Short petiole at base (u < 0.08), widest around u = 0.36, pointed tip at u = 1
    let widthFactor;
    if (u < 0.08) {
      widthFactor = 0.06 + (u / 0.08) * 0.08;
    } else {
      const un = (u - 0.08) / 0.92;
      widthFactor = Math.pow(Math.sin(Math.PI * Math.pow(un, 0.72)), 0.78);
    }

    for (let iv = 0; iv <= vSegments; iv++) {
      const v = (iv / vSegments) * 2 - 1; // -1 -> 1
      const idx = iu * cols + iv;

      const x = u * length;
      const z = v * (maxWidth * 0.5) * widthFactor;

      // Graceful longitudinal arch + V-fold along central vein + subtle side veins
      const arch = Math.sin(u * Math.PI * 0.85) * curvature * 0.45 - Math.pow(u, 2.2) * curvature;
      const vFold = Math.abs(v) * 0.08 * widthFactor;
      const midribRidge = Math.exp(-v * v * 32) * 0.018 * (1 - u * 0.6);
      const sideVeins =
        Math.sin((u * 14 - Math.abs(v) * 5.5) * Math.PI) *
        0.008 *
        widthFactor *
        (1 - Math.exp(-v * v * 12));
      const edgeRipple = Math.sin(u * 6.5 + wavePhase) * 0.015 * Math.abs(v) * widthFactor;

      const y = arch + vFold + midribRidge + sideVeins + edgeRipple;

      midPoints[idx * 3] = x;
      midPoints[idx * 3 + 1] = y;
      midPoints[idx * 3 + 2] = z;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = (v + 1) * 0.5;
    }
  }

  // Compute smooth normals
  const normals = new Float32Array(gridCount * 3);
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const dU = new THREE.Vector3();
  const dV = new THREE.Vector3();
  const nVec = new THREE.Vector3();

  for (let iu = 0; iu <= uSegments; iu++) {
    const iuPrev = Math.max(0, iu - 1);
    const iuNext = Math.min(uSegments, iu + 1);
    for (let iv = 0; iv <= vSegments; iv++) {
      const ivPrev = Math.max(0, iv - 1);
      const ivNext = Math.min(vSegments, iv + 1);
      const idx = iu * cols + iv;

      const iUp = iuNext * cols + iv;
      const iDn = iuPrev * cols + iv;
      pA.set(midPoints[iUp * 3], midPoints[iUp * 3 + 1], midPoints[iUp * 3 + 2]);
      pB.set(midPoints[iDn * 3], midPoints[iDn * 3 + 1], midPoints[iDn * 3 + 2]);
      dU.subVectors(pA, pB);

      const iRt = iu * cols + ivNext;
      const iLt = iu * cols + ivPrev;
      pA.set(midPoints[iRt * 3], midPoints[iRt * 3 + 1], midPoints[iRt * 3 + 2]);
      pB.set(midPoints[iLt * 3], midPoints[iLt * 3 + 1], midPoints[iLt * 3 + 2]);
      dV.subVectors(pA, pB);

      nVec.crossVectors(dV, dU).normalize();
      if (nVec.lengthSq() === 0) nVec.set(0, 1, 0);

      normals[idx * 3] = nVec.x;
      normals[idx * 3 + 1] = nVec.y;
      normals[idx * 3 + 2] = nVec.z;
    }
  }

  // Top + bottom surfaces
  const totalVerts = gridCount * 2;
  const positions = new Float32Array(totalVerts * 3);
  const allUvs = new Float32Array(totalVerts * 2);

  for (let iu = 0; iu <= uSegments; iu++) {
    const u = iu / uSegments;
    for (let iv = 0; iv <= vSegments; iv++) {
      const v = (iv / vSegments) * 2 - 1;
      const idx = iu * cols + iv;

      const midribBoost = Math.exp(-v * v * 28) * 0.6;
      const halfT = thickness * 0.5 * (0.4 + midribBoost) * (1 - u * 0.55);

      const mx = midPoints[idx * 3];
      const my = midPoints[idx * 3 + 1];
      const mz = midPoints[idx * 3 + 2];
      const nx = normals[idx * 3];
      const ny = normals[idx * 3 + 1];
      const nz = normals[idx * 3 + 2];

      positions[idx * 3] = mx + nx * halfT;
      positions[idx * 3 + 1] = my + ny * halfT;
      positions[idx * 3 + 2] = mz + nz * halfT;

      const bIdx = gridCount + idx;
      positions[bIdx * 3] = mx - nx * halfT;
      positions[bIdx * 3 + 1] = my - ny * halfT;
      positions[bIdx * 3 + 2] = mz - nz * halfT;

      allUvs[idx * 2] = uvs[idx * 2];
      allUvs[idx * 2 + 1] = uvs[idx * 2 + 1];
      allUvs[bIdx * 2] = uvs[idx * 2];
      allUvs[bIdx * 2 + 1] = uvs[idx * 2 + 1];
    }
  }

  const indices = [];
  for (let iu = 0; iu < uSegments; iu++) {
    for (let iv = 0; iv < vSegments; iv++) {
      const a = iu * cols + iv;
      const b = a + 1;
      const c = (iu + 1) * cols + iv;
      const d = c + 1;

      indices.push(a, b, d, a, d, c);

      const ba = gridCount + a;
      const bb = gridCount + b;
      const bc = gridCount + c;
      const bd = gridCount + d;
      indices.push(ba, bd, bb, ba, bc, bd);
    }
  }

  const stitchEdge = (t0, t1) => {
    const b0 = gridCount + t0;
    const b1 = gridCount + t1;
    indices.push(t0, b0, b1, t0, b1, t1);
  };
  for (let iu = 0; iu < uSegments; iu++) stitchEdge((iu + 1) * cols, iu * cols);
  for (let iu = 0; iu < uSegments; iu++) stitchEdge(iu * cols + vSegments, (iu + 1) * cols + vSegments);
  for (let iv = 0; iv < vSegments; iv++) {
    const row = uSegments * cols;
    stitchEdge(row + iv + 1, row + iv);
  }
  for (let iv = 0; iv < vSegments; iv++) stitchEdge(iv, iv + 1);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(allUvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Parametric evaluator for curved-row typography packing
  geometry.userData.evaluateSurface = (u, v) => {
    let widthFactor;
    if (u < 0.08) {
      widthFactor = 0.06 + (u / 0.08) * 0.08;
    } else {
      const un = (u - 0.08) / 0.92;
      widthFactor = Math.pow(Math.sin(Math.PI * Math.pow(un, 0.72)), 0.78);
    }
    const x = u * length;
    const z = v * (maxWidth * 0.5) * widthFactor;
    const arch = Math.sin(u * Math.PI * 0.85) * curvature * 0.45 - Math.pow(u, 2.2) * curvature;
    const vFold = Math.abs(v) * 0.08 * widthFactor;
    const midribRidge = Math.exp(-v * v * 32) * 0.018 * (1 - u * 0.6);
    const y = arch + vFold + midribRidge;
    return new THREE.Vector3(x, y, z);
  };

  // Central vein curve geometry for subtle lighter-green highlight
  const veinPoints = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const x = u * length * 0.94;
    const y = Math.sin(u * Math.PI * 0.85) * curvature * 0.45 - Math.pow(u, 2.2) * curvature + 0.012;
    veinPoints.push(new THREE.Vector3(x, y, 0));
  }
  const veinCurve = new THREE.CatmullRomCurve3(veinPoints);
  const veinGeometry = new THREE.TubeGeometry(veinCurve, 24, 0.011, 6, false);

  return { geometry, veinGeometry };
}
