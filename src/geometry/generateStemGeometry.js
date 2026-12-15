import * as THREE from 'three';

/**
 * Generates an organic S-curved green stem TubeGeometry and tapered receptacle LatheGeometry.
 * Aligns the top of the stem curve directly with the bottom of the tilted receptacle
 * so there is zero disconnection or kink at the sepal/receptacle junction.
 */
export function generateStemGeometry({
  length = 4.5,
  thickness = 0.12,
  curvature = 0.24,
  radialSegments = 16,
  tubularSegments = 48,
  receptacleTopRadius = 0.62,
  receptacleBottomRadius = 0.072,
  receptacleHeight = 0.56,
  headPosition = [0, 1.3, 0],
  headRotation = [0.34, 0.18, 0],
} = {}) {
  // Compute exact world-space position & tangent of the receptacle's bottom tip
  const euler = new THREE.Euler(headRotation[0], headRotation[1], headRotation[2], 'XYZ');
  const headPos = new THREE.Vector3(headPosition[0], headPosition[1], headPosition[2]);

  // Start slightly inside the bottom of the receptacle for a seamless weld
  const localJoin = new THREE.Vector3(0, -receptacleHeight * 0.92, 0).applyEuler(euler).add(headPos);
  const localTangent = new THREE.Vector3(0, -1, 0).applyEuler(euler).normalize();

  const p1 = localJoin.clone().addScaledVector(localTangent, length * 0.18);
  const bottomY = localJoin.y - length;

  const curvePoints = [
    localJoin,
    p1,
    new THREE.Vector3(
      localJoin.x + curvature * 0.42,
      localJoin.y - length * 0.48,
      localJoin.z * 0.4 - curvature * 0.12
    ),
    new THREE.Vector3(
      localJoin.x + curvature * 0.14,
      localJoin.y - length * 0.78,
      curvature * 0.08
    ),
    new THREE.Vector3(-curvature * 0.18, bottomY, 0),
  ];

  const curve = new THREE.CatmullRomCurve3(curvePoints);
  const baseRadius = thickness * 0.5;
  const stemGeometry = new THREE.TubeGeometry(curve, tubularSegments, baseRadius, radialSegments, false);

  // Subtle taper toward the top of the stem
  const pos = stemGeometry.attributes.position;
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const ringSize = radialSegments + 1;

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments; // 0 = top (receptacle), 1 = bottom
    curve.getPointAt(t, center);
    const scale = 0.92 + 0.16 * Math.sin(t * Math.PI * 0.5);

    for (let j = 0; j < ringSize; j++) {
      const idx = i * ringSize + j;
      vertex.fromBufferAttribute(pos, idx);
      offset.subVectors(vertex, center).multiplyScalar(scale);
      vertex.copy(center).add(offset);
      pos.setXYZ(idx, vertex.x, vertex.y, vertex.z);
    }
  }
  stemGeometry.computeVertexNormals();

  // Tapered green receptacle smoothly bridging flower head to stem
  const lathePoints = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = bottom (stem), 1 = top (flower base)
    const y = -receptacleHeight + t * receptacleHeight;
    const bell = Math.pow(t, 0.68);
    const r = receptacleBottomRadius + (receptacleTopRadius - receptacleBottomRadius) * bell;
    lathePoints.push(new THREE.Vector2(r, y));
  }
  const receptacleGeometry = new THREE.LatheGeometry(lathePoints, 32);
  receptacleGeometry.computeVertexNormals();

  return { stemGeometry, receptacleGeometry, curve };
}
