import { Canvas } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import { DataPanel } from './DataPanel'
import type { AnnDataMetadata } from '../types/anndata'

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

// X axis = n_vars direction, Z axis = n_obs direction, Y = vertical
function computeScale(n_obs: number, n_vars: number) {
  const scale = MAX_DIM / Math.max(n_obs, n_vars)
  return { w: n_vars * scale, d: n_obs * scale }
}

const LAYER_COLORS = ['#4a9c2b', '#3d8a20', '#327815', '#27660a']
const OBS_COLOR = '#f5a623'
const VAR_COLOR = '#4a90d9'
const OBSM_COLOR = '#e8832a'
const VARM_COLOR = '#1a5276'
const X_COLOR = '#6aac35'

interface SceneContentProps {
  metadata: AnnDataMetadata
  isDemo: boolean
}

function SceneContent({ metadata, isDemo }: SceneContentProps) {
  const { dims, layerKeys, obsmKeys, varmKeys, obsmDims, varmDims, obsColKeys, varColKeys } = metadata
  const { w, d } = computeScale(dims.n_obs, dims.n_vars)
  const opacity = isDemo ? 0.5 : 0.85
  const SLAB = 0.05  // thickness of flat panels
  const GAP = 0.4   // space between adjacent objects
  // z-offset where varm panels start (past all var column strips)
  const varmBaseZ = d / 2 + varColKeys.length * (1 + GAP) + GAP + 0.5

  return (
    <>
      {/* X — flat on ground plane. X axis = n_vars, Z axis = n_obs */}
      <DataPanel
        label="X"
        position={[0, 0, 0]}
        size={[w, SLAB, d]}
        color={X_COLOR}
        opacity={opacity}
        dimInfo={`${dims.n_obs} obs × ${dims.n_vars} vars`}
      />

      {/* layers — same footprint as X, stacked below with gap between each */}
      {layerKeys.map((key, i) => (
        <DataPanel
          key={key}
          label={`layers['${key}']`}
          position={[0, -(i + 1) * (SLAB + GAP), 0]}
          size={[w, SLAB, d]}
          color={LAYER_COLORS[i % LAYER_COLORS.length]}
          opacity={opacity}
          dimInfo={`${dims.n_obs} obs × ${dims.n_vars} vars`}
        />
      ))}

      {/* obs columns — labeled strips to the right of X, one per key */}
      {obsColKeys.map((key, i) => (
        <DataPanel
          key={key}
          label={key}
          position={[w / 2 + GAP + 0.5 + i * (1 + GAP), 0, 0]}
          size={[1, SLAB, d]}
          color={OBS_COLOR}
          opacity={opacity}
          dimInfo={`obs['${key}'] — ${dims.n_obs} obs`}
          labelRotationY={Math.PI / 2}
          labelAnchorX="left"
        />
      ))}

      {/* var columns — labeled strips behind X, one per key */}
      {varColKeys.map((key, i) => (
        <DataPanel
          key={key}
          label={key}
          position={[0, 0, -(d / 2 + GAP + 0.5 + i * (1 + GAP))]}
          size={[w, SLAB, 1]}
          color={VAR_COLOR}
          opacity={opacity}
          dimInfo={`var['${key}'] — ${dims.n_vars} vars`}
        />
      ))}

      {/* obsm — 3D blocks to the left of X; each panel 1-wide with gap between */}
      {obsmKeys.map((key, i) => {
        const k = obsmDims[key] ?? 1
        return (
          <DataPanel
            key={key}
            label={key}
            position={[-(w / 2 + GAP + 0.5 + i * (1 + GAP)), -k / 2, 0]}
            size={[1, k, d]}
            color={OBSM_COLOR}
            opacity={opacity}
            dimInfo={`obsm['${key}'] — ${dims.n_obs} obs × ${k} dims`}
            labelRotationY={Math.PI / 2}
            labelAnchorX="left"
          />
        )
      })}

      {/* varm — 3D blocks behind var; each panel 1-deep with gap between */}
      {varmKeys.map((key, i) => {
        const k = varmDims[key] ?? 1
        return (
          <DataPanel
            key={key}
            label={key}
            position={[0, -k / 2, -(varmBaseZ + i * (1 + GAP))]}
            size={[w, k, 1]}
            color={VARM_COLOR}
            opacity={opacity}
            dimInfo={`varm['${key}'] — ${dims.n_vars} vars × ${k} dims`}
          />
        )
      })}

      {isDemo && (
        <Html position={[0, 0.5, d / 2 + 1]} center>
          <div style={{
            color: 'rgba(255,255,255,0.5)',
            fontSize: '13px',
            fontFamily: 'system-ui, sans-serif',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}>
            Demo — upload a .h5ad file to visualize real data
          </div>
        </Html>
      )}
    </>
  )
}

interface AnnDataSceneProps {
  metadata: AnnDataMetadata | null
}

export function AnnDataScene({ metadata }: AnnDataSceneProps) {
  const activeMetadata = metadata ?? DEMO_METADATA
  const isDemo = metadata === null

  return (
    <Canvas
      camera={{ position: [10, 14, 16], fov: 45 }}
      style={{ background: '#16171d' }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={0.8} />
      <OrbitControls enableDamping dampingFactor={0.05} />
      <gridHelper args={[30, 30, '#2e303a', '#232530']} />
      <SceneContent metadata={activeMetadata} isDemo={isDemo} />
    </Canvas>
  )
}
