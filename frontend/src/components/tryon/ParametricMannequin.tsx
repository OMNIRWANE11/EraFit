'use client';

import * as React from 'react';
import * as THREE from 'three';
import { ClothingCategory, ClothingItem, MannequinMeasurements } from '@/types/erafit';

interface ParametricMannequinProps {
  measurements: MannequinMeasurements;
  equippedItems: Partial<Record<ClothingCategory, ClothingItem>>;
}

function getBodyGeometryParams(m: MannequinMeasurements) {
  const hScale = m.heightCm / 172;
  // Convert circumferences (cm) into 3D studio meter-scale elliptical radii
  // Chest / waist / hips are converted smoothly so 98cm chest ~ 0.148m radius
  const chestR = 0.085 + (m.chestCm - 70) * 0.00145;
  const waistR = 0.068 + (m.waistCm - 55) * 0.00145;
  const hipR = 0.088 + (m.hipsCm - 75) * 0.00145;
  const shoulderHalf = 0.145 + (m.shouldersCm - 35) * 0.0042;

  const legHeight = 0.84 * hScale;
  const thighLen = 0.41 * hScale;
  const calfLen = 0.37 * hScale;
  const footH = 0.06 * hScale;

  const pelvisH = 0.14 * hScale;
  const waistH = 0.18 * hScale;
  const chestH = 0.25 * hScale;

  const hipY = legHeight;
  const waistY = hipY + pelvisH;
  const chestCenterY = waistY + waistH + chestH * 0.42;
  const shoulderY = waistY + waistH + chestH * 0.85;
  const neckY = shoulderY + 0.085 * hScale;
  const headY = neckY + 0.125 * hScale;

  const armUpperLen = 0.27 * hScale;
  const armForeLen = 0.25 * hScale;
  const hipSpreadX = Math.max(0.082, hipR * 0.56);

  return {
    hScale,
    chestR,
    waistR,
    hipR,
    shoulderHalf,
    legHeight,
    thighLen,
    calfLen,
    footH,
    pelvisH,
    waistH,
    chestH,
    hipY,
    waistY,
    chestCenterY,
    shoulderY,
    neckY,
    headY,
    armUpperLen,
    armForeLen,
    hipSpreadX,
  };
}

export function ParametricMannequin({
  measurements,
  equippedItems,
}: ParametricMannequinProps) {
  const groupRef = React.useRef<THREE.Group>(null);
  const p = React.useMemo(() => getBodyGeometryParams(measurements), [measurements]);

  const skinMat = '#e6d5c3';
  const jointMat = '#57534e';

  const hat = equippedItems.Hat;
  const top = equippedItems.Top;
  const outerwear = equippedItems.Outerwear;
  const bottom = equippedItems.Bottom;
  const socks = equippedItems.Socks;
  const shoes = equippedItems.Shoes;

  const thighR = Math.max(0.056, p.hipR * 0.44);
  const kneeR = Math.max(0.044, thighR * 0.78);
  const ankleR = Math.max(0.034, kneeR * 0.78);
  const armR = Math.max(0.035, p.chestR * 0.27);

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Head & Neck */}
      <mesh position={[0, p.headY, 0]} castShadow>
        <sphereGeometry args={[0.105, 28, 28]} />
        <meshStandardMaterial color={skinMat} roughness={0.62} metalness={0.05} />
      </mesh>
      <mesh position={[0, p.neckY, 0]} castShadow>
        <cylinderGeometry args={[0.044, 0.052, 0.1 * p.hScale, 20]} />
        <meshStandardMaterial color={skinMat} roughness={0.65} />
      </mesh>

      {/* Upper Chest / Ribcage */}
      <mesh
        position={[0, p.chestCenterY, 0]}
        scale={[1.15, 1, 0.74]}
        castShadow
      >
        <cylinderGeometry args={[p.chestR, p.waistR * 0.96, p.chestH, 28]} />
        <meshStandardMaterial color={skinMat} roughness={0.6} />
      </mesh>

      {/* Shoulder Bridge */}
      <mesh
        position={[0, p.shoulderY, 0]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[0.85, 1, 0.85]}
        castShadow
      >
        <cylinderGeometry args={[0.048, 0.048, p.shoulderHalf * 2, 20]} />
        <meshStandardMaterial color={skinMat} roughness={0.6} />
      </mesh>

      {/* Tapered Waist Core */}
      <mesh
        position={[0, p.waistY + p.waistH * 0.5, 0]}
        scale={[1.1, 1, 0.72]}
        castShadow
      >
        <cylinderGeometry args={[p.waistR * 0.96, p.waistR, p.waistH, 28]} />
        <meshStandardMaterial color={skinMat} roughness={0.62} />
      </mesh>

      {/* Pelvis / Hips */}
      <mesh
        position={[0, p.hipY + p.pelvisH * 0.45, 0]}
        scale={[1.15, 1, 0.78]}
        castShadow
      >
        <cylinderGeometry args={[p.waistR, p.hipR, p.pelvisH, 28]} />
        <meshStandardMaterial color={skinMat} roughness={0.62} />
      </mesh>

      {/* Left & Right Arms */}
      {([-1, 1] as const).map((side) => {
        const sx = side * p.shoulderHalf;
        const elbowY = p.shoulderY - p.armUpperLen;
        const wristY = elbowY - p.armForeLen;
        return (
          <group key={side}>
            {/* Shoulder Joint */}
            <mesh position={[sx, p.shoulderY, 0]} castShadow>
              <sphereGeometry args={[armR * 1.12, 18, 18]} />
              <meshStandardMaterial color={jointMat} roughness={0.45} metalness={0.2} />
            </mesh>
            {/* Upper Arm */}
            <mesh
              position={[sx + side * 0.015, p.shoulderY - p.armUpperLen * 0.5, 0]}
              rotation={[0, 0, side * 0.08]}
              castShadow
            >
              <cylinderGeometry args={[armR, armR * 0.85, p.armUpperLen, 20]} />
              <meshStandardMaterial color={skinMat} roughness={0.6} />
            </mesh>
            {/* Elbow Joint */}
            <mesh position={[sx + side * 0.025, elbowY, 0]} castShadow>
              <sphereGeometry args={[armR * 0.84, 16, 16]} />
              <meshStandardMaterial color={jointMat} roughness={0.45} metalness={0.2} />
            </mesh>
            {/* Forearm */}
            <mesh
              position={[sx + side * 0.032, elbowY - p.armForeLen * 0.5, 0.02]}
              rotation={[0.08, 0, side * 0.04]}
              castShadow
            >
              <cylinderGeometry args={[armR * 0.82, armR * 0.65, p.armForeLen, 20]} />
              <meshStandardMaterial color={skinMat} roughness={0.6} />
            </mesh>
            {/* Hand */}
            <mesh position={[sx + side * 0.038, wristY - 0.035, 0.03]} castShadow>
              <sphereGeometry args={[armR * 0.72, 16, 16]} />
              <meshStandardMaterial color={skinMat} roughness={0.6} />
            </mesh>
          </group>
        );
      })}

      {/* Left & Right Legs */}
      {([-1, 1] as const).map((side) => {
        const lx = side * p.hipSpreadX;
        const kneeY = p.footH + p.calfLen;
        const ankleY = p.footH;
        return (
          <group key={side}>
            {/* Hip Socket */}
            <mesh position={[lx, p.hipY, 0]} castShadow>
              <sphereGeometry args={[thighR * 0.95, 18, 18]} />
              <meshStandardMaterial color={jointMat} roughness={0.45} metalness={0.2} />
            </mesh>
            {/* Thigh */}
            <mesh position={[lx, kneeY + p.thighLen * 0.5, 0]} castShadow>
              <cylinderGeometry args={[thighR, kneeR, p.thighLen, 22]} />
              <meshStandardMaterial color={skinMat} roughness={0.6} />
            </mesh>
            {/* Knee Joint */}
            <mesh position={[lx, kneeY, 0]} castShadow>
              <sphereGeometry args={[kneeR * 0.96, 16, 16]} />
              <meshStandardMaterial color={jointMat} roughness={0.45} metalness={0.2} />
            </mesh>
            {/* Calf */}
            <mesh position={[lx, ankleY + p.calfLen * 0.5, 0]} castShadow>
              <cylinderGeometry args={[kneeR * 0.94, ankleR, p.calfLen, 22]} />
              <meshStandardMaterial color={skinMat} roughness={0.6} />
            </mesh>
            {/* Bare Foot */}
            <mesh position={[lx, p.footH * 0.45, 0.035]} scale={[0.85, 0.55, 1.55]} castShadow>
              <sphereGeometry args={[ankleR * 1.18, 16, 16]} />
              <meshStandardMaterial color={skinMat} roughness={0.65} />
            </mesh>
          </group>
        );
      })}

      {/* ==================== EQUIPPED CLOTHING LAYERS ==================== */}

      {/* HAT */}
      {hat && (
        <group position={[0, p.headY + 0.065, 0]}>
          {hat.styleVariant === 'fedora' ? (
            <>
              <mesh position={[0, 0, 0]} castShadow>
                <cylinderGeometry args={[0.175, 0.18, 0.012, 32]} />
                <meshStandardMaterial color={hat.colorHex} roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.055, 0]} castShadow>
                <cylinderGeometry args={[0.095, 0.112, 0.1, 28]} />
                <meshStandardMaterial color={hat.colorHex} roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.018, 0]}>
                <cylinderGeometry args={[0.114, 0.114, 0.022, 28]} />
                <meshStandardMaterial
                  color={hat.secondaryColorHex || '#d97706'}
                  roughness={0.4}
                />
              </mesh>
            </>
          ) : hat.styleVariant === 'bucket' ? (
            <>
              <mesh position={[0, -0.005, 0]} castShadow>
                <cylinderGeometry args={[0.115, 0.165, 0.045, 28]} />
                <meshStandardMaterial color={hat.colorHex} roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.045, 0]} castShadow>
                <cylinderGeometry args={[0.102, 0.114, 0.075, 28]} />
                <meshStandardMaterial color={hat.colorHex} roughness={0.85} />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, 0.015, 0]} castShadow>
                <sphereGeometry args={[0.112, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                <meshStandardMaterial color={hat.colorHex} roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.012, 0.115]} rotation={[0.15, 0, 0]} scale={[1.15, 0.18, 1.35]} castShadow>
                <cylinderGeometry args={[0.085, 0.092, 0.04, 20]} />
                <meshStandardMaterial
                  color={hat.secondaryColorHex || hat.colorHex}
                  roughness={0.55}
                />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* TOP */}
      {top && (
        <group>
          {/* Chest shell */}
          <mesh
            position={[0, p.chestCenterY, 0]}
            scale={[1.17, 1, 0.77]}
            castShadow
          >
            <cylinderGeometry
              args={[p.chestR + 0.015, p.waistR * 0.96 + 0.015, p.chestH * 1.02, 28]}
            />
            <meshStandardMaterial color={top.colorHex} roughness={0.68} />
          </mesh>
          {/* Waist shell */}
          <mesh
            position={[0, p.waistY + p.waistH * 0.5, 0]}
            scale={[1.13, 1, 0.75]}
            castShadow
          >
            <cylinderGeometry
              args={[p.waistR * 0.96 + 0.015, p.waistR + 0.015, p.waistH * 1.04, 28]}
            />
            <meshStandardMaterial color={top.colorHex} roughness={0.68} />
          </mesh>
          {/* Collar / Neck Trim */}
          <mesh position={[0, p.shoulderY + 0.032, 0]}>
            <cylinderGeometry args={[0.058, 0.072, 0.045, 22]} />
            <meshStandardMaterial
              color={top.secondaryColorHex || top.colorHex}
              roughness={0.55}
            />
          </mesh>
          {/* Sleeves (Long for collar-shirt, short for tee/blouse) */}
          {([-1, 1] as const).map((side) => {
            const sx = side * p.shoulderHalf;
            const isLongSleeve = top.styleVariant === 'collar-shirt';
            const sleeveLen = isLongSleeve ? p.armUpperLen * 0.95 : p.armUpperLen * 0.52;
            const yOffset = p.shoulderY - sleeveLen * 0.45;
            return (
              <group key={side}>
                <mesh
                  position={[sx + side * 0.012, yOffset, 0]}
                  rotation={[0, 0, side * 0.08]}
                  castShadow
                >
                  <cylinderGeometry
                    args={[armR + 0.014, armR + 0.011, sleeveLen, 20]}
                  />
                  <meshStandardMaterial color={top.colorHex} roughness={0.68} />
                </mesh>
                {isLongSleeve && (
                  <mesh
                    position={[sx + side * 0.031, p.shoulderY - p.armUpperLen - p.armForeLen * 0.46, 0.018]}
                    rotation={[0.08, 0, side * 0.04]}
                    castShadow
                  >
                    <cylinderGeometry
                      args={[armR * 0.85 + 0.01, armR * 0.7 + 0.01, p.armForeLen * 0.92, 20]}
                    />
                    <meshStandardMaterial color={top.colorHex} roughness={0.68} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      )}

      {/* OUTERWEAR (layers cleanly outside Top with open front accent) */}
      {outerwear && (
        <group>
          {/* Left & Right Open Front Panels */}
          {([-1, 1] as const).map((side) => (
            <group key={side}>
              <mesh
                position={[side * (p.chestR * 0.52), p.chestCenterY - 0.04, 0.01]}
                scale={[0.64, 1, 0.83]}
                castShadow
              >
                <cylinderGeometry
                  args={[
                    p.chestR * 0.72 + 0.024,
                    p.waistR * 0.7 + 0.024,
                    p.chestH + p.waistH * 0.95,
                    20,
                  ]}
                />
                <meshStandardMaterial color={outerwear.colorHex} roughness={0.62} />
              </mesh>
              {/* Lapel / Trim Accent */}
              <mesh
                position={[side * 0.048, p.shoulderY - 0.08, p.chestR * 0.72]}
                rotation={[0, 0, side * 0.16]}
              >
                <boxGeometry args={[0.035, 0.22 * p.hScale, 0.025]} />
                <meshStandardMaterial
                  color={outerwear.secondaryColorHex || outerwear.colorHex}
                  roughness={0.5}
                />
              </mesh>
              {/* Full Outer Sleeves */}
              <mesh
                position={[side * p.shoulderHalf + side * 0.015, p.shoulderY - p.armUpperLen * 0.5, 0]}
                rotation={[0, 0, side * 0.08]}
                castShadow
              >
                <cylinderGeometry
                  args={[armR + 0.024, armR + 0.02, p.armUpperLen * 1.02, 20]}
                />
                <meshStandardMaterial color={outerwear.colorHex} roughness={0.62} />
              </mesh>
              <mesh
                position={[
                  side * p.shoulderHalf + side * 0.032,
                  p.shoulderY - p.armUpperLen - p.armForeLen * 0.48,
                  0.02,
                ]}
                rotation={[0.08, 0, side * 0.04]}
                castShadow
              >
                <cylinderGeometry
                  args={[armR * 0.86 + 0.02, armR * 0.72 + 0.018, p.armForeLen * 0.96, 20]}
                />
                <meshStandardMaterial color={outerwear.colorHex} roughness={0.62} />
              </mesh>
            </group>
          ))}
          {/* Back Panel joining the jacket */}
          <mesh
            position={[0, p.chestCenterY - 0.04, -0.028]}
            scale={[1.2, 1, 0.65]}
            castShadow
          >
            <cylinderGeometry
              args={[
                p.chestR + 0.024,
                p.waistR + 0.024,
                p.chestH + p.waistH * 0.95,
                24,
              ]}
            />
            <meshStandardMaterial color={outerwear.colorHex} roughness={0.62} />
          </mesh>
        </group>
      )}

      {/* BOTTOM */}
      {bottom && (
        <group>
          {/* Waistband & Pelvis Wrap */}
          <mesh
            position={[0, p.hipY + p.pelvisH * 0.45, 0]}
            scale={[1.18, 1, 0.82]}
            castShadow
          >
            <cylinderGeometry
              args={[p.waistR + 0.016, p.hipR + 0.018, p.pelvisH * 1.08, 28]}
            />
            <meshStandardMaterial color={bottom.colorHex} roughness={0.75} />
          </mesh>
          {/* Left & Right Trouser Legs */}
          {([-1, 1] as const).map((side) => {
            const lx = side * p.hipSpreadX;
            const kneeY = p.footH + p.calfLen;
            const ankleY = p.footH;
            const isFlare = bottom.styleVariant === 'flare';
            const isCargo = bottom.styleVariant === 'cargo';
            const isPleated = bottom.styleVariant === 'pleated';

            const topLegR = thighR + (isCargo || isPleated ? 0.022 : 0.015);
            const midLegR = kneeR + (isCargo ? 0.024 : isPleated ? 0.018 : 0.012);
            const hemR = isFlare
              ? kneeR + 0.058
              : isCargo || isPleated
              ? ankleR + 0.026
              : ankleR + 0.014;

            return (
              <group key={side}>
                <mesh position={[lx, kneeY + p.thighLen * 0.5, 0]} castShadow>
                  <cylinderGeometry args={[topLegR, midLegR, p.thighLen * 1.02, 22]} />
                  <meshStandardMaterial color={bottom.colorHex} roughness={0.75} />
                </mesh>
                <mesh position={[lx, ankleY + p.calfLen * 0.52, 0]} castShadow>
                  <cylinderGeometry args={[midLegR, hemR, p.calfLen * 0.96, 22]} />
                  <meshStandardMaterial color={bottom.colorHex} roughness={0.75} />
                </mesh>
                {isCargo && (
                  <mesh position={[lx + side * (topLegR + 0.008), kneeY + p.thighLen * 0.3, 0.01]}>
                    <boxGeometry args={[0.026, 0.11 * p.hScale, 0.075]} />
                    <meshStandardMaterial
                      color={bottom.secondaryColorHex || bottom.colorHex}
                      roughness={0.8}
                    />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      )}

      {/* SOCKS */}
      {socks && (
        <group>
          {([-1, 1] as const).map((side) => {
            const lx = side * p.hipSpreadX;
            const sockH = socks.styleVariant === 'ankle' ? 0.08 * p.hScale : 0.17 * p.hScale;
            const sockY = p.footH + sockH * 0.48;
            return (
              <group key={side}>
                <mesh position={[lx, sockY, 0]}>
                  <cylinderGeometry args={[ankleR + 0.009, ankleR + 0.006, sockH, 20]} />
                  <meshStandardMaterial color={socks.colorHex} roughness={0.85} />
                </mesh>
                <mesh position={[lx, sockY + sockH * 0.35, 0]}>
                  <cylinderGeometry args={[ankleR + 0.01, ankleR + 0.01, 0.018, 20]} />
                  <meshStandardMaterial
                    color={socks.secondaryColorHex || socks.colorHex}
                    roughness={0.85}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* SHOES */}
      {shoes && (
        <group>
          {([-1, 1] as const).map((side) => {
            const lx = side * p.hipSpreadX;
            const isBoot = shoes.styleVariant === 'boots';
            const isSneaker = shoes.styleVariant === 'sneakers';
            const soleH = isBoot ? 0.028 : isSneaker ? 0.024 : 0.016;
            const upperH = isBoot ? 0.12 * p.hScale : isSneaker ? 0.072 * p.hScale : 0.045 * p.hScale;

            return (
              <group key={side}>
                {/* Sole */}
                <mesh position={[lx, soleH * 0.5, 0.036]} scale={[0.92, 1, 1.72]} castShadow>
                  <cylinderGeometry args={[ankleR * 1.28, ankleR * 1.32, soleH, 20]} />
                  <meshStandardMaterial
                    color={shoes.secondaryColorHex || '#27272a'}
                    roughness={0.7}
                  />
                </mesh>
                {/* Shoe Body / Toe */}
                <mesh
                  position={[lx, soleH + upperH * 0.35, 0.036]}
                  scale={[0.9, 1, 1.65]}
                  castShadow
                >
                  <cylinderGeometry args={[ankleR * 1.15, ankleR * 1.24, upperH * 0.7, 20]} />
                  <meshStandardMaterial color={shoes.colorHex} roughness={0.5} />
                </mesh>
                {/* Boot / High-Top Ankle Collar */}
                {(isBoot || isSneaker) && (
                  <mesh position={[lx, soleH + upperH * 0.85, 0]}>
                    <cylinderGeometry
                      args={[ankleR + 0.013, ankleR + 0.015, upperH * 0.6, 20]}
                    />
                    <meshStandardMaterial color={shoes.colorHex} roughness={0.5} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}
