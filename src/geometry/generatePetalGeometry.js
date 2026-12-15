import * as THREE from 'three';

/**
 * Deterministic PRNG (LCG) for reproducible organic petal deformation.
 */
export function createSeededRng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Creates a parametric surface evaluator for a ruffled peony/rose petal.
 * u in [0, 1] (base -> tip), v in [-1, 1] (left -> right).
 */
export function createPetalEvaluator({
  length = 1.8,
  width = 1.4,
  curvature = 0.2,
  cupDepth = 0.46,
  tipCurl = 0.24,
  deformation = 0.03,
  seed = 1,
} = {}) {
  const rng = createSeededRng(seed);
  const phase1 = rng() * Math.PI * 2;
  const phase2 = rng() * Math.PI * 2;
  const asym = (rng() - 0.5) * 0.1;
  const ruffleFreq = 4.0 + rng() * 3.0;

  return function evaluatePetal(u, v) {
    // Narrow attachment claw -> broad rounded upper lobe
    const baseProfile = 0.14 + 0.86 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.72);

    const edgeWave =
      Math.sin(u * 3.1 + phase1) * deformation * Math.pow(u, 1.1) +
      Math.cos(v * 2.8 + phase2) * deformation * 0.5 * u;

    const halfW = width * 0.5 * baseProfile * (1 + edgeWave + asym * v * u);
    const x = halfW * v;
    const y = length * (u - 0.1 * Math.pow(u, 2.4));

    const archZ = curvature * Math.pow(Math.sin(Math.PI * u * 0.85), 1.3);
    // Pringles hyperbolic paraboloid (saddle): transverse v^2 curves opposite to longitudinal (u-0.5)^2
    const uCentered = 2 * u - 1; // -1..1
    const pringlesSaddle =
      cupDepth * (0.45 * (1 - v * v) - 0.38 * (1 - uCentered * uCentered)) * Math.sin(Math.PI * u);
    const outerTipCurl = tipCurl * Math.pow(Math.max(0, u - 0.68) / 0.32, 2.0);
    // Subtle Lay's-style organic ridge wave across the petal
    const laysWave =
      Math.sin(u * Math.PI * 3.5 + phase1) * deformation * 1.15 * Math.sin(Math.PI * u) +
      Math.sin(v * ruffleFreq + phase2) * deformation * 0.9 * Math.pow(u, 1.8);

    const z = archZ + pringlesSaddle + outerTipCurl + laysWave;
    return new THREE.Vector3(x, y, z);
  };
}

/**
 * Generates a solid, double-sided procedural petal BufferGeometry and attaches
 * `geometry.userData.evaluateSurface(u, v)` for curved-row typography packing.
 */
export function generatePetalGeometry({
  length = 1.8,
  width = 1.4,
  curvature = 0.2,
  cupDepth = 0.46,
  thickness = 0.024,
  tipCurl = 0.24,
  deformation = 0.03,
  uSegments = 36,
  vSegments = 22,
  seed = 1,
  petalId = 'petal-0',
  layerId = 'outer',
} = {}) {
  const evaluateSurface = createPetalEvaluator({
    length,
    width,
    curvature,
    cupDepth,
    tipCurl,
    deformation,
    seed,
  });

  const cols = vSegments + 1;
  const rows = uSegments + 1;
  const gridCount = cols * rows;

  const midPoints = new Float32Array(gridCount * 3);
  const uvs = new Float32Array(gridCount * 2);

  for (let iu = 0; iu <= uSegments; iu++) {
    const u = iu / uSegments;
    for (let iv = 0; iv <= vSegments; iv++) {
      const v = (iv / vSegments) * 2 - 1;
      const idx = iu * cols + iv;
      const pt = evaluateSurface(u, v);

      midPoints[idx * 3] = pt.x;
      midPoints[idx * 3 + 1] = pt.y;
      midPoints[idx * 3 + 2] = pt.z;

      uvs[idx * 2] = (v + 1) * 0.5;
      uvs[idx * 2 + 1] = u;
    }
  }

  // Smooth normals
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
      if (nVec.lengthSq() === 0) nVec.set(0, 0, 1);

      normals[idx * 3] = nVec.x;
      normals[idx * 3 + 1] = nVec.y;
      normals[idx * 3 + 2] = nVec.z;
    }
  }

  const totalVerts = gridCount * 2;
  const positions = new Float32Array(totalVerts * 3);
  const allUvs = new Float32Array(totalVerts * 2);

  for (let iu = 0; iu <= uSegments; iu++) {
    const u = iu / uSegments;
    for (let iv = 0; iv <= vSegments; iv++) {
      const v = (iv / vSegments) * 2 - 1;
      const idx = iu * cols + iv;
      const edgeTaper = 1 - 0.65 * Math.max(Math.pow(u, 2), Math.pow(Math.abs(v), 2));
      const halfT = thickness * 0.5 * Math.max(0.25, edgeTaper);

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

  geometry.userData.evaluateSurface = evaluateSurface;
  geometry.userData.stage2 = {
    petalId,
    layerId,
    uSegments,
    vSegments,
  };

  return geometry;
}
