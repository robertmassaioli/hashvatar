/**
 * Declarative pose and camera presets.
 *
 * Convention: pose rotations are local XYZ Euler angles in radians relative to
 * a future rig adapter's neutral joint frames. Translation offsets are meters.
 * Camera positions and targets are meters in Proposal 002's +Y-up, +Z-forward
 * avatar frame. These records describe intent; they do not animate current
 * component groups, which have no complete articulated rig.
 *
 * @typedef {{ rotation: [number, number, number], translation: [number, number, number] }} JointTransform
 * @typedef {{ id: string, label: string, description: string, pivots: {
 *   head: JointTransform, torso: JointTransform,
 *   leftUpperArm: JointTransform, leftLowerArm: JointTransform,
 *   rightUpperArm: JointTransform, rightLowerArm: JointTransform,
 *   leftUpperLeg: JointTransform, leftLowerLeg: JointTransform,
 *   rightUpperLeg: JointTransform, rightLowerLeg: JointTransform
 * } }} RobotPose
 * @typedef {{ id: string, label: string, position: [number, number, number], target: [number, number, number], fovDegrees: number }} CameraPreset
 */

const zero = () => ({ rotation: [0, 0, 0], translation: [0, 0, 0] });

/** @param {Partial<RobotPose['pivots']>} overrides */
function pose(id, label, description, overrides = {}) {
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

/** @type {Readonly<Record<string, RobotPose>>} */
export const poses = Object.freeze({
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

/** @type {Readonly<Record<string, CameraPreset>>} */
export const cameraPresets = Object.freeze({
  front: { id: 'front', label: 'Front', position: [0, 0.52, 2.15], target: [0, 0.5, 0], fovDegrees: 35 },
  threeQuarter: { id: 'three-quarter', label: 'Three-quarter', position: [1.55, 0.62, 1.65], target: [0, 0.5, 0], fovDegrees: 35 },
  profile: { id: 'profile', label: 'Profile', position: [2.15, 0.52, 0], target: [0, 0.5, 0], fovDegrees: 35 },
  rear: { id: 'rear', label: 'Rear', position: [0, 0.52, -2.15], target: [0, 0.5, 0], fovDegrees: 35 },
  closeUp: { id: 'close-up', label: 'Close-up', position: [0, 0.86, 1.1], target: [0, 0.77, 0], fovDegrees: 30 },
});
