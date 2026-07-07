'use client';

/**
 * StadiumCanvas — Procedural 3D stadium built entirely from geometric primitives.
 * Uses @react-three/fiber + @react-three/drei. No external 3D assets.
 * @module components/three/StadiumCanvas
 */

import { useRef } from 'react';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// ─── Types ────────────────────────────────────────────────────────────────────

interface StadiumCanvasProps {
  targetCoords: [number, number, number];
}

// ─── Pitch ────────────────────────────────────────────────────────────────────

function Pitch() {
  return (
    <group>
      {/* Grass surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
        <planeGeometry args={[78, 52]} />
        <meshStandardMaterial color="#14532d" roughness={0.9} />
      </mesh>

      {/* Halfway line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.11, 0]}>
        <planeGeometry args={[0.35, 52]} />
        <meshStandardMaterial color="#ffffff" opacity={0.55} transparent />
      </mesh>

      {/* Centre circle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.11, 0]}>
        <ringGeometry args={[9, 9.4, 64]} />
        <meshStandardMaterial color="#ffffff" opacity={0.55} transparent />
      </mesh>

      {/* Penalty boxes — north & south */}
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          {/* Long side */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.11, side * 21]}>
            <planeGeometry args={[40.32, 0.35]} />
            <meshStandardMaterial color="#ffffff" opacity={0.55} transparent />
          </mesh>
          {/* Short sides */}
          {([-1, 1] as const).map((edge) => (
            <mesh
              key={edge}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[edge * 20.16, 0.11, side * 18.5]}
            >
              <planeGeometry args={[0.35, 5]} />
              <meshStandardMaterial color="#ffffff" opacity={0.55} transparent />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// ─── Goal ─────────────────────────────────────────────────────────────────────

function Goal({ zPos }: { zPos: number }) {
  return (
    <group position={[0, 0, zPos]}>
      {/* Left post */}
      <mesh position={[-3.66, 1.22, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 2.44, 8]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.85} roughness={0.15} />
      </mesh>
      {/* Right post */}
      <mesh position={[3.66, 1.22, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 2.44, 8]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.85} roughness={0.15} />
      </mesh>
      {/* Crossbar */}
      <mesh position={[0, 2.44, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 7.32, 8]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.85} roughness={0.15} />
      </mesh>
    </group>
  );
}

// ─── Stand (bleacher section) ─────────────────────────────────────────────────

interface StandProps {
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
  highlighted: boolean;
  depth?: number;
}

function Stand({ position, size, rotation = [0, 0, 0], highlighted, depth = 1 }: StandProps) {
  const baseColor = highlighted ? '#3730a3' : '#1e1b4b';
  const emissiveColor = highlighted ? '#4f46e5' : '#0a0918';
  const emissiveIntensity = highlighted ? 0.45 : 0.05;

  return (
    <group position={position} rotation={rotation}>
      {/* Main bleacher body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={baseColor}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          roughness={0.75}
          metalness={0.05}
        />
      </mesh>

      {/* Seat row strips — visual detail */}
      {depth > 0 &&
        Array.from({ length: 4 }, (_, i) => {
          const t = (i + 0.5) / 4;
          return (
            <mesh key={i} position={[0, size[1] * (t - 0.5), size[2] * 0.51]} castShadow={false}>
              <boxGeometry args={[size[0] - 0.5, size[1] * 0.04, 0.15]} />
              <meshStandardMaterial
                color={highlighted ? '#6366f1' : '#312e81'}
                emissive={highlighted ? '#818cf8' : '#1e1b4b'}
                emissiveIntensity={highlighted ? 0.6 : 0.2}
              />
            </mesh>
          );
        })}
    </group>
  );
}

// ─── Roof ─────────────────────────────────────────────────────────────────────

function Roof() {
  return (
    <>
      {/* Canopy ring */}
      <mesh position={[0, 32, 0]}>
        <cylinderGeometry args={[64, 60, 3, 48, 1, true]} />
        <meshStandardMaterial
          color="#334155"
          side={THREE.DoubleSide}
          metalness={0.65}
          roughness={0.35}
        />
      </mesh>
      {/* Inner canopy lip */}
      <mesh position={[0, 31, 0]}>
        <cylinderGeometry args={[60, 60, 0.8, 48, 1, true]} />
        <meshStandardMaterial
          color="#1e293b"
          side={THREE.DoubleSide}
          metalness={0.5}
          roughness={0.5}
        />
      </mesh>
      {/* Structural pylons — 16 around the perimeter */}
      {Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const rx = Math.sin(angle) * 58;
        const rz = Math.cos(angle) * 46;
        return (
          <mesh key={i} position={[rx, 16, rz]} castShadow>
            <cylinderGeometry args={[0.45, 0.55, 32, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
        );
      })}
      {/* Stadium floodlights — 4 corners */}
      {(
        [
          [-55, 40],
          [55, 40],
          [-55, -40],
          [55, -40],
        ] as [number, number][]
      ).map(([x, z], i) => (
        <group key={i} position={[x, 38, z]}>
          <mesh>
            <boxGeometry args={[2, 1, 4]} />
            <meshStandardMaterial color="#f8fafc" emissive="#fffbe6" emissiveIntensity={0.8} />
          </mesh>
          <pointLight color="#fffbe6" intensity={3} distance={80} decay={2} castShadow={false} />
        </group>
      ))}
    </>
  );
}

// ─── Highlight Marker ─────────────────────────────────────────────────────────

function HighlightMarker({ targetCoords }: { targetCoords: [number, number, number] }) {
  const sphereRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  // Smooth lerp position
  const current = useRef(new THREE.Vector3(...targetCoords));
  const target = useRef(new THREE.Vector3(...targetCoords));

  useFrame((_, delta) => {
    target.current.set(targetCoords[0], targetCoords[1] + 7, targetCoords[2]);
    current.current.lerp(target.current, Math.min(delta * 2.8, 1));

    const t = Date.now() * 0.003;
    const bounce = Math.sin(t) * 1.8;
    const pulse = 0.65 + Math.sin(t * 0.9) * 0.35;

    if (sphereRef.current) {
      sphereRef.current.position.set(
        current.current.x,
        current.current.y + bounce,
        current.current.z,
      );
      sphereRef.current.rotation.y += delta * 1.2;
      sphereRef.current.rotation.x += delta * 0.4;
    }

    if (ringRef.current) {
      ringRef.current.position.set(current.current.x, 0.3, current.current.z);
      ringRef.current.rotation.x = -Math.PI / 2;
      const scale = 1.2 + Math.sin(t * 0.7) * 0.3;
      ringRef.current.scale.setScalar(scale);
    }

    if (lightRef.current) {
      lightRef.current.position.set(
        current.current.x,
        current.current.y + bounce,
        current.current.z,
      );
      lightRef.current.intensity = 5 + Math.sin(t * 1.1) * 2;
    }

    if (matRef.current) {
      matRef.current.emissiveIntensity = pulse;
    }
  });

  return (
    <>
      {/* Pulsing point light */}
      <pointLight ref={lightRef} color="#f59e0b" intensity={5} distance={40} decay={2} />

      {/* Ground shadow ring */}
      <mesh ref={ringRef}>
        <ringGeometry args={[3.5, 5.5, 48]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={0.4}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Floating sphere */}
      <mesh ref={sphereRef} castShadow>
        <icosahedronGeometry args={[2.2, 1]} />
        <meshStandardMaterial
          ref={matRef}
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={0.8}
          roughness={0.05}
          metalness={0.4}
          transparent
          opacity={0.92}
        />
      </mesh>
    </>
  );
}

// ─── Full Stadium Scene ───────────────────────────────────────────────────────

function StadiumScene({ targetCoords }: { targetCoords: [number, number, number] }) {
  const [tx, , tz] = targetCoords;

  // Determine which zone(s) are active based on target coordinates
  const eastHighlighted = tx < -20;
  const westHighlighted = tx > 20;
  const northHighlighted = tz < -30;
  const southHighlighted = tz > 30;

  return (
    <>
      {/* Scene backdrop */}
      <color attach="background" args={['#06060f']} />
      <fog attach="fog" args={['#06060f', 100, 240]} />

      {/* Ambient fill — cool blue tint */}
      <ambientLight intensity={0.25} color="#8ba4ff" />

      {/* Key light — warm, casts shadows */}
      <directionalLight
        castShadow
        position={[50, 90, 50]}
        intensity={1.6}
        color="#fff8e7"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={220}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
      />

      {/* Ground plate */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} receiveShadow>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color="#0b0b14" roughness={1} />
      </mesh>

      {/* Concourse ring (lower bowl base) */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <cylinderGeometry args={[55, 57, 1, 48]} />
        <meshStandardMaterial color="#0f0f1e" roughness={0.9} />
      </mesh>

      {/* Pitch */}
      <Pitch />

      {/* Goals */}
      <Goal zPos={26.8} />
      <Goal zPos={-26.8} />

      {/* ── East Stand (Crowd zone — x < 0) */}
      <Stand position={[-49, 11, 0]} size={[10, 22, 64]} highlighted={eastHighlighted} />
      <Stand position={[-44, 5.5, 0]} size={[6, 11, 64]} highlighted={eastHighlighted} depth={0} />

      {/* ── West Stand (Accessibility zone — x > 0) */}
      <Stand position={[49, 11, 0]} size={[10, 22, 64]} highlighted={westHighlighted} />
      <Stand position={[44, 5.5, 0]} size={[6, 11, 64]} highlighted={westHighlighted} depth={0} />

      {/* ── North Stand (Sustainability zone — z < 0) */}
      <Stand position={[0, 11, -38]} size={[110, 22, 10]} highlighted={northHighlighted} />
      <Stand
        position={[0, 5.5, -33]}
        size={[110, 11, 6]}
        highlighted={northHighlighted}
        depth={0}
      />

      {/* ── South Stand (Navigation/Entrance — z > 0) */}
      <Stand position={[0, 11, 38]} size={[110, 22, 10]} highlighted={southHighlighted} />
      <Stand position={[0, 5.5, 33]} size={[110, 11, 6]} highlighted={southHighlighted} depth={0} />

      {/* ── Corners */}
      {(
        [
          {
            pos: [-45, 8, -34] as [number, number, number],
            h: northHighlighted || eastHighlighted,
          },
          { pos: [45, 8, -34] as [number, number, number], h: northHighlighted || westHighlighted },
          { pos: [-45, 8, 34] as [number, number, number], h: southHighlighted || eastHighlighted },
          { pos: [45, 8, 34] as [number, number, number], h: southHighlighted || westHighlighted },
        ] as const
      ).map(({ pos, h }, i) => (
        <Stand key={i} position={pos} size={[16, 16, 16]} highlighted={h} depth={0} />
      ))}

      {/* Roof + pylons + floodlights */}
      <Roof />

      {/* ── Highlight Marker */}
      <HighlightMarker targetCoords={targetCoords} />
    </>
  );
}

// ─── Canvas Wrapper ───────────────────────────────────────────────────────────

export function StadiumCanvas({ targetCoords }: StadiumCanvasProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 65, 105], fov: 42, near: 0.5, far: 500 }}
      aria-label="Interactive 3D stadium visualization"
      role="img"
      style={{ background: '#06060f' }}
    >
      <StadiumScene targetCoords={targetCoords} />
      <OrbitControls
        enablePan={false}
        enableZoom
        enableRotate
        maxPolarAngle={Math.PI / 2.15}
        minDistance={45}
        maxDistance={170}
        autoRotate={false}
        makeDefault
      />
    </Canvas>
  );
}
