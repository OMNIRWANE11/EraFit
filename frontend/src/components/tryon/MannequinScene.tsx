'use client';

import * as React from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Box } from 'lucide-react';
import { ParametricMannequin } from '@/components/tryon/ParametricMannequin';
import { ClothingCategory, ClothingItem, MannequinMeasurements } from '@/types/erafit';

interface MannequinSceneProps {
  measurements: MannequinMeasurements;
  equippedItems: Partial<Record<ClothingCategory, ClothingItem>>;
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
        <div className="flex h-full min-h-[460px] flex-col items-center justify-center gap-2 rounded-2xl bg-muted/50 p-6 text-center">
          <Box className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-semibold">3D WebGL preview unavailable in this browser</p>
          <p className="text-xs text-muted-foreground">
            Your measurement profile and outfit toggles remain active on the right.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function MannequinScene({
  measurements,
  equippedItems,
}: MannequinSceneProps) {
  return (
    <CanvasErrorBoundary>
      <div className="relative h-[520px] w-full overflow-hidden rounded-2xl border bg-gradient-to-b from-stone-100 via-amber-50/40 to-stone-200/80 shadow-inner sm:h-[600px]">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 1.25, 2.95], fov: 42 }}
          gl={{ antialias: true }}
        >
          <color attach="background" args={['#f5f1ea']} />
          <ambientLight intensity={0.75} />
          <hemisphereLight args={['#fffaf0', '#d6cfc2', 0.55]} />
          <directionalLight
            position={[3.2, 4.8, 3.5]}
            intensity={1.35}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-3, 2.5, -2.5]} intensity={0.45} color="#fde68a" />

          {/* Studio Pedestal */}
          <mesh position={[0, -0.025, 0]} receiveShadow>
            <cylinderGeometry args={[0.72, 0.78, 0.05, 48]} />
            <meshStandardMaterial color="#e7e0d4" roughness={0.85} />
          </mesh>
          <gridHelper args={[4.5, 18, '#d6cfc2', '#e8e2d8']} position={[0, -0.05, 0]} />

          <ParametricMannequin measurements={measurements} equippedItems={equippedItems} />

          <OrbitControls
            enableDamping
            dampingFactor={0.08}
            target={[0, 0.92, 0]}
            minDistance={1.45}
            maxDistance={4.8}
            maxPolarAngle={Math.PI / 2 - 0.03}
          />
        </Canvas>

        {/* Live Studio Readout Overlay */}
        <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-1.5">
          <span className="rounded-lg border bg-card/85 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
            Drag to rotate • Scroll to zoom
          </span>
          <span className="rounded-lg border bg-card/85 px-2.5 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm">
            H {measurements.heightCm}cm · C {measurements.chestCm}cm · W {measurements.waistCm}cm
          </span>
        </div>
      </div>
    </CanvasErrorBoundary>
  );
}
