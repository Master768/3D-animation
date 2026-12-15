import React from 'react';

export default function FlowerLighting({ lighting }) {
  return (
    <group name="flower-lighting">
      {/* Ambient base so dark inner petal folds and stem remain visible */}
      <ambientLight intensity={lighting.ambientIntensity} color="#ffd6e7" />

      {/* 1. Soft pink-tinted key light from upper front */}
      <directionalLight
        position={[3.5, 6.2, 5.5]}
        intensity={lighting.keyIntensity}
        color="#ffe0ed"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />

      {/* 2. Front-left fill light to reveal layered petal folds, stem, and leaves */}
      <directionalLight
        position={[-4.2, 1.5, 4.8]}
        intensity={lighting.fillIntensity}
        color="#f5d0fe"
      />

      {/* 3. Rim light from behind-above to separate silhouette from pure black */}
      <spotLight
        position={[-1.0, 5.5, -5.8]}
        angle={0.75}
        penumbra={0.9}
        intensity={lighting.rimIntensity * 14}
        color="#f9a8d4"
      />

      {/* 4. Dedicated green-tinted fill for the stem and leaves */}
      <directionalLight
        position={[2.2, -1.5, 4.5]}
        intensity={lighting.stemIntensity}
        color="#bbf7d0"
      />
    </group>
  );
}
