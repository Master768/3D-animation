import * as THREE from 'three';
import { createSeededRandom } from './seededRandom.js';

/**
 * Computes total surface area and cumulative triangle-area distribution for a BufferGeometry.
 */
export function buildTriangleAreaCDF(geometry) {
  const posAttr = geometry.attributes.position;
  const indexAttr = geometry.index;
  const triCount = indexAttr ? indexAttr.count / 3 : posAttr.count / 3;

  const cdf = new Float32Array(triCount);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  let totalArea = 0;

  for (let t = 0; t < triCount; t++) {
    const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
    const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

    a.fromBufferAttribute(posAttr, i0);
    b.fromBufferAttribute(posAttr, i1);
    c.fromBufferAttribute(posAttr, i2);

    ab.subVectors(b, a);
    ac.subVectors(c, a);
    cross.crossVectors(ab, ac);

    const area = 0.5 * cross.length();
    totalArea += area;
    cdf[t] = totalArea;
  }

  if (totalArea > 0) {
    for (let t = 0; t < triCount; t++) {
      cdf[t] /= totalArea;
    }
  }

  return { cdf, totalArea, triCount };
}

function binarySearchCDF(cdf, target) {
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (cdf[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/**
 * Samples `count` positions uniformly across a BufferGeometry's triangle surface
 * using area-weighted triangle selection and barycentric coordinates.
 *
 * Returns an array of { position: THREE.Vector3, normal: THREE.Vector3, uv: THREE.Vector2 }.
 */
export function sampleSurfacePositions(geometry, count, { seed = 20261215 } = {}) {
  const rng = createSeededRandom(seed);
  const posAttr = geometry.attributes.position;
  const normAttr = geometry.attributes.normal;
  const uvAttr = geometry.attributes.uv;
  const indexAttr = geometry.index;

  const { cdf } = buildTriangleAreaCDF(geometry);

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();

  const na = new THREE.Vector3();
  const nb = new THREE.Vector3();
  const nc = new THREE.Vector3();

  const uva = new THREE.Vector2();
  const uvb = new THREE.Vector2();
  const uvc = new THREE.Vector2();

  const samples = new Array(count);

  for (let s = 0; s < count; s++) {
    const triIdx = binarySearchCDF(cdf, rng());
    const i0 = indexAttr ? indexAttr.getX(triIdx * 3) : triIdx * 3;
    const i1 = indexAttr ? indexAttr.getX(triIdx * 3 + 1) : triIdx * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(triIdx * 3 + 2) : triIdx * 3 + 2;

    // Uniform barycentric sampling: P = (1 - u - v)A + uB + vC
    const r1 = Math.sqrt(rng());
    const r2 = rng();
    const w0 = 1 - r1;
    const w1 = r1 * (1 - r2);
    const w2 = r1 * r2;

    a.fromBufferAttribute(posAttr, i0);
    b.fromBufferAttribute(posAttr, i1);
    c.fromBufferAttribute(posAttr, i2);

    const position = new THREE.Vector3()
      .addScaledVector(a, w0)
      .addScaledVector(b, w1)
      .addScaledVector(c, w2);

    let normal;
    if (normAttr) {
      na.fromBufferAttribute(normAttr, i0);
      nb.fromBufferAttribute(normAttr, i1);
      nc.fromBufferAttribute(normAttr, i2);
      normal = new THREE.Vector3()
        .addScaledVector(na, w0)
        .addScaledVector(nb, w1)
        .addScaledVector(nc, w2)
        .normalize();
    } else {
      const ab = new THREE.Vector3().subVectors(b, a);
      const ac = new THREE.Vector3().subVectors(c, a);
      normal = new THREE.Vector3().crossVectors(ab, ac).normalize();
    }

    const uv = new THREE.Vector2(0.5, 0.5);
    if (uvAttr) {
      uva.fromBufferAttribute(uvAttr, i0);
      uvb.fromBufferAttribute(uvAttr, i1);
      uvc.fromBufferAttribute(uvAttr, i2);
      uv.set(
        uva.x * w0 + uvb.x * w1 + uvc.x * w2,
        uva.y * w0 + uvb.y * w1 + uvc.y * w2
      );
    }

    samples[s] = { position, normal, uv };
  }

  return samples;
}
