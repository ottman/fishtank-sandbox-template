'use client';

import { ThirdPersonControls } from '@/lib/components/ThirdPersonControls';

interface PlayerProps {
  enabled?: boolean;
}

export default function Player({ enabled = true }: PlayerProps) {
  return (
    <ThirdPersonControls
      speed={5}
      position={[0, 1, 10]}
      cameraDistance={6}
      cameraHeight={3}
      enabled={enabled}
    >
      {/* Player capsule */}
      <mesh castShadow>
        <capsuleGeometry args={[0.3, 0.8, 8, 16]} />
        <meshStandardMaterial color="#4488ff" />
      </mesh>
    </ThirdPersonControls>
  );
}
