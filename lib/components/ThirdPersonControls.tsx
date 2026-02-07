'use client';

import { useRef, ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, Group } from 'three';
import { useKeyboard } from '../hooks/useKeyboard';

interface ThirdPersonControlsProps {
  speed?: number;
  position?: [number, number, number];
  cameraDistance?: number;
  cameraHeight?: number;
  enabled?: boolean;
  children?: ReactNode;
}

/**
 * Simple third-person controls without physics
 */
export function ThirdPersonControls({
  speed = 5,
  position = [0, 0, 0],
  cameraDistance = 5,
  cameraHeight = 2,
  enabled = true,
  children,
}: ThirdPersonControlsProps) {
  const meshRef = useRef<Group>(null);
  const { camera } = useThree();
  const { movement } = useKeyboard();

  const pos = useRef(new Vector3(...position));
  const cameraAngle = useRef(0);

  useFrame((_, delta) => {
    if (!enabled) return;

    // Camera orbit (Q/E keys)
    if (movement.left) cameraAngle.current += delta * 2;
    if (movement.right) cameraAngle.current -= delta * 2;

    // Movement relative to camera
    const forward = new Vector3(
      Math.sin(cameraAngle.current),
      0,
      Math.cos(cameraAngle.current)
    );

    const moveSpeed = speed * delta;
    const direction = new Vector3();

    if (movement.forward) direction.sub(forward);
    if (movement.backward) direction.add(forward);
    direction.normalize();

    if (direction.length() > 0) {
      pos.current.add(direction.multiplyScalar(moveSpeed));

      if (meshRef.current) {
        const targetRotation = Math.atan2(direction.x, direction.z);
        meshRef.current.rotation.y = targetRotation;
      }
    }

    if (meshRef.current) {
      meshRef.current.position.copy(pos.current);
    }

    const cameraX = pos.current.x + Math.sin(cameraAngle.current) * cameraDistance;
    const cameraZ = pos.current.z + Math.cos(cameraAngle.current) * cameraDistance;
    camera.position.lerp(new Vector3(cameraX, pos.current.y + cameraHeight, cameraZ), 0.1);
    camera.lookAt(pos.current.x, pos.current.y + 1, pos.current.z);
  });

  return (
    <group ref={meshRef} position={position}>
      {children}
    </group>
  );
}
