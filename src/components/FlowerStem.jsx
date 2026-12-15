import React, { useEffect, useMemo } from 'react';
import { createStemMaterial } from '../materials/stemMaterials.js';

export default function FlowerStem({ geometry, color }) {
  const material = useMemo(() => createStemMaterial(color), [color]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return (
    <mesh
      name="flower-stem"
      geometry={geometry}
      material={material}
      castShadow
      receiveShadow
    />
  );
}
