import { useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { CanvasTexture, NearestFilter } from 'three'
import { DataPanel } from './DataPanelV3'
import type { AnnDataMetadata, HeatmapTextureMap } from '../types/anndata'
import { paintHeatmapCanvas, generateDemoHeatmap } from '../utils/heatmap'
import { getTheme } from '../utils/theme'

const DEMO_METADATA: AnnDataMetadata = {
  dims: { n_obs: 2638, n_vars: 1838 },
  layerKeys: ['counts', 'normalized'],
  obsmKeys: ['X_pca', 'X_umap', 'X_tsne'],
  varmKeys: ['PCs'],
  obspKeys: [],
  varpKeys: [],
  obsmDims: { X_pca: 50, X_umap: 2, X_tsne: 2 },
  varmDims: { PCs: 50 },
  obsColKeys: ['cluster_mask', 'kmeans_polis'],
  varColKeys: ['zero_mask', 'content'],
  fileName: 'demo',
}

const MAX_DIM = 10

const MIN_ASPECT_RATIO = 10  // neither dimension can be more than 10x the other

// X axis = n_vars direction, Z axis = n_obs direction, Y = vertical
function computeScale(n_obs: number, n_vars: number) {
  const scale = MAX_DIM / Math.max(n_obs, n_vars)
  let w = n_vars * scale
  let d = n_obs * scale
  if (d / w > MIN_ASPECT_RATIO) w = d / MIN_ASPECT_RATIO
  if (w / d > MIN_ASPECT_RATIO) d = w / MIN_ASPECT_RATIO
  return { w, d }
}

const LAYER_COLORS = ['#4a9c2b', '#3d8a20', '#327815', '#27660a']
const OBS_COLOR = '#f5a623'
const VAR_COLOR = '#4a90d9'
const OBSM_COLOR = '#e8832a'
const VARM_COLOR = '#1a5276'
const X_COLOR = '#6aac35'

interface SceneContentProps {
  metadata: AnnDataMetadata
  opacity: number
  heatmapTextures?: HeatmapTextureMap | null
  nanTransparent?: boolean
  heightScale?: number
  stackDims?: boolean
}

function SceneContent({ metadata, opacity: opacityProp, heatmapTextures, nanTransparent = false, heightScale = 1, stackDims = false }: SceneContentProps) {
  const { dims, layerKeys, obsmKeys, varmKeys, obsmDims, varmDims, obsColKeys, varColKeys } = metadata
  const { w, d } = computeScale(dims.n_obs, dims.n_vars)
  const opacity = opacityProp

  const demoTextures = useMemo<HeatmapTextureMap | null>(() => {
    if (heatmapTextures !== null) return null  // undefined = v1 (no heatmap); real data = use it directly
    const DEMO_RES = 128
    const makeDemo = (seed: number) => {
      const tex = new CanvasTexture(
        paintHeatmapCanvas(generateDemoHeatmap(DEMO_RES, DEMO_RES, seed), DEMO_RES, DEMO_RES, nanTransparent)
      )
      tex.magFilter = NearestFilter
      tex.minFilter = NearestFilter
      tex.generateMipmaps = false
      return tex
    }
    return {
      X: makeDemo(42),
      layers: Object.fromEntries(layerKeys.map((k, i) => [k, makeDemo(43 + i)])),
    }
  }, [heatmapTextures, nanTransparent, layerKeys])

  const activeTextures = heatmapTextures ?? demoTextures
  const [hoveredMatrixKey, setHoveredMatrixKey] = useState<string | null>(null)
  const [hoveredStackKey, setHoveredStackKey] = useState<string | null>(null)
  const SLAB = 0.05  // thickness of flat panels
  const GAP = 0.4   // space between adjacent objects
  // z-offset where varm panels start (past all var column strips, each now GAP thick)
  const varmBaseZ = d / 2 + varColKeys.length * 2 * GAP + GAP * 1.5

  return (
    <>
      {/* X — flat on ground plane. X axis = n_vars, Z axis = n_obs */}
      <DataPanel
        label="X"
        position={[0, 0, 0]}
        size={[w, SLAB, d]}
        color={X_COLOR}
        opacity={hoveredMatrixKey && hoveredMatrixKey !== 'X' ? 0.05 : opacity}
        dimInfo={`${dims.n_obs} obs × ${dims.n_vars} vars`}
        heatmapTexture={activeTextures?.X}
        hideBox={nanTransparent}
        onHoverChange={(h) => setHoveredMatrixKey(h ? 'X' : null)}
        labelYOffset={0}
      />

      {/* layers — same footprint as X, stacked below with gap between each */}
      {layerKeys.map((key, i) => (
        <DataPanel
          key={key}
          label={`layers['${key}']`}
          position={[0, -(i + 1) * (SLAB + GAP), 0]}
          size={[w, SLAB, d]}
          color={LAYER_COLORS[i % LAYER_COLORS.length]}
          opacity={hoveredMatrixKey && hoveredMatrixKey !== key ? 0.05 : opacity}
          dimInfo={`${dims.n_obs} obs × ${dims.n_vars} vars`}
          heatmapTexture={activeTextures?.layers[key]}
          hideBox={nanTransparent}
          onHoverChange={(h) => setHoveredMatrixKey(h ? key : null)}
          labelYOffset={0}
        />
      ))}

      {/* obs columns — slabs to the right of X; width=GAP, height scales with slider, depth=d */}
      {obsColKeys.map((key, i) => {
        const h = GAP * heightScale
        return (
          <DataPanel
            key={key}
            label={key}
            position={[w / 2 + GAP + GAP / 2 + i * 2 * GAP, -h / 2, 0]}
            size={[GAP, h, d]}
            color={OBS_COLOR}
            opacity={opacity}
            dimInfo={`obs['${key}'] — ${dims.n_obs} obs`}
            labelRotationY={Math.PI / 2}
            labelAnchorX="left"
          />
        )
      })}

      {/* var columns — slabs behind X; width=w, height scales with slider, depth=GAP */}
      {varColKeys.map((key, i) => {
        const h = GAP * heightScale
        return (
          <DataPanel
            key={key}
            label={key}
            position={[0, -h / 2, -(d / 2 + GAP + GAP / 2 + i * 2 * GAP)]}
            size={[w, h, GAP]}
            color={VAR_COLOR}
            opacity={opacity}
            dimInfo={`var['${key}'] — ${dims.n_vars} vars`}
          />
        )
      })}

      {/* obsm — slabs to the left of X */}
      {obsmKeys.map((key, i) => {
        const k = obsmDims[key] ?? 1
        const x = -(w / 2 + GAP + GAP / 2 + i * (GAP + GAP))
        if (stackDims) {
          const h_strip = GAP * heightScale
          return Array.from({ length: k }, (_, dim) => (
            <DataPanel
              key={`${key}-${dim}`}
              label={dim === 0 ? key : ''}
              position={[x, -(dim * h_strip + h_strip / 2), 0]}
              size={[GAP, h_strip, d]}
              color={OBSM_COLOR}
              opacity={opacity}
              dimInfo={`obsm['${key}'] — ${dims.n_obs} obs × ${k} dims`}
              labelRotationY={Math.PI / 2}
              labelAnchorX="left"
              forceHovered={hoveredStackKey === key}
              onHoverChange={(h) => setHoveredStackKey(h ? key : null)}
            />
          ))
        }
        const h = k * GAP * heightScale
        return (
          <DataPanel
            key={key}
            label={key}
            position={[x, -h / 2, 0]}
            size={[GAP, h, d]}
            color={OBSM_COLOR}
            opacity={opacity}
            dimInfo={`obsm['${key}'] — ${dims.n_obs} obs × ${k} dims`}
            labelRotationY={Math.PI / 2}
            labelAnchorX="left"
          />
        )
      })}

      {/* varm — slabs behind var */}
      {varmKeys.map((key, i) => {
        const k = varmDims[key] ?? 1
        const z = -(varmBaseZ + i * 2 * GAP)
        if (stackDims) {
          const h_strip = GAP * heightScale
          return Array.from({ length: k }, (_, dim) => (
            <DataPanel
              key={`${key}-${dim}`}
              label={dim === 0 ? key : ''}
              position={[0, -(dim * h_strip + h_strip / 2), z]}
              size={[w, h_strip, GAP]}
              color={VARM_COLOR}
              opacity={opacity}
              dimInfo={`varm['${key}'] — ${dims.n_vars} vars × ${k} dims`}
              forceHovered={hoveredStackKey === key}
              onHoverChange={(h) => setHoveredStackKey(h ? key : null)}
            />
          ))
        }
        const h = k * GAP * heightScale
        return (
          <DataPanel
            key={key}
            label={key}
            position={[0, -h / 2, z]}
            size={[w, h, GAP]}
            color={VARM_COLOR}
            opacity={opacity}
            dimInfo={`varm['${key}'] — ${dims.n_vars} vars × ${k} dims`}
          />
        )
      })}

    </>
  )
}

interface AnnDataSceneProps {
  metadata: AnnDataMetadata | null
  opacity: number
  heatmapTextures?: HeatmapTextureMap | null
  nanTransparent?: boolean
  darkMode?: boolean
  heightScale?: number
  stackDims?: boolean
}

export function AnnDataScene({ metadata, opacity, heatmapTextures, nanTransparent, darkMode = true, heightScale = 1, stackDims = false }: AnnDataSceneProps) {
  const activeMetadata = metadata ?? DEMO_METADATA
  const t = getTheme(darkMode)

  return (
    <Canvas
      camera={{ position: [10, 14, 16], fov: 45 }}
      style={{ background: t.canvasBg }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={0.8} />
      <OrbitControls enableDamping dampingFactor={0.05} />
      <gridHelper args={[30, 30, t.gridPrimary, t.gridSecondary]} />
      <SceneContent
        metadata={activeMetadata}
        opacity={opacity}
        heatmapTextures={heatmapTextures}
        nanTransparent={nanTransparent}
        heightScale={heightScale}
        stackDims={stackDims}
      />
    </Canvas>
  )
}
