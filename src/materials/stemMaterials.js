import * as THREE from 'three';

/**
 * Creates matte organic green material for the stem and receptacle.
 */
export function createStemMaterial(colorHex = '#1b4324') {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.78,
    metalness: 0.0,
  });
}

export function createReceptacleMaterial(colorHex = '#234f2c') {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.74,
    metalness: 0.0,
  });
}
