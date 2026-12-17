import * as THREE from 'three';
import type { ComponentGroup, MaterialSlot, HashvatarMaterials } from './types.js';

/** Parse a prebuilt per-ID geometry payload and bind the caller's palette materials. */
export function createComponentFromAsset(asset: object, materials: HashvatarMaterials, componentId: string, variantIndex: number): ComponentGroup {
  const group = new THREE.ObjectLoader().parse(asset) as ComponentGroup;
  group.userData.componentId = componentId;
  group.userData.variantIndex = variantIndex;
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const bind = (material: THREE.Material): THREE.MeshStandardMaterial => {
      const slot = material.name as MaterialSlot;
      const paletteMaterial = materials[slot];
      if (!paletteMaterial) throw new Error(`Model ${componentId} references unknown material slot "${material.name}".`);
      return paletteMaterial;
    };
    object.material = Array.isArray(object.material) ? object.material.map(bind) : bind(object.material);
  });
  return group;
}

/** Dispose every geometry owned by one parsed model instance. */
export function disposeComponentGeometry(group: THREE.Object3D): void {
  const disposed = new Set<THREE.BufferGeometry>();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || disposed.has(object.geometry)) return;
    disposed.add(object.geometry);
    object.geometry.dispose();
  });
}
