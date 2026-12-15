import React, { useEffect, useMemo } from 'react';
import { generateLeafGeometry } from '../geometry/generateLeafGeometry.js';
import { createLeafMaterial, createLeafVeinMaterial } from '../materials/leafMaterials.js';

export default function FlowerLeaf({
  position,
  yaw = 0,
  pitch = 0.4,
  roll = 0,
  scale = 1,
  size = 1.35,
  curvature = 0.28,
  color = '#204e2a',
  veinColor = '#367542',
  seed = 101,
}) {
  const { geometry, veinGeometry } = useMemo(
    () =>
      generateLeafGeometry({
        length: size * scale,
        maxWidth: size * 0.45 * scale,
        curvature,
        seed,
      }),
    [size, scale, curvature, seed]
  );

  const bladeMat = useMemo(() => createLeafMaterial(color), [color]);
  const veinMat = useMemo(() => createLeafVeinMaterial(veinColor), [veinColor]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      veinGeometry.dispose();
      bladeMat.dispose();
      veinMat.dispose();
    };
  }, [geometry, veinGeometry, bladeMat, veinMat]);

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group rotation={[roll, 0, pitch]}>
        <mesh
          geometry={geometry}
          material={bladeMat}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={veinGeometry}
          material={veinMat}
          castShadow
        />
      </group>
    </group>
  );
}
