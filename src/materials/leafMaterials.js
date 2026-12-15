import * as THREE from 'three';

/**
 * Creates dark/medium organic green materials for the leaf blade and central vein.
 */
export function createLeafMaterial(colorHex = '#204e2a') {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.72,
    metalness: 0.0,
  });
}

export function createLeafVeinMaterial(colorHex = '#367542') {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.66,
    metalness: 0.0,
  });
}
