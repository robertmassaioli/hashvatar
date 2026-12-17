import type { MeshvatarComponents, MeshvatarSelection } from '../packages/meshvatar/index';
import type { CatalogSlotId } from './models/component-catalog';

export type AvatarRecipe = MeshvatarSelection & { hash: string };
export type DisplaySlotId = 'legs' | 'torso' | 'arms' | 'head-shell' | 'antennae' | 'hairstyle' | 'robot-eyes' | 'nose' | 'mouth' | 'ears';
export type VisibilityMap = Record<DisplaySlotId, boolean>;
export type CameraView = string;
export type IconShape = 'circle' | 'squircle';
export type AnimationMode = 'still' | 'face-zoom' | 'orbit' | 'full-orbit' | 'front-quarter';

export interface DisplaySlot {
  id: DisplaySlotId;
  catalogSlot: CatalogSlotId;
  selectionKey: keyof MeshvatarComponents;
  title: string;
  fixed?: boolean;
}

export type AvatarRecipeSelection = MeshvatarComponents;
