import { useState, useRef } from 'react'
import { Text, Html } from '@react-three/drei'
import type { Mesh } from 'three'
import { Color } from 'three'

interface DataPanelProps {
  label: string
  position: [number, number, number]
  size: [number, number, number]
  color: string
  opacity?: number
  dimInfo?: string
  labelRotationY?: number
  labelAnchorX?: 'left' | 'center' | 'right'
}

export function DataPanel({ label, position, size, color, opacity = 0.85, dimInfo, labelRotationY = 0, labelAnchorX = 'center' }: DataPanelProps) {
  const [hovered, setHovered] = useState(false)
  const meshRef = useRef<Mesh>(null)

  const baseColor = new Color(color)
  const emissiveColor = hovered ? baseColor.clone().multiplyScalar(0.3) : new Color(0, 0, 0)

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true) }}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={emissiveColor}
        />
      </mesh>

      <Text
        position={[0, size[1] / 2 + 0.25, size[2] / 2 + 0.05]}
        rotation={[0, labelRotationY, 0]}
        fontSize={0.3}
        color="white"
        anchorX={labelAnchorX}
        anchorY="bottom"
        outlineWidth={0.02}
        outlineColor="black"
      >
        {label}
      </Text>

      {hovered && dimInfo && (
        <Html
          position={[0, size[1] / 2 + 0.6, size[2] / 2]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div style={{
            background: 'rgba(0,0,0,0.8)',
            color: 'white',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px',
            whiteSpace: 'nowrap',
            fontFamily: 'monospace',
          }}>
            {dimInfo}
          </div>
        </Html>
      )}
    </group>
  )
}
