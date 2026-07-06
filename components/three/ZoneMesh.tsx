'use client';

/**
 * ZoneMesh — 3D stadium zone representation
 * @module components/three/ZoneMesh
 */

import { useRef, useState } from 'react';

import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';

import { occupancyToColor } from '@/lib/utils';
import type { StadiumZone } from '@/types';

interface ZoneMeshProps {
  zone: StadiumZone;
  onSelect?: (zone: StadiumZone) => void;
}

/**
 * Renders a single stadium zone as a 3D box mesh.
 * Color encodes occupancy level. Pulses on high occupancy.
 */
export function ZoneMesh({ zone, onSelect }: ZoneMeshProps) {
  const meshRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const ratio = zone.currentOccupancy / zone.capacity;
  const color = occupancyToColor(ratio);
  const height = 2 + ratio * 8;

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    if (ratio > 0.9) {
      meshRef.current.position.y = Math.sin(Date.now() * 0.003) * 0.1;
    }
    meshRef.current.scale.setScalar(hovered ? 1 + delta * 0.5 : 1);
  });

  return (
    <group position={[zone.coordinates.x, height / 2, zone.coordinates.z]}>
      <mesh
        ref={meshRef}
        castShadow
        receiveShadow
        onClick={() => onSelect?.(zone)}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[20, height, 20]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered ? 0.4 : 0.1}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>
      <Text
        position={[0, height / 2 + 1.5, 0]}
        fontSize={1.8}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {zone.name}
      </Text>
    </group>
  );
}
