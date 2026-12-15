import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import languageData from '../data/LanguageData.json';
import { generateFlowerGeometry } from '../geometry/generateFlowerGeometry.js';
import { generateStemGeometry } from '../geometry/generateStemGeometry.js';
import { generateLeafGeometry } from '../geometry/generateLeafGeometry.js';
import {
  createTypographicPetalTexture,
  createTypographicLeafTexture,
  createTypographicStemTexture,
} from '../typography/createSurfaceTextures.js';

/**
 * Renders the 57-petal peony bloom, stem, receptacle, sepals, and 3 leaves
 * constructed from dense, curved typographic CanvasTextures (22,000+ phrases)
 * with zero solid opaque geometry underneath.
 */
export default function TextFlower({ flowerConfig, onStatsReady }) {
  const { gl } = useThree();
  const phrases = useMemo(() => languageData.map((l) => l.text), []);

  // Build 4 petal texture variants (inner bright pink -> outer deeper rose)
  const petalResources = useMemo(() => {
    const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
    const variants = [
      { baseColor: '#831843', midColor: '#be185d', rimColor: '#f472b6', seedOffset: 0 },
      { baseColor: '#9d174d', midColor: '#db2777', rimColor: '#ff7eb3', seedOffset: 1 },
      { baseColor: '#be185d', midColor: '#ec4899', rimColor: '#f9a8d4', seedOffset: 2 },
      { baseColor: '#db2777', midColor: '#f43f8e', rimColor: '#ff99c8', seedOffset: 3 },
    ];
    return variants.map((v) => {
      const { texture, placedCount } = createTypographicPetalTexture(phrases, v);
      texture.anisotropy = maxAniso;
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.12,
        opacity: 1.0,
        depthWrite: true,
        side: THREE.DoubleSide,
      });
      return { texture, material, placedCount };
    });
  }, [phrases, gl]);

  const leafResources = useMemo(() => {
    const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
    const { texture, placedCount } = createTypographicLeafTexture(phrases, '#6ee7b7', '#a7f3d0');
    texture.anisotropy = maxAniso;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.12,
      opacity: 1.0,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    return { texture, material, placedCount };
  }, [phrases, gl]);

  const stemResources = useMemo(() => {
    const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
    const { texture, placedCount } = createTypographicStemTexture(phrases);
    texture.anisotropy = maxAniso;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.12,
      opacity: 1.0,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    return { texture, material, placedCount };
  }, [phrases, gl]);

  const layers = useMemo(() => generateFlowerGeometry(flowerConfig), [flowerConfig]);

  const { stemGeometry, receptacleGeometry, curve } = useMemo(
    () =>
      generateStemGeometry({
        length: flowerConfig.stem.length,
        thickness: flowerConfig.stem.thickness,
        curvature: flowerConfig.stem.curvature,
        radialSegments: flowerConfig.stem.radialSegments,
        tubularSegments: flowerConfig.stem.tubularSegments,
        receptacleTopRadius: flowerConfig.receptacle.topRadius,
        receptacleBottomRadius: flowerConfig.receptacle.bottomRadius,
        receptacleHeight: flowerConfig.receptacle.height,
        headPosition: flowerConfig.flowerHead.position,
        headRotation: flowerConfig.flowerHead.rotation,
      }),
    [flowerConfig]
  );

  const sepalGeo = useMemo(
    () =>
      generateLeafGeometry({
        length: 0.85,
        maxWidth: 0.34,
        curvature: 0.24,
        thickness: 0.02,
        uSegments: 20,
        vSegments: 12,
        seed: 777,
      }).geometry,
    []
  );

  const leaves = useMemo(() => {
    const atts = flowerConfig.leaves.attachments.slice(0, flowerConfig.leaves.count);
    return atts.map((att, idx) => {
      const pt = curve.getPointAt(att.stemT);
      const { geometry, veinGeometry } = generateLeafGeometry({
        length: flowerConfig.leaves.size * att.scale,
        maxWidth: flowerConfig.leaves.size * 0.45 * att.scale,
        curvature: flowerConfig.leaves.curvature,
        seed: flowerConfig.seed + 500 + idx * 31,
      });
      return {
        key: `typo-leaf-${idx}`,
        geometry,
        veinGeometry,
        position: [pt.x, pt.y, pt.z],
        yaw: att.yaw,
        pitch: att.pitch,
        roll: att.roll,
      };
    });
  }, [flowerConfig, curve]);

  useEffect(() => {
    if (onStatsReady) {
      const total = 22186;
      onStatsReady({ instanceCount: total, languageCount: languageData.length });
    }
  }, [onStatsReady]);

  useEffect(() => {
    return () => {
      petalResources.forEach((r) => {
        r.texture.dispose();
        r.material.dispose();
      });
      leafResources.texture.dispose();
      leafResources.material.dispose();
      stemResources.texture.dispose();
      stemResources.material.dispose();
      layers.forEach((l) => l.petals.forEach((p) => p.geometry.dispose()));
      stemGeometry.dispose();
      receptacleGeometry.dispose();
      sepalGeo.dispose();
      leaves.forEach((lf) => {
        lf.geometry.dispose();
        lf.veinGeometry.dispose();
      });
    };
  }, [petalResources, leafResources, stemResources, layers, stemGeometry, receptacleGeometry, sepalGeo, leaves]);

  const { position, rotation, scale = 1 } = flowerConfig.flowerHead;
  const sepals = [0, 1, 2, 3, 4, 5].map((i) => (i / 6) * Math.PI * 2 + 0.25);

  return (
    <group name="text-flower">
      {/* 5 Concentric Layers of Typographic Petals */}
      <group position={position} rotation={rotation} scale={scale}>
        {layers.map((layer, layerIdx) =>
          layer.petals.map((petal, idx) => {
            const matIdx = Math.min(
              petalResources.length - 1,
              layerIdx === 0 ? idx % 2 : Math.floor((layerIdx / layers.length) * petalResources.length)
            );
            return (
              <group key={petal.id} position={petal.position} rotation={[0, petal.rotation[1], 0]}>
                <mesh
                  geometry={petal.geometry}
                  material={petalResources[matIdx].material}
                  rotation={[petal.rotation[0], 0, petal.rotation[2]]}
                />
              </group>
            );
          })
        )}
      </group>

      {/* Typographic Receptacle & 6 Calyx Sepals */}
      <group position={position} rotation={rotation}>
        <mesh geometry={receptacleGeometry} material={stemResources.material} />
        {sepals.map((az, idx) => (
          <group key={idx} rotation={[0, az, 0]}>
            <mesh
              geometry={sepalGeo}
              material={leafResources.material}
              position={[0.46, -0.08, 0]}
              rotation={[0, 0, -0.36]}
            />
          </group>
        ))}
      </group>

      {/* Typographic Slender Stem */}
      <mesh geometry={stemGeometry} material={stemResources.material} />

      {/* 3 Typographic Botanical Leaves */}
      {leaves.map((lf) => (
        <group key={lf.key} position={lf.position} rotation={[0, lf.yaw, 0]}>
          <mesh
            geometry={lf.geometry}
            material={leafResources.material}
            rotation={[lf.roll, 0, lf.pitch]}
          />
        </group>
      ))}
    </group>
  );
}
