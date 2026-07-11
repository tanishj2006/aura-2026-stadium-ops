'use client';

/**
 * StadiumCanvas — Procedural 3D stadium built entirely from geometric primitives.
 * Uses @react-three/fiber + @react-three/drei. No external 3D assets.
 * @module components/three/StadiumCanvas
 */

import { useEffect, useMemo, useRef } from 'react';

import { OrbitControls, Text, Line } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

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

// ─── Gate Indicators ──────────────────────────────────────────────────────────
function GateIndicators() {
  const gates = [
    { id: 'A', position: [0, 8, 77.5], rotation: [0, 0, 0], color: '#ef4444' }, // South
    { id: 'B', position: [-77.5, 8, 0], rotation: [0, -Math.PI / 2, 0], color: '#3b82f6' }, // West
    { id: 'C', position: [77.5, 8, 0], rotation: [0, Math.PI / 2, 0], color: '#10b981' }, // East
  ];

  return (
    <group>
      {gates.map((gate) => (
        <group
          key={gate.id}
          position={new THREE.Vector3(...gate.position)}
          rotation={new THREE.Euler(...gate.rotation)}
        >
          {/* Wall-integrated sign base */}
          <mesh castShadow>
            <boxGeometry args={[8, 6, 2]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          {/* Glowing panel */}
          <mesh position={[0, 0, 1.1]}>
            <boxGeometry args={[6, 4, 0.2]} />
            <meshStandardMaterial
              color={gate.color}
              emissive={gate.color}
              emissiveIntensity={0.8}
            />
          </mesh>

          <pointLight color={gate.color} intensity={2} distance={40} position={[0, 0, 3]} />

          <Text
            position={[0, 0, 1.3]}
            fontSize={2.5}
            color="#ffffff"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.1}
            outlineColor="#000000"
          >
            Gate {gate.id}
          </Text>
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

// ─── Camera Controller ────────────────────────────────────────────────────────
function CameraController({ targetCoords }: { targetCoords: [number, number, number] }) {
  const { controls } = useThree();
  useFrame((_, delta) => {
    if (controls) {
      const orbitControls = controls as unknown as {
        target: THREE.Vector3;
        update: () => void;
      };
      orbitControls.target.lerp(new THREE.Vector3(...targetCoords), delta * 3);
      orbitControls.update();
    }
  });
  return null;
}

// ─── Highlight Marker ─────────────────────────────────────────────────────────
function HighlightMarker({ targetCoords }: { targetCoords: [number, number, number] }) {
  const current = useRef(new THREE.Vector3(...targetCoords));
  const markerRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const lineRef = useRef<THREE.Line | null>(null);

  useFrame((state, delta) => {
    const target = new THREE.Vector3(...targetCoords);
    current.current.lerp(target, delta * 4);
    if (markerRef.current) {
      markerRef.current.position.copy(current.current);
    }

    // Pulsate scale and opacity
    if (meshRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 6) * 0.25;
      meshRef.current.scale.set(pulse, pulse, pulse);
      const material = meshRef.current.material as THREE.MeshStandardMaterial;
      material.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 6) * 0.5;
    }

    if (lineRef.current?.material) {
      const material = lineRef.current.material as unknown as { dashOffset: number };
      material.dashOffset -= delta * 5;
    }
  });

  return (
    <>
      <group ref={markerRef}>
        <mesh ref={meshRef} position={[0, 4, 0]}>
          <sphereGeometry args={[2, 32, 32]} />
          <meshStandardMaterial
            color="#00ffff"
            emissive="#00ffff"
            emissiveIntensity={2}
            transparent
            opacity={0.8}
          />
        </mesh>
        <pointLight color="#00ffff" intensity={3} distance={40} />
      </group>

      {/* Path Line */}
      <Line
        // @ts-expect-error - lineRef is THREE.Line | null but ref expects Line2 | LineSegments2 | null
        ref={lineRef}
        points={[[0, 0, 0], targetCoords]}
        color="#00ffff"
        lineWidth={3}
        dashed={true}
        dashScale={1}
        dashSize={2}
        dashOffset={0}
      />
    </>
  );
}

// ─── Canvas Wrapper ───────────────────────────────────────────────────────────
interface StadiumCanvasProps {
  targetCoords: [number, number, number];
}

export function StadiumCanvas({ targetCoords }: StadiumCanvasProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [110, 90, 110], fov: 45, near: 1, far: 1000 }}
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
      <GateIndicators />

      {/* Camera Controller */}
      <CameraController targetCoords={targetCoords} />

      {/* Target Marker */}
      <HighlightMarker targetCoords={targetCoords} />

      {/* Ground plane outside stadium */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[500, 500]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>

      <OrbitControls
        enablePan={false}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={60}
        maxDistance={350}
        makeDefault
      />
    </Canvas>
  );
}
