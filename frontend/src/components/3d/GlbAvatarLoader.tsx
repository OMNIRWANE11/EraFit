'use client';

import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as React from 'react';
import * as THREE from 'three';
import { CharacterAvatar } from '@/components/3d/CharacterAvatar';
import { dampMeasurements } from '@/components/3d/proportions';
import { CharacterPose, HairStyle, MannequinBuild, SKIN_TONES } from '@/components/3d/types';
import { MannequinMeasurements } from '@/types/erafit';

export interface GlbAvailability {
  maleUrl: string | null;
  femaleUrl: string | null;
}

class GlbLoadErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { failed: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function applyMorphTargetsFromMeasurements(
  meshes: THREE.Mesh[],
  m: MannequinMeasurements
) {
  const normalized: Record<string, number> = {
    height: Math.max(0, Math.min(1, (m.heightCm - 145) / 60)),
    chest: Math.max(0, Math.min(1, (m.chestCm - 75) / 55)),
    bust: Math.max(0, Math.min(1, (m.chestCm - 75) / 55)),
    waist: Math.max(0, Math.min(1, (m.waistCm - 55) / 65)),
    hips: Math.max(0, Math.min(1, (m.hipsCm - 75) / 60)),
    shoulders: Math.max(0, Math.min(1, (m.shouldersCm - 35) / 25)),
  };

  for (const mesh of meshes) {
    const dict = mesh.morphTargetDictionary;
    const influences = mesh.morphTargetInfluences;
    if (!dict || !influences) continue;

    for (const [key, idx] of Object.entries(dict)) {
      const lower = key.toLowerCase();
      for (const [paramName, val] of Object.entries(normalized)) {
        if (lower.includes(paramName)) {
          influences[idx] = val;
          break;
        }
      }
    }
  }
}

function GlbAvatarMesh({
  url,
  measurements,
  skinToneId,
}: {
  url: string;
  measurements: MannequinMeasurements;
  skinToneId: string;
}) {
  const gltf = useGLTF(url);
  const groupRef = React.useRef<THREE.Group>(null);
  const currentM = React.useRef<MannequinMeasurements>({ ...measurements });

  const skinPreset = React.useMemo(
    () => SKIN_TONES.find((s) => s.id === skinToneId) || SKIN_TONES[1],
    [skinToneId]
  );

  const { clonedScene, nativeHeight, morphMeshes } = React.useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    clone.position.set(-center.x, -box.min.y, -center.z);
    const collectedMorphs: THREE.Mesh[] = [];

    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
          collectedMorphs.push(mesh);
        }
        if (mesh.material instanceof THREE.MeshStandardMaterial) {
          const clonedMat = mesh.material.clone() as THREE.MeshStandardMaterial;
          clonedMat.color.lerp(new THREE.Color(skinPreset.color), 0.25);
          mesh.material = clonedMat;
        }
      }
    });

    return {
      clonedScene: clone,
      nativeHeight: size.y || 1.72,
      morphMeshes: collectedMorphs,
    };
  }, [gltf.scene, skinPreset.color]);

  useFrame((_, delta) => {
    dampMeasurements(currentM.current, measurements, 10, delta);
    const m = currentM.current;
    applyMorphTargetsFromMeasurements(morphMeshes, m);

    if (groupRef.current) {
      const yScale = (m.heightCm / 100) / nativeHeight;
      const xScale = ((m.shouldersCm / 44 + m.hipsCm / 95) * 0.5) * yScale;
      const zScale = ((m.chestCm / 94 + m.waistCm / 78) * 0.5) * yScale;
      groupRef.current.scale.set(xScale, yScale, zScale);
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
}

export function AvatarModel({
  measurements,
  build,
  pose,
  skinToneId,
  hairStyle,
  hairColorId,
  hatEquipped,
  glbAvailability,
}: {
  measurements: MannequinMeasurements;
  build: MannequinBuild;
  pose: CharacterPose;
  skinToneId: string;
  hairStyle: HairStyle;
  hairColorId: string;
  hatEquipped: boolean;
  glbAvailability: GlbAvailability;
}) {
  const targetUrl =
    build === 'female' && glbAvailability.femaleUrl
      ? glbAvailability.femaleUrl
      : build === 'male' && glbAvailability.maleUrl
      ? glbAvailability.maleUrl
      : build === 'neutral' && glbAvailability.maleUrl
      ? glbAvailability.maleUrl
      : null;

  const proceduralAvatar = (
    <CharacterAvatar
      measurements={measurements}
      build={build}
      pose={pose}
      skinToneId={skinToneId}
      hairStyle={hairStyle}
      hairColorId={hairColorId}
      hatEquipped={hatEquipped}
    />
  );

  if (!targetUrl) {
    return proceduralAvatar;
  }

  return (
    <GlbLoadErrorBoundary fallback={proceduralAvatar}>
      <React.Suspense fallback={proceduralAvatar}>
        <GlbAvatarMesh
          url={targetUrl}
          measurements={measurements}
          skinToneId={skinToneId}
        />
      </React.Suspense>
    </GlbLoadErrorBoundary>
  );
}
