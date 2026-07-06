/**
 * Three.js / R3F augmentation types for Aura 2026
 * @module types/three
 */

import type { Object3DNode } from '@react-three/fiber';
import type { Mesh, MeshStandardMaterial, Group } from 'three';

// Extend R3F JSX namespace for custom Three.js elements
declare module '@react-three/fiber' {
  interface ThreeElements {
    mesh: Object3DNode<Mesh, typeof Mesh>;
    meshStandardMaterial: Object3DNode<MeshStandardMaterial, typeof MeshStandardMaterial>;
    group: Object3DNode<Group, typeof Group>;
  }
}

export interface SceneConfig {
  camera: {
    position: [number, number, number];
    fov: number;
    near: number;
    far: number;
  };
  lights: {
    ambient: { intensity: number; color: string };
    directional: { intensity: number; color: string; position: [number, number, number] };
  };
  fog?: {
    color: string;
    near: number;
    far: number;
  };
}

export interface ModelProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
}
