import React from 'react';
import PetalMesh from './PetalMesh.jsx';

export default function PetalLayer({ layer }) {
  return (
    <group name={`petal-layer-${layer.id}`}>
      {layer.petals.map((petal) => (
        <PetalMesh
          key={petal.id}
          geometry={petal.geometry}
          position={petal.position}
          rotation={petal.rotation}
          color={petal.color}
          layerId={petal.layerId}
        />
      ))}
    </group>
  );
}
