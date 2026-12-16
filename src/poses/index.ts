import type { Vec3 } from '../models/types';

/** Declarative local joint transform in radians and meters. */
export interface JointTransform {
  rotation: Vec3;
  translation: Vec3;
}

export type PosePivot = 'head' | 'torso' | 'leftUpperArm' | 'leftLowerArm' | 'rightUpperArm' | 'rightLowerArm' | 'leftUpperLeg' | 'leftLowerLeg' | 'rightUpperLeg' | 'rightLowerLeg';

export interface RobotPose {
  id: string;
  label: string;
  description: string;
  pivots: Record<PosePivot, JointTransform>;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: Vec3;
  target: Vec3;
  fovDegrees: number;
}

const zero = (): JointTransform => ({ rotation: [0, 0, 0], translation: [0, 0, 0] });

function pose(id: string, label: string, description: string, overrides: Partial<RobotPose['pivots']> = {}): RobotPose {
  return {
    id,
    label,
    description,
    pivots: {
      head: zero(),
      torso: zero(),
      leftUpperArm: zero(),
      leftLowerArm: zero(),
      rightUpperArm: zero(),
      rightLowerArm: zero(),
      leftUpperLeg: zero(),
      leftLowerLeg: zero(),
      rightUpperLeg: zero(),
      rightLowerLeg: zero(),
      ...overrides,
    },
  };
}

export const poses: Readonly<Record<string, RobotPose>> = Object.freeze({
  neutral: pose('neutral', 'Neutral', 'Balanced standing pose with relaxed arms.'),
  wave: pose('wave', 'Wave', 'Friendly greeting with the avatar’s left hand raised.', {
    leftUpperArm: { rotation: [0, 0, -2.05], translation: [0, 0, 0] },
    leftLowerArm: { rotation: [-0.25, 0, -0.55], translation: [0, 0, 0] },
    head: { rotation: [0.08, 0, 0.12], translation: [0, 0, 0] },
  }),
  curious: pose('curious', 'Curious', 'A slight head tilt and a hand lifted near the face.', {
    head: { rotation: [0, 0, 0.24], translation: [0, 0, 0] },
    torso: { rotation: [0, 0, -0.04], translation: [0, 0, 0] },
    rightUpperArm: { rotation: [0, 0, 0.9], translation: [0, 0, 0] },
    rightLowerArm: { rotation: [0, 0, 1.05], translation: [0, 0, 0] },
  }),
  proud: pose('proud', 'Proud', 'Open chest, level head, and hands resting near the hips.', {
    torso: { rotation: [0, 0, 0.04], translation: [0, 0, 0] },
    leftUpperArm: { rotation: [0, 0, -0.42], translation: [0, 0, 0] },
    rightUpperArm: { rotation: [0, 0, 0.42], translation: [0, 0, 0] },
    leftLowerArm: { rotation: [0, 0, -0.2], translation: [0, 0, 0] },
    rightLowerArm: { rotation: [0, 0, 0.2], translation: [0, 0, 0] },
  }),
});

export const cameraPresets: Readonly<Record<string, CameraPreset>> = Object.freeze({
  front: { id: 'front', label: 'Front', position: [0, 0.52, 2.15], target: [0, 0.5, 0], fovDegrees: 35 },
  threeQuarter: { id: 'three-quarter', label: 'Three-quarter', position: [1.55, 0.62, 1.65], target: [0, 0.5, 0], fovDegrees: 35 },
  profile: { id: 'profile', label: 'Profile', position: [2.15, 0.52, 0], target: [0, 0.5, 0], fovDegrees: 35 },
  rear: { id: 'rear', label: 'Rear', position: [0, 0.52, -2.15], target: [0, 0.5, 0], fovDegrees: 35 },
  closeUp: { id: 'close-up', label: 'Close-up', position: [0, 0.86, 1.1], target: [0, 0.77, 0], fovDegrees: 30 },
});
