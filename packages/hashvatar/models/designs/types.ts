import type * as THREE from 'three';

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];
export type Size3 = Vec3;

export type MaterialSlot = 'orange' | 'teal' | 'cream' | 'charcoal' | 'brass' | 'glass' | 'cyan' | 'silver';

export type HashvatarMaterials = Readonly<Record<MaterialSlot, THREE.MeshStandardMaterial>>;

export type SocketRole = 'parent' | 'child';
export type SocketProfileId = 'joint-large-v1' | 'joint-medium-v1' | 'joint-small-v1' | 'face-mount-v1';

export interface SocketProfile {
  id: SocketProfileId;
  opening?: number;
  depth?: number;
  diameter?: number;
}

export interface ComponentSocket {
  position: Vec3;
  profile: SocketProfileId;
  role: SocketRole;
}

export interface ComponentUserData {
  slotId: string;
  rootAnchor: Vec3;
  sockets: Record<string, ComponentSocket>;
  componentId?: string;
  variantIndex?: number;
  [key: string]: unknown;
}

export type ComponentGroup = THREE.Group & { userData: ComponentUserData };

export function isError(error: unknown): error is Error {
  return error instanceof Error;
}

export function errorMessage(error: unknown): string {
  return isError(error) ? error.message : String(error);
}
