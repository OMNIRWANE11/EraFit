'use client';

import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Box, Camera, RotateCcw, RotateCw, UserCheck } from 'lucide-react';
import * as React from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { GarmentLayers } from '@/components/3d/GarmentLayers';
import { AvatarModel, GlbAvailability } from '@/components/3d/GlbAvatarLoader';
import {
  CAMERA_PRESETS,
  CameraPreset,
  CHARACTER_POSES,
  CharacterPose,
  HAIR_COLORS,
  HAIR_STYLES,
  HairStyle,
  MannequinBuild,
  SKIN_TONES,
} from '@/components/3d/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ClothingCategory, ClothingItem, MannequinMeasurements } from '@/types/erafit';

interface MannequinSceneProps {
  measurements: MannequinMeasurements;
  equippedItems: Partial<Record<ClothingCategory, ClothingItem>>;
  build: MannequinBuild;
  onBuildChange: (build: MannequinBuild) => void;
  pose: CharacterPose;
  onPoseChange: (pose: CharacterPose) => void;
  skinToneId: string;
  onSkinToneChange: (id: string) => void;
  hairStyle: HairStyle;
  onHairStyleChange: (style: HairStyle) => void;
  hairColorId: string;
  onHairColorChange: (id: string) => void;
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[520px] flex-col items-center justify-center gap-2 rounded-2xl bg-muted/50 p-6 text-center">
          <Box className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-semibold">3D WebGL preview unavailable in this browser</p>
          <p className="text-xs text-muted-foreground">
            Your saved profiles, measurements, and outfit toggles remain active.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function StudioCameraRig({
  preset,
  resetNonce,
  autoRotate,
}: {
  preset: CameraPreset;
  resetNonce: number;
  autoRotate: boolean;
}) {
  const controlsRef = React.useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const animatingRef = React.useRef(true);
  const goalPos = React.useRef(new THREE.Vector3(...CAMERA_PRESETS.full.position));
  const goalTarget = React.useRef(new THREE.Vector3(...CAMERA_PRESETS.full.target));

  React.useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    goalPos.current.set(...cfg.position);
    goalTarget.current.set(...cfg.target);
    animatingRef.current = true;
  }, [preset, resetNonce]);

  useFrame((_, delta) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    if (animatingRef.current) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.current.x, 7, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.current.y, 7, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.current.z, 7, delta);

      ctrl.target.x = THREE.MathUtils.damp(ctrl.target.x, goalTarget.current.x, 7, delta);
      ctrl.target.y = THREE.MathUtils.damp(ctrl.target.y, goalTarget.current.y, 7, delta);
      ctrl.target.z = THREE.MathUtils.damp(ctrl.target.z, goalTarget.current.z, 7, delta);

      if (
        camera.position.distanceTo(goalPos.current) < 0.01 &&
        ctrl.target.distanceTo(goalTarget.current) < 0.01
      ) {
        animatingRef.current = false;
      }
    }
    ctrl.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      autoRotate={autoRotate}
      autoRotateSpeed={1.45}
      minDistance={0.75}
      maxDistance={4.8}
      maxPolarAngle={Math.PI / 2 - 0.02}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

export default function MannequinScene({
  measurements,
  equippedItems,
  build,
  onBuildChange,
  pose,
  onPoseChange,
  skinToneId,
  onSkinToneChange,
  hairStyle,
  onHairStyleChange,
  hairColorId,
  onHairColorChange,
}: MannequinSceneProps) {
  const [cameraPreset, setCameraPreset] = React.useState<CameraPreset>('full');
  const [autoRotate, setAutoRotate] = React.useState(false);
  const [resetNonce, setResetNonce] = React.useState(0);
  const [glbAvailability, setGlbAvailability] = React.useState<GlbAvailability>({
    maleUrl: null,
    femaleUrl: null,
  });

  React.useEffect(() => {
    let active = true;
    fetch('/api/models/availability')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setGlbAvailability({
            maleUrl: data.maleUrl || null,
            femaleUrl: data.femaleUrl || null,
          });
        }
      })
      .catch(() => {
        // Fallback to procedural character avatar
      });
    return () => {
      active = false;
    };
  }, []);

  function handleResetView() {
    setCameraPreset('full');
    setAutoRotate(false);
    setResetNonce((n) => n + 1);
  }

  return (
    <div className="space-y-3">
      {/* Top Camera & Studio Turntable Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
            <Camera className="h-3.5 w-3.5 text-primary" />
            View:
          </span>
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={cameraPreset === key ? 'default' : 'outline'}
              className="h-7 px-2.5 text-xs"
              onClick={() => {
                setCameraPreset(key);
                setResetNonce((n) => n + 1);
              }}
            >
              {CAMERA_PRESETS[key].label}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={autoRotate ? 'default' : 'outline'}
            className="h-7 gap-1 px-2.5 text-xs"
            onClick={() => setAutoRotate((v) => !v)}
          >
            <RotateCw className={cn('h-3.5 w-3.5', autoRotate && 'animate-spin')} />
            Auto-Rotate
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 gap-1 px-2.5 text-xs"
            onClick={handleResetView}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* 3D Character Canvas */}
      <CanvasErrorBoundary>
        <div className="relative h-[560px] w-full overflow-hidden rounded-2xl border bg-gradient-to-b from-stone-100 via-amber-50/35 to-stone-200/80 shadow-inner sm:h-[640px]">
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: CAMERA_PRESETS.full.position, fov: 39 }}
            gl={{ antialias: true }}
          >
            <color attach="background" args={['#f3efe9']} />

            {/* Local @react-three/drei Environment Studio Lighting (zero external HDR fetch) */}
            <Environment resolution={256} frames={1}>
              {/* Overhead soft diffuser */}
              <Lightformer
                form="rect"
                intensity={1.6}
                color="#fffaf3"
                scale={[6, 6, 1]}
                position={[0, 5, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              {/* Key softbox */}
              <Lightformer
                form="rect"
                intensity={2.2}
                color="#fff5e6"
                scale={[3.5, 4.5, 1]}
                position={[3.5, 2.2, 3]}
                target={[0, 1, 0]}
              />
              {/* Cool studio fill panel */}
              <Lightformer
                form="rect"
                intensity={1.25}
                color="#e0f2fe"
                scale={[4, 4, 1]}
                position={[-3.8, 1.8, 2.2]}
                target={[0, 1, 0]}
              />
              {/* Rear fabric-edge rim light strip */}
              <Lightformer
                form="ring"
                intensity={1.8}
                color="#fde68a"
                scale={[3, 3, 1]}
                position={[-1.5, 2.5, -3.5]}
                target={[0, 1, 0]}
              />
            </Environment>

            <ambientLight intensity={0.32} />
            <directionalLight
              position={[2.8, 4.6, 3.2]}
              intensity={1.35}
              color="#fff8ef"
              castShadow
              shadow-mapSize={[2048, 2048]}
              shadow-bias={-0.0003}
            />
            {/* Rim Light highlighting fabric & hair edges */}
            <directionalLight position={[-1.6, 2.8, -3.4]} intensity={0.95} color="#fde68a" />

            {/* Clean Studio Floor & Subtle Fitting Plinth */}
            <mesh position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <circleGeometry args={[3.5, 64]} />
              <meshStandardMaterial color="#ece6dc" roughness={0.92} />
            </mesh>
            <mesh position={[0, -0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.58, 0.6, 64]} />
              <meshStandardMaterial color="#b48a5a" roughness={0.38} metalness={0.55} />
            </mesh>

            <ContactShadows
              position={[0, 0.001, 0]}
              opacity={0.46}
              scale={2.6}
              blur={2.1}
              far={1.8}
              resolution={512}
              color="#281d15"
            />

            <AvatarModel
              measurements={measurements}
              build={build}
              pose={pose}
              skinToneId={skinToneId}
              hairStyle={hairStyle}
              hairColorId={hairColorId}
              hatEquipped={Boolean(equippedItems.Hat)}
              glbAvailability={glbAvailability}
            />

            <GarmentLayers
              measurements={measurements}
              build={build}
              pose={pose}
              equippedItems={equippedItems}
            />

            <StudioCameraRig
              preset={cameraPreset}
              resetNonce={resetNonce}
              autoRotate={autoRotate}
            />
          </Canvas>

          {/* Live Telemetry Overlay */}
          <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-1.5">
            <span className="rounded-lg border bg-card/85 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
              Drag to orbit • Scroll to zoom
            </span>
            <span className="rounded-lg border bg-card/85 px-2.5 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm">
              H {measurements.heightCm} · C {measurements.chestCm} · W {measurements.waistCm} · Hips{' '}
              {measurements.hipsCm} · Sh {measurements.shouldersCm} cm
            </span>
          </div>
        </div>
      </CanvasErrorBoundary>

      {/* Character Appearance Customization Bar */}
      <div className="space-y-3 rounded-2xl border bg-card p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Build & Pose */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              <UserCheck className="h-3.5 w-3.5 text-primary" />
              Build:
            </span>
            {(['male', 'female', 'neutral'] as MannequinBuild[]).map((b) => (
              <Button
                key={b}
                type="button"
                size="sm"
                variant={build === b ? 'default' : 'outline'}
                className="h-7 px-2.5 text-xs capitalize"
                onClick={() => onBuildChange(b)}
              >
                {b}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-muted-foreground">Pose:</span>
            {CHARACTER_POSES.map((p) => (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant={pose === p.id ? 'default' : 'outline'}
                className="h-7 px-2.5 text-xs"
                onClick={() => onPoseChange(p.id)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-2.5">
          {/* Skin Tone (4 natural shades) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-muted-foreground">Skin Tone:</span>
            {SKIN_TONES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSkinToneChange(s.id)}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition',
                  skinToneId === s.id
                    ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/30'
                    : 'bg-background text-foreground hover:bg-muted'
                )}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: s.color }}
                />
                <span className="hidden sm:inline">{s.label}</span>
              </button>
            ))}
          </div>

          {/* Hair Style & Hair Color */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Hair:</span>
            <select
              aria-label="Hair style"
              value={hairStyle}
              onChange={(e) => onHairStyleChange(e.target.value as HairStyle)}
              className="h-7 rounded-lg border border-input bg-background px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {HAIR_STYLES.map((hs) => (
                <option key={hs.id} value={hs.id}>
                  {hs.label}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1">
              {HAIR_COLORS.map((hc) => (
                <button
                  key={hc.id}
                  type="button"
                  title={hc.label}
                  aria-label={`Hair color ${hc.label}`}
                  onClick={() => onHairColorChange(hc.id)}
                  className={cn(
                    'h-5 w-5 rounded-full border transition',
                    hairColorId === hc.id
                      ? 'scale-110 border-primary ring-2 ring-primary/40'
                      : 'border-black/20 hover:scale-105'
                  )}
                  style={{ backgroundColor: hc.color }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
