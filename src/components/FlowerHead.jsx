import React, { useMemo } from 'react';
import { generateFlowerGeometry } from '../geometry/generateFlowerGeometry.js';
import PetalLayer from './PetalLayer.jsx';

export default function FlowerHead({ config }) {
  const layers = useMemo(() => generateFlowerGeometry(config), [config]);

  const { position, rotation, scale = 1 } = config.flowerHead;

  return (
    <group name="flower-head" position={position} rotation={rotation} scale={scale}>
      {layers.map((layer) => (
        <PetalLayer key={layer.id} layer={layer} />
      ))}

      {/* Concealed dark-magenta flower centre nestled inside the inner bud */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <sphereGeometry args={[config.centre.radius, 20, 16]} />
        <meshStandardMaterial
          color={config.centre.color}
          roughness={0.88}
          metalness={0.0}
        />
      </mesh>
    </group>
  );
}
