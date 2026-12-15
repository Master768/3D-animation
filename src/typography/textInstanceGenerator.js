import * as THREE from 'three';
import { distributeTextAcrossFlower } from '../algorithms/distributeText.js';

/**
 * Builds GPU InstancedBufferGeometry attributes from surface-packed curved rows
 * across all 57 petals, stem, receptacle, sepals, and leaves.
 */
export function buildTextInstancedGeometry(flowerConfig, typographyConfig, atlasEntries) {
  const instances = distributeTextAcrossFlower(flowerConfig, typographyConfig, atlasEntries);
  const count = instances.length;

  const aPosition = new Float32Array(count * 3);
  const aTangent = new Float32Array(count * 3);
  const aBitangent = new Float32Array(count * 3);
  const aNormal = new Float32Array(count * 3);
  const aScale = new Float32Array(count * 2);
  const aRotation = new Float32Array(count);
  const aUvRect = new Float32Array(count * 4);
  const aColor = new Float32Array(count * 3);
  const aOpacity = new Float32Array(count);
  const aComponentId = new Float32Array(count);

  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const s = instances[i];
    const i3 = i * 3;
    const i2 = i * 2;
    const i4 = i * 4;

    aPosition[i3] = s.position.x;
    aPosition[i3 + 1] = s.position.y;
    aPosition[i3 + 2] = s.position.z;

    aTangent[i3] = s.tangent.x;
    aTangent[i3 + 1] = s.tangent.y;
    aTangent[i3 + 2] = s.tangent.z;

    aBitangent[i3] = s.bitangent.x;
    aBitangent[i3 + 1] = s.bitangent.y;
    aBitangent[i3 + 2] = s.bitangent.z;

    aNormal[i3] = s.normal.x;
    aNormal[i3 + 1] = s.normal.y;
    aNormal[i3 + 2] = s.normal.z;

    aScale[i2] = s.height * s.aspect;
    aScale[i2 + 1] = s.height;

    aRotation[i] = s.rotation;

    aUvRect[i4] = s.uvRect[0];
    aUvRect[i4 + 1] = s.uvRect[1];
    aUvRect[i4 + 2] = s.uvRect[2];
    aUvRect[i4 + 3] = s.uvRect[3];

    tmpColor.set(s.colorHex);
    aColor[i3] = tmpColor.r;
    aColor[i3 + 1] = tmpColor.g;
    aColor[i3 + 2] = tmpColor.b;

    aOpacity[i] = s.opacity;
    aComponentId[i] = s.componentId;
  }

  const baseGeo = new THREE.PlaneGeometry(1, 1);
  const instGeo = new THREE.InstancedBufferGeometry();
  instGeo.index = baseGeo.index;
  instGeo.attributes.position = baseGeo.attributes.position;
  instGeo.attributes.uv = baseGeo.attributes.uv;
  instGeo.instanceCount = count;

  instGeo.setAttribute('aPosition', new THREE.InstancedBufferAttribute(aPosition, 3));
  instGeo.setAttribute('aTangent', new THREE.InstancedBufferAttribute(aTangent, 3));
  instGeo.setAttribute('aBitangent', new THREE.InstancedBufferAttribute(aBitangent, 3));
  instGeo.setAttribute('aNormal', new THREE.InstancedBufferAttribute(aNormal, 3));
  instGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(aScale, 2));
  instGeo.setAttribute('aRotation', new THREE.InstancedBufferAttribute(aRotation, 1));
  instGeo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(aUvRect, 4));
  instGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(aColor, 3));
  instGeo.setAttribute('aOpacity', new THREE.InstancedBufferAttribute(aOpacity, 1));
  instGeo.setAttribute('aComponentId', new THREE.InstancedBufferAttribute(aComponentId, 1));

  baseGeo.dispose();

  return { geometry: instGeo, count };
}
