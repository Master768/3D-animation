import * as THREE from 'three';

/**
 * Creates an organic, velvety MeshPhysicalMaterial for a rose petal.
 * Roughness 0.72-0.82, zero metalness, subtle sheen for soft botanical highlights.
 */
export function createPetalMaterial(colorHex, layerId = 'outer') {
  const roughness = layerId === 'inner' ? 0.68 : layerId === 'middle' ? 0.74 : 0.8;

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness,
    metalness: 0.0,
    sheen: 0.45,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color('#fbcfe8'),
    side: THREE.FrontSide,
  });
}
