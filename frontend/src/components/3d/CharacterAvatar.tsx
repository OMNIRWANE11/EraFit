'use client';

import { useFrame } from '@react-three/fiber';
import * as React from 'react';
import * as THREE from 'three';
import { getSkinRoughnessMap } from '@/components/3d/proceduralTextures';
import {
  computeBodyFrame,
  createSculptedHeadGeometry,
  createTorsoBufferGeometry,
  dampMeasurements,
  orientLimbBetween,
  updateTorsoGeometry,
} from '@/components/3d/proportions';
import {
  CharacterPose,
  HAIR_COLORS,
  HairStyle,
  MannequinBuild,
  SKIN_TONES,
} from '@/components/3d/types';
import { MannequinMeasurements } from '@/types/erafit';

interface CharacterAvatarProps {
  measurements: MannequinMeasurements;
  build: MannequinBuild;
  pose: CharacterPose;
  skinToneId: string;
  hairStyle: HairStyle;
  hairColorId: string;
  hatEquipped: boolean;
}

function createLatheFromRadii(profile: Array<[number, number]>, segments = 24): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geom = new THREE.LatheGeometry(pts, segments);
  geom.computeVertexNormals();
  return geom;
}

function HandMesh({
  side,
  skinMatProps,
}: {
  side: -1 | 1;
  skinMatProps: Record<string, unknown>;
}) {
  const fingers = [
    { name: 'index', x: side * 0.011, len: 0.044, r: 0.0052 },
    { name: 'middle', x: side * 0.003, len: 0.048, r: 0.0054 },
    { name: 'ring', x: -side * 0.005, len: 0.044, r: 0.005 },
    { name: 'pinky', x: -side * 0.012, len: 0.036, r: 0.0044 },
  ];

  return (
    <group>
      {/* Palm */}
      <mesh position={[0, -0.024, 0]} scale={[0.92, 1.18, 0.45]} castShadow>
        <sphereGeometry args={[0.024, 14, 14]} />
        <meshPhysicalMaterial {...skinMatProps} />
      </mesh>
      {/* Opposable Thumb */}
      <mesh
        position={[side * 0.02, -0.02, 0.014]}
        rotation={[0.45, 0, -side * 0.55]}
        castShadow
      >
        <cylinderGeometry args={[0.0056, 0.0044, 0.034, 10]} />
        <meshPhysicalMaterial {...skinMatProps} />
      </mesh>
      {/* 4 Articulated Fingers with relaxed natural curl */}
      {fingers.map((f) => (
        <group key={f.name} position={[f.x, -0.047, 0.003]} rotation={[0.24, 0, side * 0.04]}>
          <mesh position={[0, -f.len * 0.28, 0]} castShadow>
            <cylinderGeometry args={[f.r, f.r * 0.88, f.len * 0.56, 10]} />
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
          <mesh position={[0, -f.len * 0.68, 0.004]} rotation={[0.32, 0, 0]} castShadow>
            <cylinderGeometry args={[f.r * 0.86, f.r * 0.68, f.len * 0.46, 10]} />
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function HairMesh({
  style,
  color,
  hatEquipped,
}: {
  style: HairStyle;
  color: string;
  hatEquipped: boolean;
}) {
  const crownScaleY = hatEquipped ? 0.72 : 1;

  return (
    <group>
      {/* Cranial Hair Base Cap */}
      <mesh
        position={[0, 0.038, -0.012]}
        scale={[1.03, 0.92 * crownScaleY, 1.04]}
        castShadow
      >
        <sphereGeometry args={[0.094, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color={color} roughness={0.78} />
      </mesh>

      {/* Back Hair Volume */}
      <mesh position={[0, 0.008, -0.044]} scale={[0.96, 1.06, 0.76]} castShadow>
        <sphereGeometry args={[0.086, 20, 16]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>

      {style === 'cropped' && !hatEquipped && (
        <mesh position={[0, 0.088, 0.025]} rotation={[0.28, 0, 0]} scale={[1.15, 0.45, 0.88]} castShadow>
          <sphereGeometry args={[0.068, 18, 14]} />
          <meshStandardMaterial color={color} roughness={0.76} />
        </mesh>
      )}

      {style === 'quiff' && !hatEquipped && (
        <mesh
          position={[0.008, 0.114, 0.038]}
          rotation={[0.42, 0.08, -0.1]}
          scale={[0.88, 0.62, 1.05]}
          castShadow
        >
          <sphereGeometry args={[0.066, 20, 16]} />
          <meshStandardMaterial color={color} roughness={0.72} />
        </mesh>
      )}

      {style === 'flowing' && (
        <group>
          {/* Left & Right Layered Side Waves sweeping cleanly behind ears/shoulders */}
          {([-1, 1] as const).map((side) => (
            <mesh
              key={side}
              position={[side * 0.072, -0.055, -0.032]}
              rotation={[0.08, 0, side * 0.14]}
              scale={[0.42, 1.48, 0.56]}
              castShadow
            >
              <sphereGeometry args={[0.078, 18, 16]} />
              <meshStandardMaterial color={color} roughness={0.74} />
            </mesh>
          ))}
          <mesh position={[0, -0.075, -0.068]} scale={[0.92, 1.55, 0.45]} castShadow>
            <sphereGeometry args={[0.082, 18, 16]} />
            <meshStandardMaterial color={color} roughness={0.74} />
          </mesh>
        </group>
      )}

      {style === 'bun' && !hatEquipped && (
        <mesh position={[0, 0.105, -0.065]} scale={[1, 0.92, 0.95]} castShadow>
          <sphereGeometry args={[0.05, 18, 16]} />
          <meshStandardMaterial color={color} roughness={0.75} />
        </mesh>
      )}
    </group>
  );
}

export function CharacterAvatar({
  measurements,
  build,
  pose,
  skinToneId,
  hairStyle,
  hairColorId,
  hatEquipped,
}: CharacterAvatarProps) {
  const skinPreset = React.useMemo(
    () => SKIN_TONES.find((s) => s.id === skinToneId) || SKIN_TONES[1],
    [skinToneId]
  );
  const hairPreset = React.useMemo(
    () => HAIR_COLORS.find((h) => h.id === hairColorId) || HAIR_COLORS[0],
    [hairColorId]
  );
  const skinRoughnessMap = React.useMemo(() => getSkinRoughnessMap(), []);

  const headGeom = React.useMemo(() => createSculptedHeadGeometry(build), [build]);
  React.useEffect(() => () => headGeom.dispose(), [headGeom]);

  const geometries = React.useMemo(() => {
    const torso = createTorsoBufferGeometry();

    const neck = createLatheFromRadii([
      [1.36, -0.5],
      [1.06, -0.2],
      [0.95, 0.25],
      [0.98, 0.5],
    ]);

    const thigh = createLatheFromRadii([
      [0.74, -0.5],
      [0.85, -0.2],
      [0.96, 0.15],
      [1.05, 0.42],
      [0.96, 0.5],
    ]);

    const calf = createLatheFromRadii([
      [0.64, -0.5],
      [0.68, -0.32],
      [0.95, 0.08],
      [1.02, 0.28],
      [0.88, 0.5],
    ]);

    const upperArm = createLatheFromRadii([
      [0.82, -0.5],
      [0.9, -0.15],
      [1.0, 0.2],
      [1.07, 0.45],
      [0.92, 0.5],
    ]);

    const forearm = createLatheFromRadii([
      [0.64, -0.5],
      [0.76, -0.15],
      [0.94, 0.22],
      [0.92, 0.48],
      [0.82, 0.5],
    ]);

    return { torso, neck, thigh, calf, upperArm, forearm };
  }, []);

  React.useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const currentM = React.useRef<MannequinMeasurements>({ ...measurements });
  const headGroupRef = React.useRef<THREE.Group>(null);
  const neckRef = React.useRef<THREE.Mesh>(null);

  const armRefs = React.useRef<
    Record<
      'L' | 'R',
      {
        shoulder: THREE.Mesh | null;
        upper: THREE.Mesh | null;
        elbow: THREE.Mesh | null;
        fore: THREE.Mesh | null;
        handGroup: THREE.Group | null;
      }
    >
  >({
    L: { shoulder: null, upper: null, elbow: null, fore: null, handGroup: null },
    R: { shoulder: null, upper: null, elbow: null, fore: null, handGroup: null },
  });

  const legRefs = React.useRef<
    Record<
      'L' | 'R',
      {
        hip: THREE.Mesh | null;
        thigh: THREE.Mesh | null;
        knee: THREE.Mesh | null;
        calf: THREE.Mesh | null;
        foot: THREE.Group | null;
      }
    >
  >({
    L: { hip: null, thigh: null, knee: null, calf: null, foot: null },
    R: { hip: null, thigh: null, knee: null, calf: null, foot: null },
  });

  const applyKinematics = React.useCallback(
    (m: MannequinMeasurements, breathPhase: number) => {
      const f = computeBodyFrame(m, build, pose, breathPhase);
      updateTorsoGeometry(geometries.torso, f, { clearance: 0 });

      const headX = f.pelvisShiftX * 0.6 + Math.sin(f.upperTiltZ) * 0.09;
      if (headGroupRef.current) {
        headGroupRef.current.position.set(headX, f.headY, 0.008);
        headGroupRef.current.rotation.set(0.02, f.headYaw, f.headTiltZ);
      }

      if (neckRef.current) {
        const neckTop = new THREE.Vector3(headX, f.headY - 0.075, 0.002);
        const neckBot = new THREE.Vector3(
          f.pelvisShiftX * 0.7 + Math.sin(f.upperTiltZ) * 0.055,
          f.shoulderTopY - 0.015,
          -0.004
        );
        orientLimbBetween(neckRef.current, neckTop, neckBot, f.neckR, f.neckR, 1.05);
      }

      // Left & Right Arms
      ([-1, 1] as const).forEach((side) => {
        const key = side === -1 ? 'L' : 'R';
        const refs = armRefs.current[key];
        const shoulder = side === -1 ? f.leftShoulder : f.rightShoulder;
        const elbow = side === -1 ? f.leftElbow : f.rightElbow;
        const wrist = side === -1 ? f.leftWrist : f.rightWrist;

        if (refs.shoulder) {
          refs.shoulder.position.copy(shoulder);
          refs.shoulder.scale.setScalar(f.armR * 1.1);
        }
        orientLimbBetween(refs.upper, shoulder, elbow, f.armR, f.armR);
        if (refs.elbow) {
          refs.elbow.position.copy(elbow);
          refs.elbow.scale.setScalar(f.armR * 0.85);
        }
        orientLimbBetween(refs.fore, elbow, wrist, f.armR * 0.86, f.armR * 0.86);

        if (refs.handGroup) {
          refs.handGroup.position.copy(wrist);
          refs.handGroup.rotation.set(0.08, side * -0.12, side * 0.08);
          const handScale = f.hScale * 0.96;
          refs.handGroup.scale.setScalar(handScale);
        }
      });

      // Left & Right Legs
      ([-1, 1] as const).forEach((side) => {
        const key = side === -1 ? 'L' : 'R';
        const refs = legRefs.current[key];
        const hip = side === -1 ? f.leftHip : f.rightHip;
        const knee = side === -1 ? f.leftKnee : f.rightKnee;
        const ankle = side === -1 ? f.leftAnkle : f.rightAnkle;

        if (refs.hip) {
          refs.hip.position.copy(hip);
          refs.hip.scale.setScalar(f.thighR * 0.92);
        }
        orientLimbBetween(refs.thigh, hip, knee, f.thighR, f.thighR * 1.02);
        if (refs.knee) {
          refs.knee.position.copy(knee);
          refs.knee.scale.setScalar(f.kneeR * 0.95);
        }
        orientLimbBetween(refs.calf, knee, ankle, f.kneeR * 0.96, f.kneeR * 0.98);

        if (refs.foot) {
          refs.foot.position.set(ankle.x, 0, ankle.z);
          refs.foot.rotation.set(0, side * 0.07, 0);
          const footScale = f.ankleR / 0.032;
          refs.foot.scale.set(footScale, f.hScale, footScale);
        }
      });
    },
    [build, pose, geometries.torso]
  );

  React.useLayoutEffect(() => {
    applyKinematics(currentM.current, 0);
  }, [applyKinematics]);

  useFrame(({ clock }, delta) => {
    dampMeasurements(currentM.current, measurements, 10, delta);
    const breathPhase = clock.getElapsedTime() * 1.65;
    applyKinematics(currentM.current, breathPhase);
  });

  const skinMatProps = {
    color: skinPreset.color,
    roughness: 0.56,
    roughnessMap: skinRoughnessMap || undefined,
    metalness: 0.02,
    sheen: 0.36,
    sheenRoughness: 0.65,
    sheenColor: skinPreset.sheenColor,
    clearcoat: 0.04,
  };

  return (
    <group>
      {/* Continuous Anatomical Torso */}
      <mesh geometry={geometries.torso} castShadow receiveShadow>
        <meshPhysicalMaterial {...skinMatProps} />
      </mesh>

      {/* Neck */}
      <mesh ref={neckRef} geometry={geometries.neck} castShadow>
        <meshPhysicalMaterial {...skinMatProps} />
      </mesh>

      {/* Sculpted Head, Facial Features & Styled Hair */}
      <group ref={headGroupRef}>
        <mesh geometry={headGeom} castShadow>
          <meshPhysicalMaterial {...skinMatProps} />
        </mesh>

        {/* Ears */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={`ear-${side}`}
            position={[side * 0.084, 0.002, -0.008]}
            rotation={[0, side * 0.25, side * -0.08]}
            scale={[0.35, 0.9, 0.55]}
            castShadow
          >
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
        ))}

        {/* Eyes & Eyebrows */}
        {([-1, 1] as const).map((side) => (
          <group key={`eye-${side}`} position={[side * 0.03, 0.012, 0.082]}>
            {/* Sclera */}
            <mesh scale={[1.15, 0.72, 0.72]}>
              <sphereGeometry args={[0.011, 14, 14]} />
              <meshStandardMaterial color="#f8f6f2" roughness={0.25} />
            </mesh>
            {/* Iris */}
            <mesh position={[0, 0, 0.0068]} scale={[0.92, 0.92, 0.5]}>
              <sphereGeometry args={[0.0062, 12, 12]} />
              <meshStandardMaterial color="#3c261b" roughness={0.35} />
            </mesh>
            {/* Pupil */}
            <mesh position={[0, 0, 0.0088]} scale={[0.85, 0.85, 0.4]}>
              <sphereGeometry args={[0.0032, 10, 10]} />
              <meshStandardMaterial color="#111111" roughness={0.15} />
            </mesh>
            {/* Eye Specular Catchlight */}
            <mesh position={[0.002, 0.0022, 0.0098]}>
              <sphereGeometry args={[0.0011, 6, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            {/* Upper Lash Crease */}
            <mesh position={[0, 0.0055, 0.004]} rotation={[0.25, 0, side * -0.1]}>
              <boxGeometry args={[0.021, 0.0022, 0.006]} />
              <meshStandardMaterial color="#241c18" roughness={0.7} />
            </mesh>
            {/* Eyebrow Arch */}
            <mesh
              position={[0, 0.019, 0.007]}
              rotation={[0.08, side * -0.15, side * (build === 'female' ? -0.14 : -0.06)]}
              scale={[1.0, build === 'female' ? 0.72 : 1.0, 1.0]}
            >
              <boxGeometry args={[0.027, 0.0046, 0.005]} />
              <meshStandardMaterial color={hairPreset.color} roughness={0.82} />
            </mesh>
          </group>
        ))}

        {/* Sculpted Nose */}
        <group position={[0, 0.002, 0.095]}>
          <mesh position={[0, 0.004, 0]} rotation={[-0.28, 0, 0]}>
            <cylinderGeometry args={[0.0045, 0.0075, 0.032, 10]} />
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
          <mesh position={[0, -0.011, 0.008]}>
            <sphereGeometry args={[0.0085, 12, 12]} />
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
          {([-1, 1] as const).map((side) => (
            <mesh key={side} position={[side * 0.0072, -0.014, 0.003]}>
              <sphereGeometry args={[0.0045, 8, 8]} />
              <meshPhysicalMaterial {...skinMatProps} />
            </mesh>
          ))}
        </group>

        {/* Sculpted Lips */}
        <group position={[0, -0.04, 0.088]}>
          <mesh position={[0, 0.003, 0.002]} scale={[1.65, 0.42, 0.75]}>
            <sphereGeometry args={[0.011, 14, 10]} />
            <meshPhysicalMaterial color={skinPreset.lipColor} roughness={0.42} clearcoat={0.14} />
          </mesh>
          <mesh position={[0, -0.003, 0.001]} scale={[1.45, 0.48, 0.75]}>
            <sphereGeometry args={[0.011, 14, 10]} />
            <meshPhysicalMaterial color={skinPreset.lipColor} roughness={0.38} clearcoat={0.18} />
          </mesh>
        </group>

        {/* Hair */}
        <HairMesh style={hairStyle} color={hairPreset.color} hatEquipped={hatEquipped} />
      </group>

      {/* Arms & 5-Finger Sculpted Hands */}
      {(['L', 'R'] as const).map((sideKey) => {
        const side = sideKey === 'L' ? -1 : 1;
        return (
          <group key={`char-arm-${sideKey}`}>
            <mesh
              ref={(el) => {
                armRefs.current[sideKey].shoulder = el;
              }}
              castShadow
            >
              <sphereGeometry args={[1, 18, 18]} />
              <meshPhysicalMaterial {...skinMatProps} />
            </mesh>
            <mesh
              ref={(el) => {
                armRefs.current[sideKey].upper = el;
              }}
              geometry={geometries.upperArm}
              castShadow
            >
              <meshPhysicalMaterial {...skinMatProps} />
            </mesh>
            <mesh
              ref={(el) => {
                armRefs.current[sideKey].elbow = el;
              }}
              castShadow
            >
              <sphereGeometry args={[1, 14, 14]} />
              <meshPhysicalMaterial {...skinMatProps} />
            </mesh>
            <mesh
              ref={(el) => {
                armRefs.current[sideKey].fore = el;
              }}
              geometry={geometries.forearm}
              castShadow
            >
              <meshPhysicalMaterial {...skinMatProps} />
            </mesh>
            <group
              ref={(el) => {
                armRefs.current[sideKey].handGroup = el;
              }}
            >
              <HandMesh side={side} skinMatProps={skinMatProps} />
            </group>
          </group>
        );
      })}

      {/* Legs & Sculpted Contoured Feet */}
      {(['L', 'R'] as const).map((sideKey) => (
        <group key={`char-leg-${sideKey}`}>
          <mesh
            ref={(el) => {
              legRefs.current[sideKey].hip = el;
            }}
            castShadow
          >
            <sphereGeometry args={[1, 16, 16]} />
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
          <mesh
            ref={(el) => {
              legRefs.current[sideKey].thigh = el;
            }}
            geometry={geometries.thigh}
            castShadow
          >
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
          <mesh
            ref={(el) => {
              legRefs.current[sideKey].knee = el;
            }}
            castShadow
          >
            <sphereGeometry args={[1, 14, 14]} />
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
          <mesh
            ref={(el) => {
              legRefs.current[sideKey].calf = el;
            }}
            geometry={geometries.calf}
            castShadow
          >
            <meshPhysicalMaterial {...skinMatProps} />
          </mesh>
          <group
            ref={(el) => {
              legRefs.current[sideKey].foot = el;
            }}
          >
            {/* Heel */}
            <mesh position={[0, 0.025, -0.01]} scale={[0.92, 0.65, 1.05]} castShadow>
              <sphereGeometry args={[0.032, 14, 14]} />
              <meshPhysicalMaterial {...skinMatProps} />
            </mesh>
            {/* Instep & Forefoot */}
            <mesh position={[0, 0.02, 0.052]} rotation={[0.16, 0, 0]} scale={[1.0, 0.56, 1.85]} castShadow>
              <sphereGeometry args={[0.032, 16, 14]} />
              <meshPhysicalMaterial {...skinMatProps} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
