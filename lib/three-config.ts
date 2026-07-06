/**
 * Three.js scene configuration and helpers
 * @module lib/three-config
 */

import type { SceneConfig } from '@/types/three';

/** Default scene configuration for the stadium 3D view */
export const DEFAULT_SCENE_CONFIG: SceneConfig = {
  camera: {
    position: [0, 80, 120],
    fov: 45,
    near: 0.1,
    far: 2000,
  },
  lights: {
    ambient: { intensity: 0.4, color: '#ffffff' },
    directional: {
      intensity: 1.2,
      color: '#fffbe6',
      position: [50, 100, 50],
    },
  },
  fog: {
    color: '#0a0a14',
    near: 200,
    far: 1200,
  },
};

/** Convert degrees to radians */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Convert radians to degrees */
export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Normalized device coordinates from canvas mouse event */
export function getNDC(
  clientX: number,
  clientY: number,
  canvasWidth: number,
  canvasHeight: number,
): { x: number; y: number } {
  return {
    x: (clientX / canvasWidth) * 2 - 1,
    y: -(clientY / canvasHeight) * 2 + 1,
  };
}
