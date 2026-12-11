import * as THREE from 'three';
import { CharacterPose, MannequinBuild } from '@/components/3d/types';
import { MannequinMeasurements } from '@/types/erafit';

export interface BodyFrame {
  build: MannequinBuild;
  pose: CharacterPose;
  hScale: number;
  chestRx: number;
  chestRz: number;
  waistRx: number;
  waistRz: number;
  hipRx: number;
  hipRz: number;
  shoulderHalf: number;
  neckR: number;
  hipSpreadX: number;

  footH: number;
  ankleY: number;
  calfLen: number;
  kneeY: number;
  thighLen: number;
  hipY: number;
  pelvisBottomY: number;
  waistY: number;
  chestY: number;
  shoulderY: number;
  shoulderTopY: number;
  neckY: number;
  headY: number;

  armUpperLen: number;
  armForeLen: number;
  armR: number;
  thighR: number;
  kneeR: number;
  ankleR: number;

  // Coupled pose & breathing offsets shared by character and every garment layer
  pelvisShiftX: number;
  pelvisTiltZ: number;
  upperTiltZ: number;
  headYaw: number;
  headTiltZ: number;
  breathExpand: number;

  leftShoulder: THREE.Vector3;
  rightShoulder: THREE.Vector3;
  leftElbow: THREE.Vector3;
  rightElbow: THREE.Vector3;
  leftWrist: THREE.Vector3;
  rightWrist: THREE.Vector3;

  leftHip: THREE.Vector3;
  rightHip: THREE.Vector3;
  leftKnee: THREE.Vector3;
  rightKnee: THREE.Vector3;
  leftAnkle: THREE.Vector3;
  rightAnkle: THREE.Vector3;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function computeBodyFrame(
  m: MannequinMeasurements,
  build: MannequinBuild,
  pose: CharacterPose = 'neutral-fitting',
  breathPhase = 0
): BodyFrame {
  const hScale = m.heightCm / 172;
  const breathExpand = Math.sin(breathPhase) * 0.004;

  const chestAspect = build === 'female' ? 0.78 : build === 'male' ? 0.73 : 0.75;
  const waistAspect = build === 'female' ? 0.71 : build === 'male' ? 0.74 : 0.72;
  const hipAspect = build === 'female' ? 0.81 : build === 'male' ? 0.74 : 0.77;

  const baseChestR = 0.088 + (m.chestCm - 72) * 0.00146;
  const baseWaistR = 0.068 + (m.waistCm - 55) * 0.00145;
  const baseHipR = 0.09 + (m.hipsCm - 75) * 0.00148;

  const chestRx = baseChestR * (build === 'male' ? 1.17 : build === 'female' ? 1.08 : 1.12) + breathExpand;
  const chestRz = baseChestR * chestAspect + breathExpand * 1.15;

  const waistRx = baseWaistR * (build === 'female' ? 1.01 : 1.09);
  const waistRz = baseWaistR * waistAspect;

  const hipRx = baseHipR * (build === 'female' ? 1.2 : 1.13);
  const hipRz = baseHipR * hipAspect;

  const shoulderHalf =
    0.146 +
    (m.shouldersCm - 35) * 0.0043 +
    (build === 'male' ? 0.006 : build === 'female' ? -0.005 : 0);

  const neckR = build === 'female' ? 0.041 : build === 'male' ? 0.048 : 0.044;

  const footH = 0.062 * hScale;
  const calfLen = 0.375 * hScale;
  const thighLen = 0.405 * hScale;
  const ankleY = footH;
  const kneeY = ankleY + calfLen;
  const hipY = kneeY + thighLen;

  const pelvisBottomY = hipY - 0.038 * hScale;
  const waistY = hipY + 0.165 * hScale;
  const chestY = waistY + 0.22 * hScale;
  const shoulderY = chestY + 0.125 * hScale + breathExpand * 0.4;
  const shoulderTopY = shoulderY + 0.055 * hScale;
  const neckY = shoulderTopY + 0.048 * hScale;
  const headY = neckY + 0.125 * hScale;

  const armUpperLen = 0.275 * hScale;
  const armForeLen = 0.245 * hScale;

  const thighR = Math.max(0.055, hipRx * 0.43);
  const kneeR = Math.max(0.042, thighR * 0.76);
  const ankleR = Math.max(0.031, kneeR * 0.74);
  const armR = Math.max(0.032, chestRx * 0.235);
  const hipSpreadX = Math.max(0.078, hipRx * 0.54);

  const isRelaxed = pose === 'relaxed-casual';
  const pelvisShiftX = isRelaxed ? 0.014 : 0;
  const pelvisTiltZ = isRelaxed ? -0.025 : 0;
  const upperTiltZ = isRelaxed ? 0.028 : 0;
  const headYaw = isRelaxed ? 0.065 + Math.sin(breathPhase * 0.35) * 0.015 : 0;
  const headTiltZ = isRelaxed ? -0.024 : 0;

  // Compute exact world-space joint anchors for coupled body + cloth positioning
  const shoulderXShift = pelvisShiftX + Math.sin(upperTiltZ) * (shoulderY - waistY) * 0.35;
  const leftShoulder = new THREE.Vector3(
    -shoulderHalf + shoulderXShift,
    shoulderY + upperTiltZ * shoulderHalf * 0.45,
    0
  );
  const rightShoulder = new THREE.Vector3(
    shoulderHalf + shoulderXShift,
    shoulderY - upperTiltZ * shoulderHalf * 0.45,
    0
  );

  const leftArmOut = isRelaxed ? 0.032 : 0.025;
  const rightArmOut = isRelaxed ? 0.024 : 0.025;
  const leftElbow = new THREE.Vector3(
    leftShoulder.x - leftArmOut,
    leftShoulder.y - armUpperLen,
    isRelaxed ? -0.012 : -0.004
  );
  const rightElbow = new THREE.Vector3(
    rightShoulder.x + rightArmOut,
    rightShoulder.y - armUpperLen,
    isRelaxed ? -0.008 : -0.004
  );

  const leftWrist = new THREE.Vector3(
    leftElbow.x - (isRelaxed ? 0.004 : 0.012),
    leftElbow.y - armForeLen,
    isRelaxed ? 0.045 : 0.028
  );
  const rightWrist = new THREE.Vector3(
    rightElbow.x + (isRelaxed ? 0.018 : 0.012),
    rightElbow.y - armForeLen,
    isRelaxed ? 0.034 : 0.028
  );

  const leftHip = new THREE.Vector3(-hipSpreadX + pelvisShiftX, hipY, 0);
  const rightHip = new THREE.Vector3(hipSpreadX + pelvisShiftX, hipY, 0);

  const leftKnee = new THREE.Vector3(
    -hipSpreadX * (isRelaxed ? 1.12 : 1.02),
    kneeY,
    isRelaxed ? 0.032 : 0.004
  );
  const rightKnee = new THREE.Vector3(
    hipSpreadX * (isRelaxed ? 0.94 : 1.02),
    kneeY,
    0.004
  );

  const leftAnkle = new THREE.Vector3(
    -hipSpreadX * (isRelaxed ? 1.24 : 1.04),
    ankleY,
    isRelaxed ? 0.018 : 0
  );
  const rightAnkle = new THREE.Vector3(
    hipSpreadX * (isRelaxed ? 0.9 : 1.04),
    ankleY,
    0
  );

  return {
    build,
    pose,
    hScale,
    chestRx,
    chestRz,
    waistRx,
    waistRz,
    hipRx,
    hipRz,
    shoulderHalf,
    neckR,
    hipSpreadX,
    footH,
    ankleY,
    calfLen,
    kneeY,
    thighLen,
    hipY,
    pelvisBottomY,
    waistY,
    chestY,
    shoulderY,
    shoulderTopY,
    neckY,
    headY,
    armUpperLen,
    armForeLen,
    armR,
    thighR,
    kneeR,
    ankleR,
    pelvisShiftX,
    pelvisTiltZ,
    upperTiltZ,
    headYaw,
    headTiltZ,
    breathExpand,
    leftShoulder,
    rightShoulder,
    leftElbow,
    rightElbow,
    leftWrist,
    rightWrist,
    leftHip,
    rightHip,
    leftKnee,
    rightKnee,
    leftAnkle,
    rightAnkle,
  };
}

export function dampMeasurements(
  current: MannequinMeasurements,
  target: MannequinMeasurements,
  lambda: number,
  delta: number
): boolean {
  const keys: Array<keyof MannequinMeasurements> = [
    'heightCm',
    'chestCm',
    'waistCm',
    'hipsCm',
    'shouldersCm',
  ];
  let moved = false;
  for (const k of keys) {
    const next = THREE.MathUtils.damp(current[k], target[k], lambda, delta);
    if (Math.abs(next - target[k]) > 0.005) {
      moved = true;
      current[k] = next;
    } else if (current[k] !== target[k]) {
      current[k] = target[k];
      moved = true;
    }
  }
  return moved;
}

const UP_Y = new THREE.Vector3(0, 1, 0);
const tmpMid = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();

export function orientLimbBetween(
  obj: THREE.Object3D | null,
  topPos: THREE.Vector3,
  bottomPos: THREE.Vector3,
  radiusX: number,
  radiusZ: number,
  lengthScale = 1.0
) {
  if (!obj) return;
  tmpMid.addVectors(topPos, bottomPos).multiplyScalar(0.5);
  tmpDir.subVectors(topPos, bottomPos);
  const len = tmpDir.length();
  if (len < 0.0001) return;
  tmpDir.divideScalar(len);
  tmpQuat.setFromUnitVectors(UP_Y, tmpDir);

  obj.position.copy(tmpMid);
  obj.quaternion.copy(tmpQuat);
  obj.scale.set(radiusX, len * lengthScale, radiusZ);
}

export const TORSO_U_SEGMENTS = 36;
export const TORSO_V_SEGMENTS = 28;

export function createTorsoBufferGeometry(): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const cols = TORSO_U_SEGMENTS + 1;
  const rows = TORSO_V_SEGMENTS + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  for (let v = 0; v <= TORSO_V_SEGMENTS; v++) {
    const vf = v / TORSO_V_SEGMENTS;
    for (let u = 0; u <= TORSO_U_SEGMENTS; u++) {
      const uf = u / TORSO_U_SEGMENTS;
      const idx = v * cols + u;
      uvs[idx * 2] = uf;
      uvs[idx * 2 + 1] = vf;
    }
  }

  for (let v = 0; v < TORSO_V_SEGMENTS; v++) {
    for (let u = 0; u < TORSO_U_SEGMENTS; u++) {
      const a = v * cols + u;
      const b = a + 1;
      const c = (v + 1) * cols + u;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

export interface TorsoDeformOptions {
  clearance?: number;
  startV?: number;
  endV?: number;
  openFrontGapRad?: number;
  shoulderPad?: number;
}

export function updateTorsoGeometry(
  geom: THREE.BufferGeometry,
  frame: BodyFrame,
  options: TorsoDeformOptions = {}
) {
  const clearance = options.clearance ?? 0;
  const startV = options.startV ?? 0;
  const endV = options.endV ?? 1;
  const openGap = options.openFrontGapRad ?? 0;
  const shoulderPad = options.shoulderPad ?? 0;

  const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
  const cols = TORSO_U_SEGMENTS + 1;
  const totalH = frame.shoulderTopY - frame.pelvisBottomY;

  const thetaStart = Math.PI * 0.5 + openGap;
  const thetaSpan = Math.PI * 2 - openGap * 2;

  for (let v = 0; v <= TORSO_V_SEGMENTS; v++) {
    const t = mix(startV, endV, v / TORSO_V_SEGMENTS);
    const y = frame.pelvisBottomY + t * totalH;

    let rx: number;
    let rz: number;

    if (t < 0.22) {
      const k = smoothstep(0.0, 0.22, t);
      rx = mix(frame.hipRx * 0.74, frame.hipRx, k);
      rz = mix(frame.hipRz * 0.7, frame.hipRz, k);
    } else if (t < 0.47) {
      const k = smoothstep(0.22, 0.47, t);
      rx = mix(frame.hipRx, frame.waistRx, k);
      rz = mix(frame.hipRz, frame.waistRz, k);
    } else if (t < 0.78) {
      const k = smoothstep(0.47, 0.78, t);
      rx = mix(frame.waistRx, frame.chestRx, k);
      rz = mix(frame.waistRz, frame.chestRz, k);
    } else if (t < 0.9) {
      const k = smoothstep(0.78, 0.9, t);
      const shoulderWidth = Math.max(frame.chestRx, frame.shoulderHalf * 0.88 + shoulderPad);
      rx = mix(frame.chestRx, shoulderWidth, k);
      rz = mix(frame.chestRz, frame.chestRz * 0.78, k);
    } else {
      const k = smoothstep(0.9, 1.0, t);
      const shoulderWidth = Math.max(frame.chestRx, frame.shoulderHalf * 0.88 + shoulderPad);
      rx = mix(shoulderWidth, frame.neckR * 1.15, k);
      rz = mix(frame.chestRz * 0.78, frame.neckR * 1.05, k);
    }

    const spineZOffset =
      Math.sin(t * Math.PI * 1.65) * 0.012 - smoothstep(0.0, 0.3, t) * 0.006;

    // Coupled contrapposto lateral shift across torso height
    const poseXOffset =
      frame.pelvisShiftX * (1 - t * 0.3) +
      Math.sin(frame.upperTiltZ) * Math.max(0, y - frame.waistY) * 0.35;

    const chestBand = Math.exp(-Math.pow((t - 0.74) / 0.11, 2));
    const gluteBand = Math.exp(-Math.pow((t - 0.2) / 0.12, 2));
    const clavicleBand = Math.exp(-Math.pow((t - 0.91) / 0.045, 2));

    for (let u = 0; u <= TORSO_U_SEGMENTS; u++) {
      const uf = u / TORSO_U_SEGMENTS;
      const theta = thetaStart + uf * thetaSpan;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let localRx = rx + clearance;
      let localRz = rz + clearance;

      if (sinT > 0) {
        if (frame.build === 'female') {
          const twinLobe = 0.55 + 0.45 * Math.pow(Math.sin(cosT * Math.PI), 2);
          localRz += chestBand * sinT * twinLobe * 0.028;
        } else if (frame.build === 'male') {
          localRz += chestBand * sinT * 0.015;
        } else {
          localRz += chestBand * sinT * 0.019;
        }

        // Subtle sculpted collarbone highlight ridge when skin (clearance === 0)
        if (clearance === 0) {
          const collarRidge = Math.sin(Math.abs(cosT) * Math.PI) * clavicleBand * sinT;
          localRz += collarRidge * 0.006;
        }
      } else {
        const gluteAmt = frame.build === 'female' ? 0.026 : 0.015;
        localRz += gluteBand * Math.abs(sinT) * gluteAmt;
      }

      const x = localRx * cosT + poseXOffset;
      const z = localRz * sinT + spineZOffset;

      const idx = v * cols + u;
      posAttr.setXYZ(idx, x, y, z);
    }
  }

  posAttr.needsUpdate = true;
  geom.computeVertexNormals();
}

/**
 * Generates a realistic sculpted human head BufferGeometry with cranium, brow,
 * cheekbone contour, and Male/Female/Neutral jawline sculpting.
 */
export function createSculptedHeadGeometry(build: MannequinBuild): THREE.BufferGeometry {
  const uSegs = 28;
  const vSegs = 22;
  const geom = new THREE.BufferGeometry();
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const indices: number[] = [];

  const jawWidth = build === 'male' ? 1.08 : build === 'female' ? 0.88 : 0.96;

  for (let v = 0; v <= vSegs; v++) {
    const vf = v / vSegs; // 0 = chin bottom, 1 = skull crown
    const phi = vf * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);

    // Vertical Y from -0.105 (chin) to +0.115 (crown)
    const y = -0.105 + vf * 0.22;

    // Base ellipsoidal radii modulated along vertical height
    let rx = sinP * 0.088;
    let rz = sinP * 0.104;

    if (vf < 0.35) {
      // Lower jawline & chin taper
      const k = smoothstep(0.0, 0.35, vf);
      rx *= mix(0.45, 0.88 * jawWidth, k);
      rz *= mix(0.62, 0.92, k);
    } else if (vf < 0.58) {
      // Cheekbone & mid-face fullness
      rx *= 0.98;
      rz *= 1.02;
    }

    for (let u = 0; u <= uSegs; u++) {
      const theta = (u / uSegs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let localRx = rx;
      let localRz = rz;

      // Subtle brow ridge & eye-socket contour on front face (sinT > 0)
      if (sinT > 0.25) {
        const eyeBand = Math.exp(-Math.pow((vf - 0.54) / 0.06, 2));
        const browBand = Math.exp(-Math.pow((vf - 0.64) / 0.04, 2));
        const eyeSocket = Math.pow(Math.sin(cosT * Math.PI * 1.4), 2);
        localRz -= eyeBand * eyeSocket * sinT * 0.007;
        localRz += browBand * sinT * 0.005;

        // Forward chin projection
        const chinBand = Math.exp(-Math.pow((vf - 0.14) / 0.07, 2));
        localRz += chinBand * Math.pow(sinT, 2) * 0.011;
      }

      // Square vs soft jawline corners at sides
      if (vf > 0.12 && vf < 0.36 && Math.abs(cosT) > 0.5) {
        localRx *= build === 'male' ? 1.06 : 0.96;
      }

      const x = localRx * cosT;
      const z = localRz * sinT + (vf > 0.6 ? -0.006 * (vf - 0.6) : 0);

      const idx = v * cols + u;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y + (1 - Math.abs(cosP)) * 0.002;
      positions[idx * 3 + 2] = z;
    }
  }

  for (let v = 0; v < vSegs; v++) {
    for (let u = 0; u < uSegs; u++) {
      const a = v * cols + u;
      const b = a + 1;
      const c = (v + 1) * cols + u;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates normalized trouser leg BufferGeometry (y: -0.5..0.5) with natural
 * knee/ankle fabric drape folds and silhouette shaping.
 */
export function createDrapedTrouserLegGeometry(styleVariant: string): THREE.BufferGeometry {
  const uSegs = 24;
  const vSegs = 20;
  const geom = new THREE.BufferGeometry();
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  for (let v = 0; v <= vSegs; v++) {
    const vf = v / vSegs; // 0 = hem/ankle, 1 = upper hip/thigh
    const y = -0.5 + vf * 1.0;

    let baseR = 1.0;
    if (styleVariant === 'flare') {
      if (vf < 0.45) {
        baseR = mix(1.62, 0.88, smoothstep(0.0, 0.45, vf));
      } else {
        baseR = mix(0.88, 1.1, smoothstep(0.45, 1.0, vf));
      }
    } else if (styleVariant === 'cargo') {
      baseR = mix(1.06, 1.2, vf) + Math.sin(vf * Math.PI) * 0.06;
    } else if (styleVariant === 'pleated') {
      baseR = mix(0.88, 1.22, smoothstep(0.0, 0.95, vf));
    } else {
      // straight denim
      baseR = mix(0.98, 1.14, vf);
    }

    // Subtle fabric fold bands at ankle stack (vf ~ 0.1) and knee crease (vf ~ 0.5)
    const ankleFold = Math.exp(-Math.pow((vf - 0.1) / 0.06, 2));
    const kneeFold = Math.exp(-Math.pow((vf - 0.5) / 0.07, 2));

    for (let u = 0; u <= uSegs; u++) {
      const uf = u / uSegs;
      const theta = uf * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let r = baseR;
      // Natural horizontal drape ripples at ankle and back of knee
      r += ankleFold * (Math.sin(theta * 3 + vf * 18) * 0.032 + 0.02);
      r += kneeFold * Math.sin(theta * 2) * (sinT < 0 ? 0.035 : 0.018);

      // Tailored vertical front crease for pleated / trousers
      if (styleVariant === 'pleated' && sinT > 0.7) {
        r += 0.045 * Math.pow(sinT, 4);
      }

      const idx = v * cols + u;
      positions[idx * 3] = r * cosT;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = r * sinT;
      uvs[idx * 2] = uf;
      uvs[idx * 2 + 1] = vf;
    }
  }

  for (let v = 0; v < vSegs; v++) {
    for (let u = 0; u < uSegs; u++) {
      const a = v * cols + u;
      const b = a + 1;
      const c = (v + 1) * cols + u;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
