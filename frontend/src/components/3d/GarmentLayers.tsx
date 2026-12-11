'use client';

import { useFrame } from '@react-three/fiber';
import * as React from 'react';
import * as THREE from 'three';
import { getPBRFabricMaps } from '@/components/3d/proceduralTextures';
import {
  BodyFrame,
  computeBodyFrame,
  createDrapedTrouserLegGeometry,
  createTorsoBufferGeometry,
  dampMeasurements,
  orientLimbBetween,
  updateTorsoGeometry,
} from '@/components/3d/proportions';
import { CharacterPose, MannequinBuild } from '@/components/3d/types';
import { ClothingCategory, ClothingItem, MannequinMeasurements } from '@/types/erafit';

interface GarmentLayersProps {
  measurements: MannequinMeasurements;
  build: MannequinBuild;
  pose: CharacterPose;
  equippedItems: Partial<Record<ClothingCategory, ClothingItem>>;
}

function useFabricMaterialProps(item: ClothingItem) {
  const maps = React.useMemo(() => getPBRFabricMaps(item), [item]);
  return React.useMemo(
    () => ({
      color: '#ffffff',
      map: maps?.map,
      normalMap: maps?.normalMap,
      roughnessMap: maps?.roughnessMap,
      roughness: 1.0,
      normalScale: new THREE.Vector2(0.55, 0.55),
    }),
    [maps]
  );
}

function HatLayer({
  item,
  frameRef,
}: {
  item: ClothingItem;
  frameRef: React.MutableRefObject<BodyFrame>;
}) {
  const groupRef = React.useRef<THREE.Group>(null);
  const fabricProps = useFabricMaterialProps(item);

  useFrame(() => {
    if (!groupRef.current) return;
    const f = frameRef.current;
    const headX = f.pelvisShiftX * 0.6 + Math.sin(f.upperTiltZ) * 0.09;
    groupRef.current.position.set(headX, f.headY + 0.068, 0.008);
    groupRef.current.rotation.set(0.02, f.headYaw, f.headTiltZ);
  });

  return (
    <group ref={groupRef}>
      {item.styleVariant === 'fedora' ? (
        <>
          <mesh position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[0.172, 0.184, 0.012, 32]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh position={[0, 0.056, 0]} castShadow>
            <cylinderGeometry args={[0.088, 0.112, 0.105, 28]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh position={[0, 0.017, 0]}>
            <cylinderGeometry args={[0.112, 0.113, 0.022, 28]} />
            <meshStandardMaterial color={item.secondaryColorHex || '#d97706'} roughness={0.4} />
          </mesh>
        </>
      ) : item.styleVariant === 'bucket' ? (
        <>
          <mesh position={[0, -0.006, 0]} castShadow>
            <cylinderGeometry args={[0.112, 0.168, 0.048, 28]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh position={[0, 0.046, 0]} castShadow>
            <cylinderGeometry args={[0.098, 0.112, 0.078, 28]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh position={[0, 0.016, 0]}>
            <cylinderGeometry args={[0.113, 0.114, 0.012, 28]} />
            <meshStandardMaterial color={item.secondaryColorHex || item.colorHex} roughness={0.7} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.01, 0]} castShadow>
            <sphereGeometry args={[0.108, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            position={[0, 0.008, 0.112]}
            rotation={[0.14, 0, 0]}
            scale={[1.15, 0.16, 1.35]}
            castShadow
          >
            <cylinderGeometry args={[0.082, 0.09, 0.04, 22]} />
            <meshStandardMaterial color={item.secondaryColorHex || item.colorHex} roughness={0.55} />
          </mesh>
        </>
      )}
    </group>
  );
}

function TopLayer({
  item,
  frameRef,
}: {
  item: ClothingItem;
  frameRef: React.MutableRefObject<BodyFrame>;
}) {
  const torsoGeom = React.useMemo(() => createTorsoBufferGeometry(), []);
  React.useEffect(() => () => torsoGeom.dispose(), [torsoGeom]);

  const fabricProps = useFabricMaterialProps(item);

  const collarRef = React.useRef<THREE.Group>(null);
  const sleeveRefs = React.useRef<
    Record<
      'L' | 'R',
      { shoulder: THREE.Mesh | null; upper: THREE.Mesh | null; fore: THREE.Mesh | null; cuff: THREE.Mesh | null }
    >
  >({
    L: { shoulder: null, upper: null, fore: null, cuff: null },
    R: { shoulder: null, upper: null, fore: null, cuff: null },
  });

  const isLongSleeve = item.styleVariant === 'collar-shirt';
  const isBlouse = item.styleVariant === 'blouse';

  useFrame(() => {
    const f = frameRef.current;
    updateTorsoGeometry(torsoGeom, f, {
      clearance: isBlouse ? 0.013 : 0.011,
      startV: 0.13,
      endV: 0.99,
    });

    if (collarRef.current) {
      const neckX = f.pelvisShiftX * 0.7 + Math.sin(f.upperTiltZ) * 0.06;
      collarRef.current.position.set(neckX, f.shoulderTopY + 0.005, 0.002);
      collarRef.current.rotation.set(0, 0, f.upperTiltZ);
      collarRef.current.scale.setScalar(f.neckR / 0.044);
    }

    ([-1, 1] as const).forEach((side) => {
      const key = side === -1 ? 'L' : 'R';
      const refs = sleeveRefs.current[key];
      const shoulder = side === -1 ? f.leftShoulder : f.rightShoulder;
      const elbow = side === -1 ? f.leftElbow : f.rightElbow;
      const wrist = side === -1 ? f.leftWrist : f.rightWrist;

      const sleeveEase = isBlouse ? 0.018 : 0.011;
      const rUpper = f.armR + sleeveEase;

      if (refs.shoulder) {
        refs.shoulder.position.copy(shoulder);
        refs.shoulder.scale.setScalar(rUpper * 1.06);
      }

      if (isLongSleeve) {
        orientLimbBetween(refs.upper, shoulder, elbow, rUpper, rUpper, 1.02);
        orientLimbBetween(refs.fore, elbow, wrist, f.armR * 0.88 + 0.01, f.armR * 0.88 + 0.01, 0.96);
        if (refs.cuff) {
          const cuffTop = new THREE.Vector3().lerpVectors(elbow, wrist, 0.88);
          orientLimbBetween(
            refs.cuff,
            cuffTop,
            wrist,
            f.armR * 0.76 + 0.012,
            f.armR * 0.76 + 0.012
          );
        }
      } else {
        const shortEnd = new THREE.Vector3().lerpVectors(shoulder, elbow, isBlouse ? 0.58 : 0.52);
        orientLimbBetween(refs.upper, shoulder, shortEnd, rUpper, rUpper, 1.0);
      }
    });
  });

  return (
    <group>
      <mesh geometry={torsoGeom} castShadow receiveShadow>
        <meshStandardMaterial {...fabricProps} />
      </mesh>

      {/* Collar & Shirt Placket */}
      <group ref={collarRef}>
        <mesh position={[0, 0.01, 0]}>
          <cylinderGeometry args={[0.054, 0.068, 0.032, 24]} />
          <meshStandardMaterial color={item.secondaryColorHex || item.colorHex} roughness={0.6} />
        </mesh>
        {item.styleVariant === 'collar-shirt' && (
          <>
            <mesh position={[-0.035, -0.008, 0.055]} rotation={[0.3, 0.2, 0.42]}>
              <boxGeometry args={[0.04, item.eraSlug === '1970s' ? 0.072 : 0.048, 0.008]} />
              <meshStandardMaterial color={item.secondaryColorHex || item.colorHex} roughness={0.55} />
            </mesh>
            <mesh position={[0.035, -0.008, 0.055]} rotation={[0.3, -0.2, -0.42]}>
              <boxGeometry args={[0.04, item.eraSlug === '1970s' ? 0.072 : 0.048, 0.008]} />
              <meshStandardMaterial color={item.secondaryColorHex || item.colorHex} roughness={0.55} />
            </mesh>
          </>
        )}
      </group>

      {(['L', 'R'] as const).map((sideKey) => (
        <group key={`top-sleeve-${sideKey}`}>
          <mesh
            ref={(el) => {
              sleeveRefs.current[sideKey].shoulder = el;
            }}
            castShadow
          >
            <sphereGeometry args={[1, 16, 16]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            ref={(el) => {
              sleeveRefs.current[sideKey].upper = el;
            }}
            castShadow
          >
            <cylinderGeometry args={[1, 0.9, 1, 20]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          {isLongSleeve && (
            <>
              <mesh
                ref={(el) => {
                  sleeveRefs.current[sideKey].fore = el;
                }}
                castShadow
              >
                <cylinderGeometry args={[0.96, 0.84, 1, 20]} />
                <meshStandardMaterial {...fabricProps} />
              </mesh>
              <mesh
                ref={(el) => {
                  sleeveRefs.current[sideKey].cuff = el;
                }}
                castShadow
              >
                <cylinderGeometry args={[1.02, 0.98, 1, 18]} />
                <meshStandardMaterial
                  color={item.secondaryColorHex || item.colorHex}
                  roughness={0.58}
                />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

function OuterwearLayer({
  item,
  frameRef,
}: {
  item: ClothingItem;
  frameRef: React.MutableRefObject<BodyFrame>;
}) {
  const outerGeom = React.useMemo(() => createTorsoBufferGeometry(), []);
  const liningGeom = React.useMemo(() => createTorsoBufferGeometry(), []);
  React.useEffect(() => {
    return () => {
      outerGeom.dispose();
      liningGeom.dispose();
    };
  }, [outerGeom, liningGeom]);

  const fabricProps = useFabricMaterialProps(item);

  const isBlazer = item.styleVariant === 'blazer';
  const is80sPower = item.eraSlug === '1980s' && isBlazer;
  const isModernMandarin = item.eraSlug === 'modern' && isBlazer;
  const is2000sTrack = item.eraSlug === '2000s';
  const is70sSuede = item.eraSlug === '1970s';

  const lapelRefs = React.useRef<Record<'L' | 'R', THREE.Mesh | null>>({ L: null, R: null });
  const mandarinRef = React.useRef<THREE.Mesh>(null);
  const fringeRef = React.useRef<THREE.Mesh>(null);
  const sleeveRefs = React.useRef<
    Record<
      'L' | 'R',
      {
        shoulder: THREE.Mesh | null;
        upper: THREE.Mesh | null;
        fore: THREE.Mesh | null;
        cuff: THREE.Mesh | null;
        stripe: THREE.Mesh | null;
      }
    >
  >({
    L: { shoulder: null, upper: null, fore: null, cuff: null, stripe: null },
    R: { shoulder: null, upper: null, fore: null, cuff: null, stripe: null },
  });

  useFrame(() => {
    const f = frameRef.current;
    const gapRad = isBlazer ? 0.25 : 0.17;
    const pad = is80sPower ? 0.025 : 0.01;

    updateTorsoGeometry(outerGeom, f, {
      clearance: 0.026,
      startV: 0.04,
      endV: 0.98,
      openFrontGapRad: gapRad,
      shoulderPad: pad,
    });
    updateTorsoGeometry(liningGeom, f, {
      clearance: 0.022,
      startV: 0.04,
      endV: 0.98,
      openFrontGapRad: gapRad,
      shoulderPad: pad,
    });

    if (mandarinRef.current) {
      const neckX = f.pelvisShiftX * 0.7 + Math.sin(f.upperTiltZ) * 0.06;
      mandarinRef.current.position.set(neckX, f.shoulderTopY + 0.014, 0.002);
      mandarinRef.current.rotation.set(0, 0, f.upperTiltZ);
      mandarinRef.current.scale.set(f.neckR * 1.48, 0.044, f.neckR * 1.48);
    }

    if (fringeRef.current) {
      fringeRef.current.position.set(
        f.pelvisShiftX * 0.8 + Math.sin(f.upperTiltZ) * 0.03,
        f.chestY + 0.01,
        f.chestRz + 0.029
      );
      fringeRef.current.scale.set(f.chestRx * 1.5, 0.032, 0.02);
    }

    ([-1, 1] as const).forEach((side) => {
      const key = side === -1 ? 'L' : 'R';
      const lapel = lapelRefs.current[key];
      if (lapel) {
        lapel.position.set(
          side * (f.chestRx * 0.25 + 0.024) + f.pelvisShiftX * 0.8,
          f.chestY + 0.015,
          f.chestRz + 0.027
        );
        lapel.rotation.set(0.08, side * -0.18, side * 0.16 + f.upperTiltZ);
        lapel.scale.set(is80sPower ? 0.052 : 0.038, 0.22 * f.hScale, 0.015);
      }

      const refs = sleeveRefs.current[key];
      const shoulder = side === -1 ? f.leftShoulder : f.rightShoulder;
      const elbow = side === -1 ? f.leftElbow : f.rightElbow;
      const wrist = side === -1 ? f.leftWrist : f.rightWrist;

      const rUpper = f.armR + (is80sPower ? 0.028 : 0.021);
      const rFore = f.armR * 0.88 + 0.019;

      if (refs.shoulder) {
        refs.shoulder.position.copy(shoulder);
        refs.shoulder.scale.setScalar(rUpper * 1.08);
      }
      orientLimbBetween(refs.upper, shoulder, elbow, rUpper, rUpper, 1.02);
      orientLimbBetween(refs.fore, elbow, wrist, rFore, rFore, 0.96);

      if (refs.cuff) {
        const cuffTop = new THREE.Vector3().lerpVectors(elbow, wrist, 0.86);
        orientLimbBetween(refs.cuff, cuffTop, wrist, rFore * 1.05, rFore * 1.05);
      }

      if (refs.stripe && is2000sTrack) {
        const mid = new THREE.Vector3().lerpVectors(shoulder, elbow, 0.5);
        refs.stripe.position.set(mid.x + side * (rUpper + 0.002), mid.y, mid.z);
        refs.stripe.scale.set(0.008, f.armUpperLen * 0.92, 0.018);
      }
    });
  });

  return (
    <group>
      {/* Outer Textured Shell */}
      <mesh geometry={outerGeom} castShadow receiveShadow>
        <meshStandardMaterial {...fabricProps} side={THREE.FrontSide} />
      </mesh>
      {/* Contrasting Inner Jacket Lining */}
      <mesh geometry={liningGeom}>
        <meshStandardMaterial
          color={item.secondaryColorHex || '#1e293b'}
          roughness={0.45}
          side={THREE.BackSide}
        />
      </mesh>

      {isModernMandarin ? (
        <mesh ref={mandarinRef} castShadow>
          <cylinderGeometry args={[1, 1.08, 1, 24, 1, true, Math.PI * 0.65, Math.PI * 1.7]} />
          <meshStandardMaterial
            color={item.secondaryColorHex || item.colorHex}
            roughness={0.55}
            side={THREE.DoubleSide}
          />
        </mesh>
      ) : (
        (['L', 'R'] as const).map((sideKey) => (
          <mesh
            key={`lapel-${sideKey}`}
            ref={(el) => {
              lapelRefs.current[sideKey] = el;
            }}
            castShadow
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
              color={item.secondaryColorHex || item.colorHex}
              roughness={0.55}
            />
          </mesh>
        ))
      )}

      {is70sSuede && (
        <mesh ref={fringeRef}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={item.secondaryColorHex || '#fde68a'} roughness={0.78} />
        </mesh>
      )}

      {(['L', 'R'] as const).map((sideKey) => (
        <group key={`outer-sleeve-${sideKey}`}>
          <mesh
            ref={(el) => {
              sleeveRefs.current[sideKey].shoulder = el;
            }}
            castShadow
          >
            <sphereGeometry args={[1, 16, 16]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            ref={(el) => {
              sleeveRefs.current[sideKey].upper = el;
            }}
            castShadow
          >
            <cylinderGeometry args={[1.04, 0.92, 1, 22]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            ref={(el) => {
              sleeveRefs.current[sideKey].fore = el;
            }}
            castShadow
          >
            <cylinderGeometry args={[0.96, 0.84, 1, 22]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            ref={(el) => {
              sleeveRefs.current[sideKey].cuff = el;
            }}
            castShadow
          >
            <cylinderGeometry args={[1.02, 1.0, 1, 20]} />
            <meshStandardMaterial color={item.secondaryColorHex || item.colorHex} roughness={0.55} />
          </mesh>
          {is2000sTrack && (
            <mesh
              ref={(el) => {
                sleeveRefs.current[sideKey].stripe = el;
              }}
            >
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color={item.secondaryColorHex || '#22d3ee'} roughness={0.38} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

function BottomLayer({
  item,
  frameRef,
}: {
  item: ClothingItem;
  frameRef: React.MutableRefObject<BodyFrame>;
}) {
  const pelvisGeom = React.useMemo(() => createTorsoBufferGeometry(), []);
  const waistbandGeom = React.useMemo(() => createTorsoBufferGeometry(), []);
  const calfGeom = React.useMemo(
    () => createDrapedTrouserLegGeometry(item.styleVariant),
    [item.styleVariant]
  );

  React.useEffect(() => {
    return () => {
      pelvisGeom.dispose();
      waistbandGeom.dispose();
      calfGeom.dispose();
    };
  }, [pelvisGeom, waistbandGeom, calfGeom]);

  const fabricProps = useFabricMaterialProps(item);

  const legRefs = React.useRef<
    Record<
      'L' | 'R',
      {
        hip: THREE.Mesh | null;
        thigh: THREE.Mesh | null;
        knee: THREE.Mesh | null;
        calf: THREE.Mesh | null;
        pocket: THREE.Mesh | null;
        pocketFlap: THREE.Mesh | null;
      }
    >
  >({
    L: { hip: null, thigh: null, knee: null, calf: null, pocket: null, pocketFlap: null },
    R: { hip: null, thigh: null, knee: null, calf: null, pocket: null, pocketFlap: null },
  });

  const isLowRise = item.eraSlug === '2000s';
  const isCargo = item.styleVariant === 'cargo';
  const riseEnd = isLowRise ? 0.36 : 0.45;

  useFrame(() => {
    const f = frameRef.current;
    updateTorsoGeometry(pelvisGeom, f, {
      clearance: 0.015,
      startV: 0.0,
      endV: riseEnd,
    });
    updateTorsoGeometry(waistbandGeom, f, {
      clearance: 0.018,
      startV: riseEnd - 0.035,
      endV: riseEnd + 0.008,
    });

    ([-1, 1] as const).forEach((side) => {
      const key = side === -1 ? 'L' : 'R';
      const refs = legRefs.current[key];
      const hip = side === -1 ? f.leftHip : f.rightHip;
      const knee = side === -1 ? f.leftKnee : f.rightKnee;
      const ankle = side === -1 ? f.leftAnkle : f.rightAnkle;

      const thighScaleR = f.thighR * (isCargo || item.styleVariant === 'pleated' ? 1.18 : 1.12);
      const kneeScaleR = f.kneeR * (isCargo ? 1.16 : 1.06);

      if (refs.hip) {
        refs.hip.position.copy(hip);
        refs.hip.scale.setScalar(thighScaleR * 0.94);
      }
      orientLimbBetween(refs.thigh, hip, knee, thighScaleR, thighScaleR * 1.02, 1.03);
      if (refs.knee) {
        refs.knee.position.copy(knee);
        refs.knee.scale.setScalar(kneeScaleR * 0.98);
      }
      orientLimbBetween(refs.calf, knee, ankle, kneeScaleR, kneeScaleR * 1.02, 0.98);

      if (refs.pocket && refs.pocketFlap && isCargo) {
        const pocketCenter = new THREE.Vector3().lerpVectors(hip, knee, 0.48);
        refs.pocket.position.set(
          pocketCenter.x + side * (thighScaleR * 0.92),
          pocketCenter.y,
          pocketCenter.z + 0.008
        );
        refs.pocket.scale.set(0.026, 0.11 * f.hScale, 0.072);

        refs.pocketFlap.position.set(
          pocketCenter.x + side * (thighScaleR * 0.96),
          pocketCenter.y + 0.048 * f.hScale,
          pocketCenter.z + 0.008
        );
        refs.pocketFlap.scale.set(0.028, 0.024 * f.hScale, 0.074);
      }
    });
  });

  return (
    <group>
      <mesh geometry={pelvisGeom} castShadow receiveShadow>
        <meshStandardMaterial {...fabricProps} />
      </mesh>
      {/* Tailored Waistband */}
      <mesh geometry={waistbandGeom} castShadow>
        <meshStandardMaterial color={item.secondaryColorHex || item.colorHex} roughness={0.68} />
      </mesh>

      {(['L', 'R'] as const).map((sideKey) => (
        <group key={`pant-${sideKey}`}>
          <mesh
            ref={(el) => {
              legRefs.current[sideKey].hip = el;
            }}
            castShadow
          >
            <sphereGeometry args={[1, 16, 16]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            ref={(el) => {
              legRefs.current[sideKey].thigh = el;
            }}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[1.05, 0.88, 1, 22]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            ref={(el) => {
              legRefs.current[sideKey].knee = el;
            }}
            castShadow
          >
            <sphereGeometry args={[1, 16, 16]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            ref={(el) => {
              legRefs.current[sideKey].calf = el;
            }}
            geometry={calfGeom}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          {isCargo && (
            <>
              <mesh
                ref={(el) => {
                  legRefs.current[sideKey].pocket = el;
                }}
                castShadow
              >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial {...fabricProps} />
              </mesh>
              <mesh
                ref={(el) => {
                  legRefs.current[sideKey].pocketFlap = el;
                }}
                castShadow
              >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                  color={item.secondaryColorHex || item.colorHex}
                  roughness={0.75}
                />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

function SocksLayer({
  item,
  frameRef,
}: {
  item: ClothingItem;
  frameRef: React.MutableRefObject<BodyFrame>;
}) {
  const fabricProps = useFabricMaterialProps(item);
  const sockRefs = React.useRef<
    Record<'L' | 'R', { tube: THREE.Mesh | null; stripe: THREE.Mesh | null }>
  >({
    L: { tube: null, stripe: null },
    R: { tube: null, stripe: null },
  });

  const isAnkle = item.styleVariant === 'ankle';

  useFrame(() => {
    const f = frameRef.current;
    const sockFrac = isAnkle ? 0.18 : 0.42;

    ([-1, 1] as const).forEach((side) => {
      const key = side === -1 ? 'L' : 'R';
      const refs = sockRefs.current[key];
      const knee = side === -1 ? f.leftKnee : f.rightKnee;
      const ankle = side === -1 ? f.leftAnkle : f.rightAnkle;

      const sockTop = new THREE.Vector3().lerpVectors(ankle, knee, sockFrac);
      const cuffBot = new THREE.Vector3().lerpVectors(ankle, knee, sockFrac - 0.04);
      const r = f.ankleR + 0.0055;

      orientLimbBetween(refs.tube, sockTop, ankle, r, r, 1.0);
      orientLimbBetween(refs.stripe, sockTop, cuffBot, r + 0.0018, r + 0.0018, 1.0);
    });
  });

  return (
    <group>
      {(['L', 'R'] as const).map((sideKey) => (
        <group key={`sock-${sideKey}`}>
          <mesh
            ref={(el) => {
              sockRefs.current[sideKey].tube = el;
            }}
          >
            <cylinderGeometry args={[1.08, 0.94, 1, 20]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>
          <mesh
            ref={(el) => {
              sockRefs.current[sideKey].stripe = el;
            }}
          >
            <cylinderGeometry args={[1, 1, 1, 20]} />
            <meshStandardMaterial color={item.secondaryColorHex || item.colorHex} roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ShoesLayer({
  item,
  frameRef,
}: {
  item: ClothingItem;
  frameRef: React.MutableRefObject<BodyFrame>;
}) {
  const fabricProps = useFabricMaterialProps(item);
  const shoeRefs = React.useRef<Record<'L' | 'R', THREE.Group | null>>({ L: null, R: null });

  const isBoot = item.styleVariant === 'boots';
  const isSneaker = item.styleVariant === 'sneakers';

  useFrame(() => {
    const f = frameRef.current;
    const footScale = f.ankleR / 0.032;

    ([-1, 1] as const).forEach((side) => {
      const key = side === -1 ? 'L' : 'R';
      const grp = shoeRefs.current[key];
      const ankle = side === -1 ? f.leftAnkle : f.rightAnkle;
      if (grp) {
        grp.position.set(ankle.x, 0, ankle.z);
        grp.rotation.set(0, side * 0.07, 0);
        grp.scale.set(footScale, f.hScale, footScale);
      }
    });
  });

  const soleH = isBoot ? 0.024 : isSneaker ? 0.022 : 0.013;

  return (
    <group>
      {(['L', 'R'] as const).map((sideKey) => (
        <group
          key={`shoe-${sideKey}`}
          ref={(el) => {
            shoeRefs.current[sideKey] = el;
          }}
        >
          {/* Outsole / Midsole */}
          <mesh position={[0, soleH * 0.5, 0.038]} scale={[1.15, soleH, 2.25]} castShadow receiveShadow>
            <cylinderGeometry args={[0.034, 0.037, 1, 22]} />
            <meshStandardMaterial
              color={item.secondaryColorHex || '#27272a'}
              roughness={0.72}
            />
          </mesh>

          {/* Sculpted Upper Vamp & Toe-Box */}
          <mesh position={[0, soleH + 0.02, 0.044]} scale={[1.08, 0.56, 2.1]} castShadow>
            <sphereGeometry args={[0.035, 18, 14]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>

          {/* Heel Counter */}
          <mesh position={[0, soleH + 0.025, -0.014]} scale={[1.0, 0.9, 1.0]} castShadow>
            <cylinderGeometry args={[0.033, 0.036, 0.044, 18]} />
            <meshStandardMaterial {...fabricProps} />
          </mesh>

          {/* Detail Strap / Tongue / Boot Shaft */}
          {isBoot || isSneaker ? (
            <>
              <mesh
                position={[0, soleH + (isBoot ? 0.072 : 0.046), -0.002]}
                castShadow
              >
                <cylinderGeometry
                  args={[0.035, 0.038, isBoot ? 0.092 : 0.044, 20]}
                />
                <meshStandardMaterial {...fabricProps} />
              </mesh>
              <mesh position={[0, soleH + 0.044, 0.028]} rotation={[-0.45, 0, 0]}>
                <boxGeometry args={[0.032, 0.042, 0.012]} />
                <meshStandardMaterial
                  color={item.secondaryColorHex || item.colorHex}
                  roughness={0.55}
                />
              </mesh>
            </>
          ) : (
            /* Loafer Penny Saddle Strap */
            <mesh position={[0, soleH + 0.035, 0.036]} rotation={[0.18, 0, 0]}>
              <boxGeometry args={[0.056, 0.008, 0.024]} />
              <meshStandardMaterial
                color={item.secondaryColorHex || '#c2410c'}
                roughness={0.48}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

export function GarmentLayers({
  measurements,
  build,
  pose,
  equippedItems,
}: GarmentLayersProps) {
  const dampedM = React.useRef<MannequinMeasurements>({ ...measurements });
  const frameRef = React.useRef<BodyFrame>(computeBodyFrame(measurements, build, pose, 0));

  React.useLayoutEffect(() => {
    frameRef.current = computeBodyFrame(dampedM.current, build, pose, 0);
  }, [build, pose]);

  useFrame(({ clock }, delta) => {
    dampMeasurements(dampedM.current, measurements, 10, delta);
    const breathPhase = clock.getElapsedTime() * 1.65;
    frameRef.current = computeBodyFrame(dampedM.current, build, pose, breathPhase);
  });

  return (
    <group>
      {equippedItems.Hat && <HatLayer item={equippedItems.Hat} frameRef={frameRef} />}
      {equippedItems.Top && <TopLayer item={equippedItems.Top} frameRef={frameRef} />}
      {equippedItems.Outerwear && (
        <OuterwearLayer item={equippedItems.Outerwear} frameRef={frameRef} />
      )}
      {equippedItems.Bottom && <BottomLayer item={equippedItems.Bottom} frameRef={frameRef} />}
      {equippedItems.Socks && <SocksLayer item={equippedItems.Socks} frameRef={frameRef} />}
      {equippedItems.Shoes && <ShoesLayer item={equippedItems.Shoes} frameRef={frameRef} />}
    </group>
  );
}
