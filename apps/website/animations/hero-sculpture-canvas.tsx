'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import type { SemanticColors } from '@studio/shared-types';
import { useMotionSettings } from '@/hooks/use-motion-settings';
import { useTheme } from '@/hooks/use-theme';

interface DragState {
  isDragging: boolean;
  startX: number;
  startY: number;
  rotX: number;
  rotY: number;
  velX: number;
  velY: number;
}

interface SculptureRigProps {
  palette: SemanticColors;
  speedMultiplier: number;
  pointerTarget: { current: { x: number; y: number } };
  dragRef: { current: DragState };
}

function createFibonacciSpherePositions(count: number, radius: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    positions[i * 3] = Math.cos(theta) * radial * radius;
    positions[i * 3 + 1] = y * radius;
    positions[i * 3 + 2] = Math.sin(theta) * radial * radius;
  }

  return positions;
}

function SculptureRig({ palette, speedMultiplier, pointerTarget, dragRef }: SculptureRigProps) {
  const rootRef = useRef<Group | null>(null);
  const monolithRef = useRef<Mesh | null>(null);
  const innerCoreRef = useRef<Mesh | null>(null);
  const cageRef = useRef<Mesh | null>(null);
  const ringPrimaryRef = useRef<Mesh | null>(null);
  const ringSecondaryRef = useRef<Mesh | null>(null);
  const satelliteRef = useRef<Mesh | null>(null);

  const latticePoints = useMemo(() => createFibonacciSpherePositions(120, 2.25), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05) * speedMultiplier;
    const root = rootRef.current;
    const drag = dragRef.current;

    if (root) {
      if (!drag.isDragging) {
        drag.rotX += drag.velX;
        drag.rotY += drag.velY;
        drag.velX *= 0.94;
        drag.velY *= 0.94;

        const targetRotY = drag.rotY + pointerTarget.current.x * 0.38;
        const targetRotX = drag.rotX - pointerTarget.current.y * 0.28;
        root.rotation.y += (targetRotY - root.rotation.y) * 0.08;
        root.rotation.x += (targetRotX - root.rotation.x) * 0.08;
      } else {
        root.rotation.y = drag.rotY;
        root.rotation.x = drag.rotX;
      }
    }

    if (monolithRef.current) {
      monolithRef.current.rotation.y += dt * 0.24;
      monolithRef.current.rotation.x += dt * 0.12;
    }

    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y -= dt * 0.35;
      innerCoreRef.current.rotation.z += dt * 0.18;
    }

    if (cageRef.current) {
      cageRef.current.rotation.y -= dt * 0.14;
      cageRef.current.rotation.z += dt * 0.09;
    }

    if (ringPrimaryRef.current) {
      ringPrimaryRef.current.rotation.z += dt * 0.26;
    }

    if (ringSecondaryRef.current) {
      ringSecondaryRef.current.rotation.x -= dt * 0.2;
      ringSecondaryRef.current.rotation.y += dt * 0.14;
    }

    if (satelliteRef.current) {
      const time = state.clock.getElapsedTime() * 0.8;
      satelliteRef.current.position.x = Math.cos(time) * 1.88;
      satelliteRef.current.position.y = Math.sin(time) * 0.75;
      satelliteRef.current.position.z = Math.sin(time) * 1.88;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Faceted primary studio monolith */}
      <mesh ref={monolithRef}>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial
          color={palette.surfaceElevated}
          emissive={palette.accent}
          emissiveIntensity={0.22}
          roughness={0.24}
          metalness={0.78}
          flatShading
        />
      </mesh>

      {/* Kinetic glowing inner prism core */}
      <mesh ref={innerCoreRef}>
        <octahedronGeometry args={[0.56, 0]} />
        <meshStandardMaterial
          color={palette.accentSecondary}
          emissive={palette.accentSecondary}
          emissiveIntensity={0.65}
          roughness={0.15}
          metalness={0.4}
          wireframe
        />
      </mesh>

      {/* Outer architectural wireframe crystal cage */}
      <mesh ref={cageRef}>
        <dodecahedronGeometry args={[1.52, 0]} />
        <meshBasicMaterial color={palette.textSecondary} wireframe transparent opacity={0.28} />
      </mesh>

      {/* Primary accent orbital ring */}
      <mesh ref={ringPrimaryRef} rotation={[Math.PI / 2.6, 0.35, 0]}>
        <torusGeometry args={[1.88, 0.016, 16, 128]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.accent}
          emissiveIntensity={0.45}
          roughness={0.15}
          metalness={0.6}
        />
      </mesh>

      {/* Secondary orbital coral counter-ring */}
      <mesh ref={ringSecondaryRef} rotation={[-Math.PI / 3.4, -0.5, 0.4]}>
        <torusGeometry args={[2.14, 0.012, 12, 128]} />
        <meshStandardMaterial
          color={palette.accentSecondary}
          emissive={palette.accentSecondary}
          emissiveIntensity={0.35}
          roughness={0.25}
          metalness={0.5}
        />
      </mesh>

      {/* Orbiting satellite particle */}
      <mesh ref={satelliteRef}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color={palette.accent} />
      </mesh>

      {/* Precision coordinate cloud lattice */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[latticePoints, 3]} />
        </bufferGeometry>
        <pointsMaterial color={palette.textPrimary} size={0.032} transparent opacity={0.45} />
      </points>
    </group>
  );
}

export interface HeroSculptureCanvasProps {
  className?: string | undefined;
}

/**
 * Interactive React Three Fiber studio sculpture synced to semantic design tokens.
 * Supports full drag-to-orbit physics with natural inertial damping and pointer tracking.
 */
export default function HeroSculptureCanvas({ className }: HeroSculptureCanvasProps) {
  const { tokens, resolvedTheme } = useTheme();
  const motion = useMotionSettings();
  const palette = tokens.colors[resolvedTheme];

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const [isPointerDown, setIsPointerDown] = useState(false);

  const pointerTarget = useRef({ x: 0, y: 0 });
  const dragRef = useRef<DragState>({
    isDragging: false,
    startX: 0,
    startY: 0,
    rotX: 0,
    rotY: 0,
    velX: 0,
    velY: 0,
  });

  const speedMultiplier = motion.reducedMotion ? 0 : 1.0;

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.05 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerDown={(event) => {
        setIsPointerDown(true);
        dragRef.current.isDragging = true;
        dragRef.current.startX = event.clientX;
        dragRef.current.startY = event.clientY;
        dragRef.current.velX = 0;
        dragRef.current.velY = 0;
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
          return;
        }

        if (dragRef.current.isDragging) {
          const dx = event.clientX - dragRef.current.startX;
          const dy = event.clientY - dragRef.current.startY;
          dragRef.current.startX = event.clientX;
          dragRef.current.startY = event.clientY;

          const deltaY = dx * 0.009;
          const deltaX = dy * 0.009;
          dragRef.current.rotY += deltaY;
          dragRef.current.rotX += deltaX;
          dragRef.current.velY = deltaY;
          dragRef.current.velX = deltaX;
        } else {
          const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
          pointerTarget.current = {
            x: Math.max(-1, Math.min(1, nx)),
            y: Math.max(-1, Math.min(1, ny)),
          };
        }
      }}
      onPointerUp={(event) => {
        setIsPointerDown(false);
        dragRef.current.isDragging = false;
        event.currentTarget.releasePointerCapture?.(event.pointerId);
      }}
      onPointerLeave={() => {
        if (!dragRef.current.isDragging) {
          pointerTarget.current = { x: 0, y: 0 };
        }
      }}
      className={className}
      style={{ cursor: isPointerDown ? 'grabbing' : 'grab' }}
    >
      <Canvas
        dpr={[1, 1.75]}
        frameloop={inView ? 'always' : 'demand'}
        camera={{ position: [0, 0, 5.2], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={resolvedTheme === 'dark' ? 0.75 : 1.1} />
        <directionalLight position={[4, 6, 4]} intensity={1.5} color={palette.textPrimary} />
        <pointLight position={[-4, -3, 3]} intensity={1.4} color={palette.accent} />
        <pointLight position={[3, -4, 2]} intensity={0.8} color={palette.accentSecondary} />
        <SculptureRig
          palette={palette}
          speedMultiplier={speedMultiplier}
          pointerTarget={pointerTarget}
          dragRef={dragRef}
        />
      </Canvas>
    </div>
  );
}
