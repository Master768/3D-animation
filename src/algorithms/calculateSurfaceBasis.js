import * as THREE from 'three';

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const FALLBACK_RIGHT = new THREE.Vector3(1, 0, 0);

/**
 * Constructs an orthonormal local coordinate basis { tangent, bitangent, normal }
 * where T x B = N, aligned with the surface curvature.
 */
export function calculateSurfaceBasis(
  worldNormal,
  { preferredDirection = null, orientationMode = 'surface', jitterAngle = 0 } = {}
) {
  const N = worldNormal.clone().normalize();
  const T = new THREE.Vector3();
  const B = new THREE.Vector3();

  if (preferredDirection) {
    // Project preferred direction onto the tangent plane perpendicular to N
    T.copy(preferredDirection).addScaledVector(N, -preferredDirection.dot(N));
  } else {
    // Derive stable horizontal tangent from world up
    const ref = Math.abs(N.dot(WORLD_UP)) > 0.94 ? FALLBACK_RIGHT : WORLD_UP;
    T.crossVectors(ref, N);
  }

  if (T.lengthSq() < 1e-6) {
    T.crossVectors(FALLBACK_RIGHT, N);
  }
  T.normalize();

  // B = N x T so that T x B = N
  B.crossVectors(N, T).normalize();

  // Apply subtle organic rotation around N when requested
  if (orientationMode === 'randomized' && jitterAngle !== 0) {
    const c = Math.cos(jitterAngle);
    const s = Math.sin(jitterAngle);
    const rotT = T.clone().multiplyScalar(c).addScaledVector(B, s);
    const rotB = B.clone().multiplyScalar(c).addScaledVector(T, -s);
    T.copy(rotT).normalize();
    B.copy(rotB).normalize();
  }

  return { tangent: T, bitangent: B, normal: N };
}
