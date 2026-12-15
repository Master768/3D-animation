import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import languageData from '../data/LanguageData.json';
import { typographyConfig } from '../config/typographyConfig.js';
import bloomVertexShader from '../shaders/bloomVertexShader.glsl?raw';
import bloomFragmentShader from '../shaders/bloomFragmentShader.glsl?raw';
import { createSeededRng } from '../geometry/generatePetalGeometry.js';
import { generateStemGeometry } from '../geometry/generateStemGeometry.js';
import { generateLeafGeometry } from '../geometry/generateLeafGeometry.js';
import { generateTextAtlas } from '../typography/generateTextAtlas.js';
import {
  createTypographicPetalTexture,
  createTypographicLeafTexture,
  createTypographicStemTexture,
} from '../typography/createSurfaceTextures.js';
import { buildPetalAnimationDescriptors } from '../animation/petalDeformation.js';
import { computePetalProgress } from '../animation/bloomTimeline.js';
import { smoothstep } from '../animation/easing.js';

const scatterVert = /* glsl */ `
  attribute vec3 aStartPos;
  attribute vec3 aTargetPos;
  attribute vec4 aUvRect;
  attribute vec3 aColor;
  attribute float aDelay;
  attribute float aScale;

  uniform float uScatterProgress; // 0..1 during scatter -> bud phase
  uniform float uTime;
  uniform float uAspect;
  uniform float uGlobalFade;

  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float win = 0.45;
    float localT = clamp((uScatterProgress - aDelay * (1.0 - win)) / win, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - localT, 3.0);

    // Spiral inward swirl as words fly from space into the bud & stem
    float swirlAngle = (1.0 - ease) * 2.4;
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec3 swirledStart = vec3(
      aStartPos.x * cs - aStartPos.z * sn,
      aStartPos.y,
      aStartPos.x * sn + aStartPos.z * cs
    );

    // Gentle ambient drift while scattered on screen before streaming inward
    vec3 drift = vec3(
      sin(uTime * 0.8 + aDelay * 12.0) * 0.18,
      cos(uTime * 0.7 + aStartPos.x) * 0.14,
      sin(uTime * 0.6 + aStartPos.z) * 0.18
    ) * (1.0 - ease);

    // Curved radial arc into the bud instead of snapping into a vertical column
    float arcLift = sin(ease * 3.14159265) * 1.1;
    vec3 radialDir = normalize(vec3(aTargetPos.x, 0.35, aTargetPos.z) + vec3(0.001));
    vec3 center = mix(swirledStart + drift, aTargetPos, ease) + radialDir * arcLift;

    vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);

    vec3 worldPos = center
      + camRight * (position.x * aScale * uAspect)
      + camUp    * (position.y * aScale);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
    vUv = aUvRect.xy + uv * aUvRect.zw;
    vColor = aColor;
    vAlpha = uGlobalFade * (0.45 + 0.55 * ease);
  }
`;

const scatterFrag = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 tex = texture2D(uAtlas, vUv);
    float a = tex.a * vAlpha;
    if (a < 0.08) discard;
    gl_FragColor = vec4(vColor * tex.rgb * 1.25, a);
  }
`;

const stemGrowVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const stemGrowFrag = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uStemGrowth; // 0 (top at bud) -> 1 (full stem down to base)
  uniform float uStemAlpha;
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  void main() {
    if (vUv.x > uStemGrowth) discard;
    vec4 tex = texture2D(uTexture, vUv);
    float a = tex.a * uStemAlpha;
    if (a < 0.08) discard;

    // Subtle silhouette rim outline along both sides of the curved stem
    float fresnel = pow(1.0 - abs(dot(normalize(vViewNormal), normalize(vViewDir))), 1.5);
    vec3 col = tex.rgb * 1.12 + vec3(0.75, 0.98, 0.85) * fresnel * 0.42;
    gl_FragColor = vec4(col, a);
  }
`;

export default function AnimatedFlower({
  flowerConfig,
  bloomConfig,
  renderMode = 'typography',
  bloomProgressRef,
  isPlaying,
  speed,
  onProgressTick,
  onStatsReady,
}) {
  const { gl } = useThree();
  const phrases = useMemo(() => languageData.map((l) => l.text), []);
  const headGroupRef = useRef(null);
  const flowerRootRef = useRef(null);
  const leafGroupRefs = useRef([]);
  const leafMeshRefs = useRef([]);
  const sepalRefs = useRef([]);
  const lastUiSyncRef = useRef(0);

  // Shared parametric UV grid for all GPU-deformed petals
  const sharedPetalGrid = useMemo(() => {
    const { uSegments, vSegments } = flowerConfig.petals.resolution;
    return new THREE.PlaneGeometry(1, 1, uSegments, vSegments);
  }, [flowerConfig.petals.resolution]);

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

  // Scatter particle cloud (responsive count & atlas size for smooth mobile 60fps)
  const scatterResources = useMemo(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const atlasCfg = isMobile
      ? { ...typographyConfig.atlas, size: 2048, fontSize: 34 }
      : typographyConfig.atlas;
    const atlas = generateTextAtlas(languageData, atlasCfg);
    atlas.texture.anisotropy = Math.min(isMobile ? 4 : 8, gl.capabilities.getMaxAnisotropy());

    const count = 10000;
    const rng = createSeededRng(flowerConfig.seed + 999);
    const aStartPos = new Float32Array(count * 3);
    const aTargetPos = new Float32Array(count * 3);
    const aUvRect = new Float32Array(count * 4);
    const aColor = new Float32Array(count * 3);
    const aDelay = new Float32Array(count);
    const aScale = new Float32Array(count);

    const headPos = new THREE.Vector3(...flowerConfig.flowerHead.position);
    const tmpCol = new THREE.Color();
    const pinkCols = ['#C94A6E', '#E07294', '#9E2F50', '#F5B5C8', '#6E1D34'];
    const greenCols = ['#7CB598', '#4F8268', '#B3DFC7'];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const i4 = i * 4;

      // Wide 3D cosmic scatter cloud
      const angle = rng() * Math.PI * 2;
      const rad = 3.5 + rng() * 9.5;
      aStartPos[i3] = Math.cos(angle) * rad;
      aStartPos[i3 + 1] = (rng() - 0.45) * 9.0;
      aStartPos[i3 + 2] = Math.sin(angle) * rad;

      const isStem = i >= count * 0.88;
      if (isStem) {
        // Follow the exact curved stem TubeGeometry path with tiny delicate words (no rectangular column!)
        const t = rng();
        const stemPt = curve.getPointAt(t);
        aTargetPos[i3] = stemPt.x + (rng() - 0.5) * 0.06;
        aTargetPos[i3 + 1] = stemPt.y;
        aTargetPos[i3 + 2] = stemPt.z + (rng() - 0.5) * 0.06;
        tmpCol.set(greenCols[Math.floor(rng() * greenCols.length)]);
        aDelay[i] = 0.1 + t * 0.6;
        aScale[i] = 0.022 + rng() * 0.014;
      } else {
        // Converge along a curved ovoid rosebud profile
        const bAngle = rng() * Math.PI * 2;
        const tY = rng();
        const bRad = (0.25 + 0.85 * Math.sin(Math.PI * Math.pow(tY, 0.72))) * (0.55 + 0.45 * rng());
        const bY = tY * 1.95;
        aTargetPos[i3] = headPos.x + Math.cos(bAngle) * bRad;
        aTargetPos[i3 + 1] = headPos.y + bY;
        aTargetPos[i3 + 2] = headPos.z + Math.sin(bAngle) * bRad;
        tmpCol.set(pinkCols[Math.floor(rng() * pinkCols.length)]);
        aDelay[i] = rng() * 0.7;
        aScale[i] = 0.032 + rng() * 0.024;
      }

      const entry = atlas.entries[i % atlas.entries.length];
      aUvRect[i4] = entry.uvRect[0];
      aUvRect[i4 + 1] = entry.uvRect[1];
      aUvRect[i4 + 2] = entry.uvRect[2];
      aUvRect[i4 + 3] = entry.uvRect[3];

      aColor[i3] = tmpCol.r;
      aColor[i3 + 1] = tmpCol.g;
      aColor[i3 + 2] = tmpCol.b;
    }

    const baseGeo = new THREE.PlaneGeometry(1, 1);
    const instGeo = new THREE.InstancedBufferGeometry();
    instGeo.index = baseGeo.index;
    instGeo.attributes.position = baseGeo.attributes.position;
    instGeo.attributes.uv = baseGeo.attributes.uv;
    instGeo.instanceCount = count;

    instGeo.setAttribute('aStartPos', new THREE.InstancedBufferAttribute(aStartPos, 3));
    instGeo.setAttribute('aTargetPos', new THREE.InstancedBufferAttribute(aTargetPos, 3));
    instGeo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(aUvRect, 4));
    instGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(aColor, 3));
    instGeo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(aDelay, 1));
    instGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(aScale, 1));
    baseGeo.dispose();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlas.texture },
        uScatterProgress: { value: 0 },
        uTime: { value: 0 },
        uAspect: { value: 2.2 },
        uGlobalFade: { value: 1 },
      },
      vertexShader: scatterVert,
      fragmentShader: scatterFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return { atlasTexture: atlas.texture, instGeo, material };
  }, [flowerConfig, curve, gl]);

  // 4 pure-text rich rose/magenta petal texture variants
  const petalTextures = useMemo(() => {
    const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
    const variants = [
      { baseColor: '#8A1C4A', midColor: '#C92A6D', rimColor: '#FF70B0', seedOffset: 0 },
      { baseColor: '#A32158', midColor: '#DB357B', rimColor: '#FF85BC', seedOffset: 1 },
      { baseColor: '#B82866', midColor: '#E8438A', rimColor: '#FF99C8', seedOffset: 2 },
      { baseColor: '#CC3173', midColor: '#F2559B', rimColor: '#FFB3D6', seedOffset: 3 },
    ];
    return variants.map((v) => {
      const { texture } = createTypographicPetalTexture(phrases, v);
      texture.anisotropy = maxAniso;
      return texture;
    });
  }, [phrases, gl]);

  const leafResources = useMemo(() => {
    const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
    const { texture } = createTypographicLeafTexture(phrases, '#7CB598', '#B3DFC7', '#4F8268');
    texture.anisotropy = maxAniso;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.12,
      opacity: 0,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    return { texture, material };
  }, [phrases, gl]);

  const stemResources = useMemo(() => {
    const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
    const { texture } = createTypographicStemTexture(phrases);
    texture.anisotropy = maxAniso;

    const stemMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: texture },
        uStemGrowth: { value: 0 },
        uStemAlpha: { value: 0.92 },
      },
      vertexShader: stemGrowVert,
      fragmentShader: stemGrowFrag,
      transparent: true,
      side: THREE.DoubleSide,
    });

    const recepMaterial = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.12,
      opacity: 0,
      depthWrite: true,
      side: THREE.DoubleSide,
    });

    return { texture, stemMaterial, recepMaterial };
  }, [phrases, gl]);

  const petalItems = useMemo(() => {
    const descriptors = buildPetalAnimationDescriptors(flowerConfig, bloomConfig);
    return descriptors.map((desc) => {
      const rng = createSeededRng(desc.seed);
      const phase1 = rng() * Math.PI * 2;
      const phase2 = rng() * Math.PI * 2;
      const asym = (rng() - 0.5) * 0.1;
      const ruffleFreq = 4.0 + rng() * 3.0;

      const texIdx = Math.min(
        petalTextures.length - 1,
        desc.layerIndex === 0
          ? desc.petalIndex % 2
          : Math.floor((desc.layerIndex / 5) * petalTextures.length)
      );

      const scatterAngle = rng() * Math.PI * 2;
      const scatterDist = 4.0 + rng() * 6.0;
      const scatterOffset = new THREE.Vector3(
        Math.cos(scatterAngle) * scatterDist,
        (rng() - 0.45) * 6.5,
        Math.sin(scatterAngle) * scatterDist
      );

      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTexture: { value: petalTextures[texIdx] },
          uLocalProgress: { value: 0 },
          uAssembleProgress: { value: 0 },
          uScatterOffset: { value: scatterOffset },
          uRevealAlpha: { value: 1 },
          uLength: { value: desc.length },
          uWidth: { value: desc.width },
          uCurvatureStart: { value: desc.curvatureStart },
          uCurvatureEnd: { value: desc.curvatureEnd },
          uCupStart: { value: desc.cupStart },
          uCupEnd: { value: desc.cupEnd },
          uCurlStart: { value: desc.curlStart },
          uCurlEnd: { value: desc.curlEnd },
          uDeformation: { value: desc.deformation },
          uPhase1: { value: phase1 },
          uPhase2: { value: phase2 },
          uAsym: { value: asym },
          uRuffleFreq: { value: ruffleFreq },
          uTwistAmount: { value: desc.twistAmount },
        },
        vertexShader: bloomVertexShader,
        fragmentShader: bloomFragmentShader,
        transparent: true,
        depthWrite: true,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
      });

      return {
        desc,
        material,
        meshRef: { current: null },
        pivotRef: { current: null },
      };
    });
  }, [flowerConfig, bloomConfig, petalTextures]);

  const sepalGeo = useMemo(
    () =>
      generateLeafGeometry({
        length: 1.35,
        maxWidth: 0.56,
        curvature: 0.36,
        thickness: 0.024,
        uSegments: 24,
        vSegments: 14,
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
        key: `anim-leaf-${idx}`,
        stemT: att.stemT,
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
      onStatsReady({ instanceCount: 22186, languageCount: languageData.length });
    }
  }, [onStatsReady]);

  useEffect(() => {
    return () => {
      sharedPetalGrid.dispose();
      scatterResources.atlasTexture.dispose();
      scatterResources.instGeo.dispose();
      scatterResources.material.dispose();
      petalTextures.forEach((t) => t.dispose());
      petalItems.forEach((p) => p.material.dispose());
      leafResources.texture.dispose();
      leafResources.material.dispose();
      stemResources.texture.dispose();
      stemResources.stemMaterial.dispose();
      stemResources.recepMaterial.dispose();
      stemGeometry.dispose();
      receptacleGeometry.dispose();
      sepalGeo.dispose();
      leaves.forEach((lf) => {
        lf.geometry.dispose();
        lf.veinGeometry.dispose();
      });
    };
  }, [
    sharedPetalGrid,
    scatterResources,
    petalTextures,
    petalItems,
    leafResources,
    stemResources,
    stemGeometry,
    receptacleGeometry,
    sepalGeo,
    leaves,
  ]);

  useFrame((state, delta) => {
    if (isPlaying && bloomProgressRef.current < 1) {
      bloomProgressRef.current = Math.min(
        1,
        bloomProgressRef.current + (delta * speed) / bloomConfig.duration
      );
    }

    const globalP = bloomProgressRef.current;
    const tClock = state.clock.elapsedTime;

    if (tClock - lastUiSyncRef.current > 0.05) {
      lastUiSyncRef.current = tClock;
      if (onProgressTick) onProgressTick(globalP);
    }

    // 1. Pre-animation scatter on screen (0.0 -> 0.10), then converge (0.10 -> 0.44)
    const scatterP = smoothstep(
      bloomConfig.scatterWindow.start,
      bloomConfig.scatterWindow.end,
      globalP
    );
    const scatterFade = (1.0 - smoothstep(0.28, 0.44, globalP)) * 0.85;
    scatterResources.material.uniforms.uScatterProgress.value = scatterP;
    scatterResources.material.uniforms.uTime.value = tClock;
    scatterResources.material.uniforms.uGlobalFade.value = scatterFade;

    // 2. Bud, Receptacle & Sepals reveal after initial scatter hold
    const budReveal = smoothstep(0.12, 0.28, globalP);
    stemResources.recepMaterial.opacity = smoothstep(0.16, 0.36, globalP) * 0.85;
    leafResources.material.opacity = smoothstep(0.16, 0.36, globalP) * 0.88;

    // Animate 6 sepals from cradling bud (+0.52 rad) -> sitting cleanly below outer petals (-0.46 rad)
    const sepalBloom = smoothstep(0.40, 0.74, globalP);
    const sepalEase = 1 - Math.pow(1 - sepalBloom, 3);
    for (let i = 0; i < sepalRefs.current.length; i++) {
      const sp = sepalRefs.current[i];
      if (sp) {
        sp.rotation.z = 0.52 + (-0.46 - 0.52) * sepalEase;
        sp.position.x = 0.34 + (0.30 - 0.34) * sepalEase;
        sp.position.y = -0.06 + (-0.22 - -0.06) * sepalEase;
      }
    }

    // 3. Stem grows downward from the bud (0.08 -> 0.38)
    const stemGrow = smoothstep(
      bloomConfig.stemGrowthWindow.start,
      bloomConfig.stemGrowthWindow.end,
      globalP
    );
    stemResources.stemMaterial.uniforms.uStemGrowth.value = stemGrow;

    // 4. Each leaf unfolds out from the stem as the growing stem reaches its attachment
    for (let i = 0; i < leafGroupRefs.current.length; i++) {
      const grp = leafGroupRefs.current[i];
      const lfMesh = leafMeshRefs.current[i];
      const base = leaves[i];
      const leafGrow = smoothstep(base.stemT - 0.06, base.stemT + 0.14, stemGrow);
      if (grp) {
        grp.scale.setScalar(Math.max(0.001, leafGrow));
      }
      if (lfMesh) {
        lfMesh.rotation.z = base.pitch + Math.sin(tClock * 0.8 + i * 1.4) * 0.025;
      }
    }

    // 5. All petals deform & bloom smoothly with deep, rich pink-magenta saturation
    const layerOpacityMap = [1.0, 0.96, 0.92, 0.88, 0.84];
    for (let i = 0; i < petalItems.length; i++) {
      const item = petalItems[i];
      const d = item.desc;
      const localP = computePetalProgress(
        globalP,
        d.layerWindow,
        d.openingDelay,
        d.durationScale
      );

      const petalAssemble = smoothstep(
        0.02 + d.openingDelay * 0.5,
        0.38 + d.openingDelay * 0.5,
        globalP
      );
      item.material.uniforms.uLocalProgress.value = localP;
      item.material.uniforms.uAssembleProgress.value = petalAssemble;
      const layerAlpha = layerOpacityMap[d.layerIndex] ?? 0.30;
      item.material.uniforms.uRevealAlpha.value = budReveal * layerAlpha;

      if (item.pivotRef.current) {
        const r = d.radialStart + (d.radialEnd - d.radialStart) * localP;
        item.pivotRef.current.position.set(
          Math.sin(d.azimuth) * r,
          d.yOffset,
          Math.cos(d.azimuth) * r
        );
      }

      if (item.meshRef.current) {
        const tilt = d.tiltStart + (d.tiltEnd - d.tiltStart) * localP;
        const gentleSway = Math.sin(tClock * 0.9 + d.petalIndex) * 0.012;
        item.meshRef.current.rotation.set(tilt + gentleSway, 0, d.roll);
      }
    }
    // Gentle continuous 3D rotation of the entire flower
    if (flowerRootRef.current) {
      flowerRootRef.current.rotation.y = tClock * 0.12;
    }
  });

  const showText = renderMode === 'typography' || renderMode === 'comparison';
  if (!showText) return null;

  const { position, rotation, scale = 1 } = flowerConfig.flowerHead;
  const sepals = [0, 1, 2, 3, 4, 5].map((i) => (i / 6) * Math.PI * 2 + 0.25);

  return (
    <group ref={flowerRootRef} name="animated-text-flower">
      {/* Swirling Scatter Text Cloud converging into Bud & Stem */}
      <mesh
        geometry={scatterResources.instGeo}
        material={scatterResources.material}
        frustumCulled={false}
      />

      {/* 55 GPU-Deformed Typographic Petals */}
      <group ref={headGroupRef} position={position} rotation={rotation} scale={scale}>
        {petalItems.map((item) => (
          <group
            key={item.desc.petalId}
            ref={(el) => {
              item.pivotRef.current = el;
            }}
            position={[
              Math.sin(item.desc.azimuth) * item.desc.radialStart,
              item.desc.yOffset,
              Math.cos(item.desc.azimuth) * item.desc.radialStart,
            ]}
            rotation={[0, item.desc.azimuth, 0]}
          >
            <mesh
              ref={(el) => {
                item.meshRef.current = el;
              }}
              geometry={sharedPetalGrid}
              material={item.material}
              rotation={[item.desc.tiltStart, 0, item.desc.roll]}
              frustumCulled={false}
            />
          </group>
        ))}
      </group>

      {/* Typographic Receptacle & 6 Animated Calyx Sepals (cradling bud -> blooming open) */}
      <group position={position} rotation={rotation}>
        <mesh geometry={receptacleGeometry} material={stemResources.recepMaterial} />
        {sepals.map((az, idx) => (
          <group key={idx} rotation={[0, az, 0]}>
            <mesh
              ref={(el) => {
                sepalRefs.current[idx] = el;
              }}
              geometry={sepalGeo}
              material={leafResources.material}
              position={[0.34, -0.06, 0]}
              rotation={[0, 0, 0.52]}
            />
          </group>
        ))}
      </group>

      {/* Growing Typographic Slender Stem */}
      <mesh geometry={stemGeometry} material={stemResources.stemMaterial} />

      {/* 3 Typographic Botanical Leaves unfolding from Stem */}
      {leaves.map((lf, idx) => (
        <group
          key={lf.key}
          ref={(el) => {
            leafGroupRefs.current[idx] = el;
          }}
          position={lf.position}
          rotation={[0, lf.yaw, 0]}
        >
          <mesh
            ref={(el) => {
              leafMeshRefs.current[idx] = el;
            }}
            geometry={lf.geometry}
            material={leafResources.material}
            rotation={[lf.roll, 0, lf.pitch]}
          />
        </group>
      ))}
    </group>
  );
}
