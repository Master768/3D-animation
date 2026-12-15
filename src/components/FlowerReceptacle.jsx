import React, { useEffect, useMemo } from 'react';
import { createReceptacleMaterial } from '../materials/stemMaterials.js';
import { generateLeafGeometry } from '../geometry/generateLeafGeometry.js';

export default function FlowerReceptacle({ geometry, position, rotation, color }) {
  const material = useMemo(() => createReceptacleMaterial(color), [color]);

  // 6 pointed green calyx sepals flaring outward beneath the outer petals
  const { geometry: sepalGeo } = useMemo(
    () =>
      generateLeafGeometry({
        length: 0.85,
        maxWidth: 0.34,
        curvature: 0.24,
        thickness: 0.02,
        uSegments: 20,
        vSegments: 12,
        seed: 777,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      sepalGeo.dispose();
      material.dispose();
    };
  }, [geometry, sepalGeo, material]);

  const sepals = [0, 1, 2, 3, 4, 5].map((i) => (i / 6) * Math.PI * 2 + 0.25);

  return (
    <group name="flower-receptacle" position={position} rotation={rotation}>
      <mesh
        geometry={geometry}
        material={material}
        castShadow
        receiveShadow
      />
      {sepals.map((az, idx) => (
        <group key={idx} rotation={[0, az, 0]}>
          <mesh
            geometry={sepalGeo}
            material={material}
            position={[0.46, -0.08, 0]}
            rotation={[0, 0, -0.36]}
            castShadow
            receiveShadow
          />
        </group>
      ))}
    </group>
  );
}
