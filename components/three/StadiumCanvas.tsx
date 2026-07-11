'use client';

/**
 * StadiumCanvas — Procedural 3D stadium built entirely from geometric primitives.
 * Uses @react-three/fiber + @react-three/drei. No external 3D assets.
 * @module components/three/StadiumCanvas
 */

import { useEffect, useMemo, useRef } from 'react';

import { OrbitControls, Text } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

// ─── Pitch ────────────────────────────────────────────────────────────────────
function Pitch() {
  const Goal = ({
    position,
    rotation,
  }: {
    position: [number, number, number];
    rotation: [number, number, number];
  }) => (
    <group position={position} rotation={new THREE.Euler(...rotation)}>
      {/* Left post */}
      <mesh position={[-3.66, 1.22, -22.5]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 2.44]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* Right post */}
      <mesh position={[3.66, 1.22, -22.5]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 2.44]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* Crossbar */}
      <mesh position={[0, 2.44, -22.5]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 7.32]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );

  return (
    <group position={[0, 0.1, 0]}>
      {/* Grass surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[68, 105]} />
        <meshStandardMaterial color="#166534" roughness={0.8} />
      </mesh>

      {/* Center line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[68, 0.5]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>

      {/* Center circle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[9.15, 9.65, 64]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* Center dot */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.4, 32]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>

      <Goal position={[0, 0, 52.5]} rotation={[0, 0, 0]} />
      <Goal position={[0, 0, -52.5]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

// ─── Stands ───────────────────────────────────────────────────────────────────
function Stands() {
  const { seatTransforms } = useMemo(() => {
    const dummy = new THREE.Object3D();
    const transforms: THREE.Matrix4[] = [];

    const tiers = [
      { startRadius: 38, endRadius: 55, startY: 0, endY: 10, rows: 20 },
      { startRadius: 60, endRadius: 75, startY: 10, endY: 25, rows: 20 },
    ];

    tiers.forEach((tier) => {
      const radiusStep = (tier.endRadius - tier.startRadius) / tier.rows;
      const yStep = (tier.endY - tier.startY) / tier.rows;

      for (let row = 0; row < tier.rows; row++) {
        const currentRadius = tier.startRadius + row * radiusStep;
        const currentY = tier.startY + row * yStep;

        const circumference = 2 * Math.PI * currentRadius;
        const seatsInRow = Math.floor(circumference / 1.2);

        for (let s = 0; s < seatsInRow; s++) {
          const angle = (s / seatsInRow) * Math.PI * 2;

          // Gap for entrances/aisles
          const aisleWidth = 0.05;
          const distToAisle1 = Math.abs((angle % (Math.PI / 2)) - 0);
          const distToAisle2 = Math.abs((angle % (Math.PI / 2)) - Math.PI / 2);
          if (distToAisle1 < aisleWidth || distToAisle2 < aisleWidth) continue;

          const x = Math.cos(angle) * currentRadius;
          const z = Math.sin(angle) * currentRadius;

          const pitch = (tier.endY - tier.startY) / (tier.endRadius - tier.startRadius);
          const seatAngle = Math.atan(pitch);

          dummy.position.set(x, currentY + 0.5, z);
          dummy.rotation.set(0, -angle + Math.PI / 2, 0);
          dummy.rotateX(seatAngle);

          dummy.scale.set(0.6, 0.6, 0.6);
          dummy.updateMatrix();
          transforms.push(dummy.matrix.clone());
        }
      }
    });

    return { seatTransforms: transforms };
  }, []);

  const meshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (meshRef.current) {
      seatTransforms.forEach((matrix, i) => {
        meshRef.current!.setMatrixAt(i, matrix);
      });
      meshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [seatTransforms]);

  return (
    <group position={[0, 0, 0]}>
      {/* Lower Bowl Substructure */}
      <mesh position={[0, 5, 0]} receiveShadow>
        <cylinderGeometry args={[54, 38, 10, 64, 1, true]} />
        <meshStandardMaterial color="#1f2937" side={THREE.DoubleSide} roughness={0.9} />
      </mesh>

      {/* Mid Level Concourse */}
      <mesh position={[0, 10, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[54, 60, 64]} />
        <meshStandardMaterial color="#374151" side={THREE.DoubleSide} roughness={0.9} />
      </mesh>

      {/* Upper Bowl Substructure */}
      <mesh position={[0, 17.5, 0]} receiveShadow>
        <cylinderGeometry args={[74, 60, 15, 64, 1, true]} />
        <meshStandardMaterial color="#111827" side={THREE.DoubleSide} roughness={0.9} />
      </mesh>

      {/* Instanced Seats */}
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, seatTransforms.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.8} />
      </instancedMesh>
    </group>
  );
}

// ─── Exterior Wall ────────────────────────────────────────────────────────────
function ExteriorWall() {
  return (
    <group position={[0, 14, 0]}>
      {/* Main Solid Wall */}
      <mesh receiveShadow castShadow>
        <cylinderGeometry args={[77, 77, 28, 64, 1, true]} />
        <meshStandardMaterial color="#334155" side={THREE.DoubleSide} roughness={0.9} />
      </mesh>

      {/* Window Band 1 (Lower) */}
      <mesh position={[0, -5, 0]}>
        <cylinderGeometry args={[77.1, 77.1, 2, 64, 1, true]} />
        <meshStandardMaterial
          color="#0f172a"
          transparent
          opacity={0.8}
          metalness={0.8}
          roughness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Window Band 2 (Upper) */}
      <mesh position={[0, 5, 0]}>
        <cylinderGeometry args={[77.1, 77.1, 3, 64, 1, true]} />
        <meshStandardMaterial
          color="#0f172a"
          transparent
          opacity={0.8}
          metalness={0.8}
          roughness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

// ─── Roof & Pillars ───────────────────────────────────────────────────────────
function RoofAndPillars() {
  return (
    <group>
      {/* Roof Ring */}
      <mesh position={[0, 28, 0]} castShadow receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[50, 80, 64]} />
        <meshStandardMaterial
          color="#f8fafc"
          side={THREE.DoubleSide}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>

      {/* Inner Roof Lip */}
      <mesh position={[0, 27.5, 0]} castShadow>
        <cylinderGeometry args={[50, 50, 1, 64, 1, true]} />
        <meshStandardMaterial color="#e2e8f0" side={THREE.DoubleSide} />
      </mesh>

      {/* Outer Roof Lip */}
      <mesh position={[0, 27.5, 0]} castShadow>
        <cylinderGeometry args={[80, 80, 1, 64, 1, true]} />
        <meshStandardMaterial color="#e2e8f0" side={THREE.DoubleSide} />
      </mesh>

      {/* Pillars */}
      {Array.from({ length: 32 }).map((_, i) => {
        const angle = (i / 32) * Math.PI * 2;
        const radius = 78;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return (
          <mesh key={i} position={[x, 14, z]} castShadow>
            <cylinderGeometry args={[0.5, 0.5, 28, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.4} />
          </mesh>
        );
      })}
    </group>
  );
}

// ─── Zone Markers ──────────────────────────────────────────────────────────────
// These markers are the canonical ground-truth positions. The beacon and the AI
// must reference these exact coordinates — do NOT change them independently.
const ZONE_MARKERS = [
  { label: 'Gate A', position: [0, 5, 90] as [number, number, number], color: '#ef4444' },
  { label: 'Gate B (Crowd)', position: [90, 5, 0] as [number, number, number], color: '#f97316' },
  { label: 'Gate C (Metro)', position: [0, 5, -90] as [number, number, number], color: '#22c55e' },
  { label: 'Accessible', position: [-40, 16, -40] as [number, number, number], color: '#3b82f6' },
];

function Signboards() {
  const boards = [
    {
      text: 'GATE A',
      position: [0, 5, 85] as [number, number, number],
      rotation: [0, 0, 0] as [number, number, number],
      color: '#991b1b',
    },
    {
      text: 'GATE B',
      position: [85, 5, 0] as [number, number, number],
      rotation: [0, Math.PI / 2, 0] as [number, number, number],
      color: '#c2410c',
    },
    {
      text: 'GATE C',
      position: [0, 5, -85] as [number, number, number],
      rotation: [0, Math.PI, 0] as [number, number, number],
      color: '#166534',
    },
  ];

  return (
    <group>
      {boards.map((b, i) => (
        <group key={i} position={b.position} rotation={b.rotation}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[12, 4, 0.5]} />
            <meshStandardMaterial color={b.color} roughness={0.5} />
          </mesh>
          <Text
            position={[0, 0, 0.3]}
            fontSize={1.8}
            color="#ffffff"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.1}
            outlineColor="#000000"
          >
            {b.text}
          </Text>
        </group>
      ))}
    </group>
  );
}

function ZoneMarkers() {
  return (
    <group>
      {ZONE_MARKERS.map((zone) => (
        <group key={zone.label} position={zone.position}>
          {/* Solid anchor box */}
          <mesh castShadow>
            <boxGeometry args={[2.5, 2, 2.5]} />
            <meshStandardMaterial
              color={zone.color}
              emissive={zone.color}
              emissiveIntensity={0.6}
              roughness={0.3}
              metalness={0.4}
            />
          </mesh>
          {/* Glow halo */}
          <pointLight color={zone.color} intensity={3} distance={20} />
          {/* Label */}
          {zone.label === 'Accessible' && (
            <Text
              position={[0, 3, 0]}
              fontSize={1.2}
              color="#ffffff"
              anchorX="center"
              anchorY="bottom"
              outlineWidth={0.08}
              outlineColor="#000000"
            >
              {zone.label}
            </Text>
          )}
        </group>
      ))}
    </group>
  );
}

// ─── Lighting ─────────────────────────────────────────────────────────────────
function Lighting() {
  return (
    <>
      <ambientLight intensity={0.9} color="#e2e8f0" />

      {/* Stadium Floodlights near the roof */}
      <spotLight
        position={[45, 27, 45]}
        angle={0.8}
        penumbra={0.5}
        intensity={3}
        color="#ffffff"
        castShadow
      />
      <spotLight
        position={[-45, 27, 45]}
        angle={0.8}
        penumbra={0.5}
        intensity={3}
        color="#ffffff"
        castShadow
      />
      <spotLight
        position={[45, 27, -45]}
        angle={0.8}
        penumbra={0.5}
        intensity={3}
        color="#ffffff"
        castShadow
      />
      <spotLight
        position={[-45, 27, -45]}
        angle={0.8}
        penumbra={0.5}
        intensity={3}
        color="#ffffff"
        castShadow
      />

      <directionalLight
        position={[60, 100, 40]}
        intensity={1.2}
        color="#ffffff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-100}
        shadow-camera-right={100}
        shadow-camera-top={100}
        shadow-camera-bottom={-100}
        shadow-camera-far={250}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-60, 80, -40]} intensity={0.4} color="#94a3b8" />
    </>
  );
}

function CameraController({
  targetCoords,
  controlsRef,
}: {
  targetCoords: [number, number, number];
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const lastTarget = useRef<[number, number, number] | null>(null);
  const isTransitioning = useRef(false);

  // If targetCoords changed, initiate transition
  if (
    lastTarget.current === null ||
    lastTarget.current[0] !== targetCoords[0] ||
    lastTarget.current[1] !== targetCoords[1] ||
    lastTarget.current[2] !== targetCoords[2]
  ) {
    lastTarget.current = targetCoords;
    isTransitioning.current = true;
  }

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const targetVec = new THREE.Vector3(...targetCoords);
    const currentTarget = controls.target as THREE.Vector3;
    const distance = currentTarget.distanceTo(targetVec);

    if (isTransitioning.current) {
      if (distance > 0.1) {
        // Lerp target
        currentTarget.lerp(targetVec, delta * 3);

        // Lerp camera position to offset angle
        const desiredCamPos = new THREE.Vector3(
          targetCoords[0] + 40,
          targetCoords[1] + 30,
          targetCoords[2] + 40,
        );
        camera.position.lerp(desiredCamPos, delta * 3);

        controls.update();
      } else {
        // Close enough, snap and release control
        currentTarget.copy(targetVec);
        controls.update();
        isTransitioning.current = false;
      }
    }
  });

  return null;
}

// ─── Highlight Marker ─────────────────────────────────────────────────────────
function HighlightMarker({ targetCoords }: { targetCoords: [number, number, number] }) {
  const current = useRef(new THREE.Vector3(...targetCoords));
  const markerRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const target = new THREE.Vector3(...targetCoords);
    current.current.lerp(target, delta * 4);
    if (markerRef.current) {
      markerRef.current.position.copy(current.current);
    }

    // Smoothly pulsating scale and opacity for a high-contrast beacon
    if (meshRef.current) {
      const wave = (Math.sin(state.clock.elapsedTime * 4) + 1) / 2; // [0, 1]
      const pulse = 1 + wave * 0.5; // Scale from 1 to 1.5
      meshRef.current.scale.set(pulse, pulse, pulse);
      const material = meshRef.current.material as THREE.MeshStandardMaterial;
      material.opacity = 0.3 + wave * 0.5; // Fade from 0.3 to 0.8
    }
  });

  return (
    <group ref={markerRef}>
      {/* Beacon sphere sits exactly at the group origin — no Y offset */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshStandardMaterial
          color="#00ffff"
          emissive="#00ffff"
          emissiveIntensity={3}
          transparent
          opacity={0.85}
        />
      </mesh>
      <pointLight color="#00ffff" intensity={5} distance={30} />
    </group>
  );
}

interface StadiumCanvasProps {
  targetCoords: [number, number, number];
}

export function StadiumCanvas({ targetCoords }: StadiumCanvasProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);

  // Clamp coords to the outer perimeter / stands zone where markers live
  const clampedCoords: [number, number, number] = [
    Math.max(-95, Math.min(95, targetCoords[0])),
    Math.max(0.5, Math.min(25, targetCoords[1])),
    Math.max(-95, Math.min(95, targetCoords[2])),
  ];

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [130, 100, 130], fov: 50, near: 1, far: 1000 }}
      aria-label="Interactive 3D stadium visualization"
      role="img"
      style={{ background: '#0f172a' }}
    >
      <fog attach="fog" args={['#0f172a', 150, 500]} />
      <Lighting />
      <Pitch />
      <Stands />
      <ExteriorWall />
      <RoofAndPillars />
      <ZoneMarkers />
      <Signboards />

      {/* Camera Controller */}
      <CameraController targetCoords={clampedCoords} controlsRef={controlsRef} />

      {/* Target Marker */}
      <HighlightMarker targetCoords={clampedCoords} />

      {/* Ground plane outside stadium */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[500, 500]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        enablePan={false}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={60}
        maxDistance={350}
        makeDefault
      />
    </Canvas>
  );
}
