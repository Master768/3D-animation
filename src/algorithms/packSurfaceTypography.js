import * as THREE from 'three';

/**
 * Computes orthonormal surface basis { T, B, N } at (u, v) where T follows the
 * provided 3D curve direction and N is the outward surface normal.
 */
function computeBasisAtCurve(evalWorld, u, v, curveTangentWorld) {
  const eps = 0.015;
  const p = evalWorld(u, v);
  const pV = evalWorld(u, Math.min(1, v + eps));
  const pU = evalWorld(Math.min(1, u + eps), v);

  const dV = pV.sub(p);
  const dU = pU.sub(p);
  const N = new THREE.Vector3().crossVectors(dV, dU).normalize();
  if (N.lengthSq() < 1e-6) N.set(0, 0, 1);

  // Project curve tangent onto the tangent plane perpendicular to N
  const T = curveTangentWorld
    .clone()
    .addScaledVector(N, -curveTangentWorld.dot(N))
    .normalize();
  if (T.lengthSq() < 1e-6) T.copy(dV).normalize();

  const B = new THREE.Vector3().crossVectors(N, T).normalize();
  return { p, T, B, N };
}

/**
 * Packs phrases sequentially along an arbitrary parametric curve uvFn(t) on the surface.
 */
function packAlongUVCurve({
  evalWorld,
  uvFn,
  atlasEntries,
  nextLanguageIndex,
  phraseHeight,
  wordGapFactor,
  surfaceOffset,
  palette,
  componentId,
  opacityMin,
  opacityMax,
  rng,
  samples = 24,
  heightJitter = 0,
}) {
  const instances = [];
  const tList = new Float32Array(samples + 1);
  const sList = new Float32Array(samples + 1);

  let totalArc = 0;
  const uv0 = uvFn(0);
  let prevPt = evalWorld(uv0.u, uv0.v);
  tList[0] = 0;
  sList[0] = 0;

  for (let k = 1; k <= samples; k++) {
    const t = k / samples;
    const uv = uvFn(t);
    const pt = evalWorld(uv.u, uv.v);
    totalArc += pt.distanceTo(prevPt);
    tList[k] = t;
    sList[k] = totalArc;
    prevPt = pt;
  }

  if (totalArc < phraseHeight * 0.8) return instances;

  const tAtArc = (sTarget) => {
    for (let k = 1; k <= samples; k++) {
      if (sList[k] >= sTarget) {
        const span = sList[k] - sList[k - 1] || 1e-5;
        const f = (sTarget - sList[k - 1]) / span;
        return tList[k - 1] + (tList[k] - tList[k - 1]) * f;
      }
    }
    return 1;
  };

  const wordGap = phraseHeight * wordGapFactor;
  let sCursor = rng() * (phraseHeight * 0.25);

  while (sCursor < totalArc) {
    const langIdx = nextLanguageIndex();
    const entry = atlasEntries[langIdx];
    const h =
      heightJitter > 0
        ? phraseHeight * (1 + (rng() - 0.5) * heightJitter)
        : phraseHeight;
    const phraseWidth = h * entry.aspect;

    if (sCursor + phraseWidth > totalArc) break;

    const tCenter = tAtArc(sCursor + phraseWidth * 0.5);
    const dt = 0.015;
    const uvC = uvFn(tCenter);
    const uvPrev = uvFn(Math.max(0, tCenter - dt));
    const uvNext = uvFn(Math.min(1, tCenter + dt));

    const pPrev = evalWorld(uvPrev.u, uvPrev.v);
    const pNext = evalWorld(uvNext.u, uvNext.v);
    const curveDir = pNext.sub(pPrev).normalize();

    const { p, T, B, N } = computeBasisAtCurve(evalWorld, uvC.u, uvC.v, curveDir);
    const worldPos = p.clone().addScaledVector(N, surfaceOffset);
    const colorHex = palette[Math.floor(rng() * palette.length)];
    const opacity = opacityMin + rng() * (opacityMax - opacityMin);

    instances.push({
      position: worldPos,
      tangent: T,
      bitangent: B,
      normal: N,
      height: h,
      aspect: entry.aspect,
      uvRect: entry.uvRect,
      rotation: (rng() - 0.5) * 0.03,
      colorHex,
      opacity,
      componentId,
    });

    sCursor += phraseWidth + wordGap;
  }

  return instances;
}

/**
 * 4-Zone Botanical Typography Packing (preserves exact 3D petal/leaf shape):
 * 1. Outer margins (left, right, top rim) — bright crisp outline
 * 2. Central midrib spine (v = 0) — bright longitudinal vein
 * 3. Left half angled vein rows (gently angled)
 * 4. Right half angled vein rows (steeper asymmetric botanical angle)
 */
export function packBotanicalSurface({
  evaluateSurface,
  worldMatrix,
  atlasEntries,
  nextLanguageIndex,
  sizeRange,
  surfaceOffset = 0.002,
  palette,
  componentId,
  rng,
  includeTopRim = true,
}) {
  const instances = [];
  const evalWorld = (u, v) => evaluateSurface(u, v).applyMatrix4(worldMatrix);
  const baseH = (sizeRange.min + sizeRange.max) * 0.5;

  // Zone 1: Crisp Outer Margins
  instances.push(
    ...packAlongUVCurve({
      evalWorld,
      uvFn: (t) => ({ u: 0.06 + t * 0.9, v: -0.94 }),
      atlasEntries,
      nextLanguageIndex,
      phraseHeight: baseH * 1.1,
      wordGapFactor: 0.14,
      surfaceOffset,
      palette,
      componentId,
      opacityMin: 0.9,
      opacityMax: 1.0,
      rng,
    })
  );
  instances.push(
    ...packAlongUVCurve({
      evalWorld,
      uvFn: (t) => ({ u: 0.06 + t * 0.9, v: 0.94 }),
      atlasEntries,
      nextLanguageIndex,
      phraseHeight: baseH * 1.1,
      wordGapFactor: 0.14,
      surfaceOffset,
      palette,
      componentId,
      opacityMin: 0.9,
      opacityMax: 1.0,
      rng,
    })
  );
  if (includeTopRim) {
    instances.push(
      ...packAlongUVCurve({
        evalWorld,
        uvFn: (t) => ({ u: 0.96, v: -0.92 + t * 1.84 }),
        atlasEntries,
        nextLanguageIndex,
        phraseHeight: baseH * 1.1,
        wordGapFactor: 0.14,
        surfaceOffset,
        palette,
        componentId,
        opacityMin: 0.92,
        opacityMax: 1.0,
        rng,
      })
    );
  }

  // Zone 2: Bright Central Midrib (v = 0)
  instances.push(
    ...packAlongUVCurve({
      evalWorld,
      uvFn: (t) => ({ u: 0.07 + t * 0.87, v: 0 }),
      atlasEntries,
      nextLanguageIndex,
      phraseHeight: baseH * 1.16,
      wordGapFactor: 0.14,
      surfaceOffset: surfaceOffset + 0.001,
      palette,
      componentId,
      opacityMin: 0.92,
      opacityMax: 1.0,
      rng,
    })
  );

  // Measure longitudinal length for vein row count
  let totalULen = 0;
  let prevC = evalWorld(0.06, 0);
  for (let i = 1; i <= 16; i++) {
    const curC = evalWorld(0.06 + (0.88 * i) / 16, 0);
    totalULen += curC.distanceTo(prevC);
    prevC = curC;
  }
  const veinRows = Math.max(12, Math.round(totalULen / (baseH * 0.56)));

  // Zone 3: Left Half (v in [-0.88, -0.06], gently angled upward +0.22)
  for (let r = 0; r <= veinRows; r++) {
    const u0 = 0.05 + (0.88 * r) / veinRows;
    const slope = 0.22;
    instances.push(
      ...packAlongUVCurve({
        evalWorld,
        uvFn: (t) => {
          const v = -0.06 - t * 0.82;
          const u = Math.min(0.94, Math.max(0.05, u0 + slope * (-v)));
          return { u, v };
        },
        atlasEntries,
        nextLanguageIndex,
        phraseHeight: baseH * 0.88,
        wordGapFactor: 0.1,
        surfaceOffset,
        palette,
        componentId,
        opacityMin: 0.52,
        opacityMax: 0.9,
        rng,
        samples: 14,
        heightJitter: 0.24,
      })
    );
  }

  // Zone 4: Right Half (v in [+0.06, +0.88], steeper botanical vein angle -0.38)
  for (let r = 0; r <= veinRows; r++) {
    const u0 = 0.12 + (0.9 * r) / veinRows;
    const slope = -0.38;
    instances.push(
      ...packAlongUVCurve({
        evalWorld,
        uvFn: (t) => {
          const v = 0.06 + t * 0.82;
          const u = Math.min(0.94, Math.max(0.05, u0 + slope * v));
          return { u, v };
        },
        atlasEntries,
        nextLanguageIndex,
        phraseHeight: baseH * 0.88,
        wordGapFactor: 0.1,
        surfaceOffset,
        palette,
        componentId,
        opacityMin: 0.52,
        opacityMax: 0.9,
        rng,
        samples: 14,
        heightJitter: 0.24,
      })
    );
  }

  return instances;
}

/**
 * Packs multilingual phrases in curved rows along cylindrical surfaces (stem, receptacle).
 */
export function packCurvedRowsOnSurface({
  evaluateSurface,
  worldMatrix,
  atlasEntries,
  nextLanguageIndex,
  sizeRange,
  rowSpacingFactor = 0.88,
  wordGapFactor = 0.22,
  surfaceOffset = 0.002,
  palette,
  componentId,
  rng,
  uStart = 0.05,
  uEnd = 0.97,
  vRange = 0.94,
}) {
  const instances = [];
  const evalWorld = (u, v) => evaluateSurface(u, v).applyMatrix4(worldMatrix);

  let totalUWorldLen = 0;
  let prevC = evalWorld(uStart, 0);
  for (let i = 1; i <= 20; i++) {
    const u = uStart + ((uEnd - uStart) * i) / 20;
    const curC = evalWorld(u, 0);
    totalUWorldLen += curC.distanceTo(prevC);
    prevC = curC;
  }

  const avgHeight = (sizeRange.min + sizeRange.max) * 0.5;
  const approxRows = Math.max(8, Math.round(totalUWorldLen / (avgHeight * rowSpacingFactor)));

  for (let r = 0; r <= approxRows; r++) {
    const u = uStart + ((uEnd - uStart) * r) / approxRows;
    instances.push(
      ...packAlongUVCurve({
        evalWorld,
        uvFn: (t) => ({ u, v: -vRange + t * (2 * vRange) }),
        atlasEntries,
        nextLanguageIndex,
        phraseHeight: avgHeight,
        wordGapFactor,
        surfaceOffset,
        palette,
        componentId,
        opacityMin: 0.82,
        opacityMax: 1.0,
        rng,
        samples: 20,
      })
    );
  }

  return instances;
}
