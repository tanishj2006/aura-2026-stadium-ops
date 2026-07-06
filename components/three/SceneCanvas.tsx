'use client';

/**
 * SceneCanvas — Root R3F canvas for the 3D stadium view
 * @module components/three/SceneCanvas
 */

import { Suspense } from 'react';

import { OrbitControls, PerspectiveCamera, Stats } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';

import { DEFAULT_SCENE_CONFIG } from '@/lib/three-config';

interface SceneCanvasProps {
  /** Show R3F performance stats overlay (dev only) */
  showStats?: boolean;
  children?: React.ReactNode;
}

/**
 * Root Three.js canvas with camera, orbit controls, and lights.
 * Wrap 3D scene content as children.
 */
export function SceneCanvas({ showStats = false, children }: SceneCanvasProps) {
  const { camera, lights, fog } = DEFAULT_SCENE_CONFIG;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false }}
      style={{ background: '#0a0a14' }}
    >
      <PerspectiveCamera
        makeDefault
        position={camera.position}
        fov={camera.fov}
        near={camera.near}
        far={camera.far}
      />
      <OrbitControls enablePan enableZoom enableRotate maxPolarAngle={Math.PI / 2} />

      {/* Lights */}
      <ambientLight intensity={lights.ambient.intensity} color={lights.ambient.color} />
      <directionalLight
        castShadow
        intensity={lights.directional.intensity}
        color={lights.directional.color}
        position={lights.directional.position}
        shadow-mapSize={[2048, 2048]}
      />

      {/* Fog */}
      {fog && <fogExp2 attach="fog" color={fog.color} density={0.003} />}

      <Suspense fallback={null}>{children}</Suspense>

      {showStats && process.env.NODE_ENV === 'development' && <Stats />}
    </Canvas>
  );
}
