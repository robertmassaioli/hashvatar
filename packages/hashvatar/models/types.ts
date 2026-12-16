import type * as THREE from 'three';

export type Vec3 = readonly [number, number, number];
export type MaterialSlot = 'orange' | 'teal' | 'cream' | 'charcoal' | 'brass' | 'glass' | 'cyan' | 'silver';
export type PocketPalMaterials = Readonly<Record<MaterialSlot, THREE.MeshStandardMaterial>>;

export type SocketRole = 'parent' | 'child';
export type SocketProfileId = 'joint-large-v1' | 'joint-medium-v1' | 'joint-small-v1' | 'face-mount-v1';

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
