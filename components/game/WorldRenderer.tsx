'use client';

import { useMemo } from 'react';
import { Environment, Text } from '@react-three/drei';
import { WorldObject, WorldState } from '@/lib/types';

function WorldPrimitive({ obj }: { obj: WorldObject }) {
  const geometry = useMemo(() => {
    switch (obj.type) {
      case 'box':
        return <boxGeometry args={[obj.size[0], obj.size[1], obj.size[2]]} />;
      case 'sphere':
        return <sphereGeometry args={[obj.size[0], 32, 32]} />;
      case 'cylinder':
        return <cylinderGeometry args={[obj.size[0], obj.size[2], obj.size[1], 32]} />;
      case 'cone':
        return <coneGeometry args={[obj.size[0], obj.size[1], 32]} />;
      case 'plane':
        return <planeGeometry args={[obj.size[0], obj.size[2]]} />;
      default:
        return <boxGeometry args={[1, 1, 1]} />;
    }
  }, [obj.type, obj.size]);

  return (
    <group>
      <mesh
        position={obj.position}
        rotation={obj.rotation || [0, 0, 0]}
        castShadow
        receiveShadow
      >
        {geometry}
        <meshStandardMaterial
          color={obj.color}
          emissive={obj.emissive || '#000000'}
          emissiveIntensity={obj.emissive ? 0.5 : 0}
          metalness={obj.metalness ?? 0.1}
          roughness={obj.roughness ?? 0.8}
        />
      </mesh>
      {obj.label && (
        <Text
          position={[obj.position[0], obj.position[1] + obj.size[1] / 2 + 0.5, obj.position[2]]}
          fontSize={0.3}
          color="#ffffff"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.02}
          outlineColor="#000000"
        >
          {obj.label}
        </Text>
      )}
    </group>
  );
}

interface WorldRendererProps {
  world: WorldState;
  showLabels?: boolean;
}

export default function WorldRenderer({ world, showLabels = true }: WorldRendererProps) {
  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={world.ambientLight} />
      <directionalLight
        position={[20, 30, 20]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={100}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
      />

      {/* Sky/Environment */}
      <Environment preset={world.skyPreset as 'sunset'} background />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color={world.groundColor} />
      </mesh>

      {/* World objects */}
      {world.objects.map((obj) => (
        <WorldPrimitive key={obj.id} obj={showLabels ? obj : { ...obj, label: undefined }} />
      ))}
    </>
  );
}
