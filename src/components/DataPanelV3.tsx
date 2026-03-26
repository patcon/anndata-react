import { useState, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text, Html, RoundedBox } from '@react-three/drei'
import type { Mesh, CanvasTexture } from 'three'
import { Color, Vector3, DoubleSide } from 'three'

const _worldPos = new Vector3()
const _toCamera = new Vector3()

interface DataPanelProps {
  label: string
  position: [number, number, number]
  size: [number, number, number]
  color: string
  opacity?: number
  dimInfo?: string
  labelRotationY?: number
  labelAnchorX?: 'left' | 'center' | 'right'
  heatmapTexture?: CanvasTexture | null
  hideBox?: boolean
  onHoverChange?: (hovered: boolean) => void
  labelYOffset?: number
  forceHovered?: boolean
}

export function DataPanel({ label, position, size, color, opacity = 0.85, dimInfo, labelRotationY = 0, labelAnchorX = 'center', heatmapTexture, hideBox = false, onHoverChange, labelYOffset = 0.25, forceHovered = false }: DataPanelProps) {
  const [hovered, setHovered] = useState(false)

  function handleOver(e: { stopPropagation: () => void }) {
    e.stopPropagation()
    setHovered(true)
    onHoverChange?.(true)
  }
  function handleOut() {
    setHovered(false)
    onHoverChange?.(false)
  }
  const meshRef = useRef<Mesh>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const textRef = useRef<any>(null)

  const baseColor = new Color(color)
  const emissiveColor = (hovered || forceHovered) ? baseColor.clone().multiplyScalar(0.3) : new Color(0, 0, 0)

  // Labels fade less aggressively than meshes — floor at 0.2 opacity so they stay faintly visible
  const labelOpacity = Math.max(0.2, opacity)

  const flippedAnchor = { left: 'right', center: 'center', right: 'left' } as const

  const radius = Math.min(size[0], size[1], size[2]) * 0.3

  useFrame(({ camera }) => {
    const t = textRef.current
    if (!t) return
    t.getWorldPosition(_worldPos)
    _toCamera.subVectors(camera.position, _worldPos)
    const dot = _toCamera.x * Math.sin(labelRotationY) + _toCamera.z * Math.cos(labelRotationY)
    const flipped = dot < 0
    t.rotation.y = flipped ? labelRotationY + Math.PI : labelRotationY
    t.anchorX = flipped ? flippedAnchor[labelAnchorX] : labelAnchorX
  })

  return (
    <group position={position}>
      <RoundedBox
        ref={meshRef}
        args={[size[0], size[1], size[2]]}
        radius={radius}
        smoothness={4}
        visible={!hideBox}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          emissive={emissiveColor}
        />
      </RoundedBox>

      {heatmapTexture && (
        <mesh
          position={[0, size[1] / 2 + 0.001, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerOver={handleOver}
          onPointerOut={handleOut}
        >
          <planeGeometry args={[size[0], size[2]]} />
          <meshBasicMaterial map={heatmapTexture} transparent opacity={opacity} alphaTest={0.01} side={DoubleSide} />
        </mesh>
      )}

      <Text
        ref={textRef}
        position={[0, size[1] / 2 + labelYOffset, size[2] / 2 + 0.05]}
        fontSize={0.3}
        color="white"
        fillOpacity={labelOpacity}
        anchorX={labelAnchorX}
        anchorY="bottom"
        outlineWidth={0.02}
        outlineColor="black"
        outlineOpacity={labelOpacity}
      >
        {label}
      </Text>

      {hovered && dimInfo && (
        <Html
          position={[0, size[1] / 2 - 2, size[2] / 2]}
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
