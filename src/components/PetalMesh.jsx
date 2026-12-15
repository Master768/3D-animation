import React, { useEffect, useMemo } from 'react';
import { createPetalMaterial } from '../materials/petalMaterials.js';

export default function PetalMesh({ geometry, position, rotation, color, layerId }) {
  const material = useMemo(() => createPetalMaterial(color, layerId), [color, layerId]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return (
    <group position={position} rotation={[0, rotation[1], 0]}>
      <mesh
        geometry={geometry}
        material={material}
        rotation={[rotation[0], 0, rotation[2]]}
        castShadow
        receiveShadow
      />
    </group>
  );
}
