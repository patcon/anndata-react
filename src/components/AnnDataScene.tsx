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
  obsColCount: 5,
  varColCount: 3,
  fileName: 'demo',
}

const MAX_WIDTH = 8
const MAX_HEIGHT = 6

function computeScale(n_obs: number, n_vars: number) {
  const aspect = n_vars / n_obs
  let w = MAX_WIDTH
  let h = MAX_HEIGHT
  if (aspect > MAX_WIDTH / MAX_HEIGHT) {
    h = MAX_WIDTH / aspect
  } else {
    w = MAX_HEIGHT * aspect
  }
  return { w, h }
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
  const { dims, layerKeys, obsmKeys, varmKeys } = metadata
  const { w, h } = computeScale(dims.n_obs, dims.n_vars)
  const opacity = isDemo ? 0.5 : 0.85

  return (
    <>
      {/* X matrix — center */}
      <DataPanel
        label="X"
        position={[0, 0, 0]}
        size={[w, h, 0.25]}
        color={X_COLOR}
        opacity={opacity}
        dimInfo={`${dims.n_obs} obs × ${dims.n_vars} vars`}
      />

      {/* layers — stacked beneath X */}
      {layerKeys.map((key, i) => (
        <DataPanel
          key={key}
          label={`layers['${key}']`}
          position={[i * 0.18, -(h / 2 + 0.125 + 0.05 + i * 0.22), -i * 0.08]}
          size={[w, h, 0.15]}
          color={LAYER_COLORS[i % LAYER_COLORS.length]}
          opacity={opacity}
          dimInfo={`${dims.n_obs} obs × ${dims.n_vars} vars`}
        />
      ))}

      {/* obs — vertical slab to the right */}
      <DataPanel
        label="obs"
        position={[w / 2 + 0.7, 0, 0]}
        size={[1.2, h, 0.15]}
        color={OBS_COLOR}
        opacity={opacity}
        dimInfo={`${dims.n_obs} obs × ${metadata.obsColCount} cols`}
      />

      {/* var — horizontal slab above X */}
      <DataPanel
        label="var"
        position={[0, h / 2 + 0.5, 0]}
        size={[w, 0.8, 0.15]}
        color={VAR_COLOR}
        opacity={opacity}
        dimInfo={`${dims.n_vars} vars × ${metadata.varColCount} cols`}
      />

      {/* obsm — stacked panels to the left, perpendicular */}
      {obsmKeys.map((key, i) => (
        <DataPanel
          key={key}
          label={key}
          position={[-(w / 2 + 0.2 + i * 0.35), 0, 0]}
          size={[0.15, h, 0.8]}
          color={OBSM_COLOR}
          opacity={opacity}
          dimInfo={`obsm['${key}'] — ${dims.n_obs} obs`}
        />
      ))}

      {/* varm — stacked panels above var */}
      {varmKeys.map((key, i) => (
        <DataPanel
          key={key}
          label={key}
          position={[0, h / 2 + 1.1 + i * 0.35, 0]}
          size={[w, 0.15, 0.5]}
          color={VARM_COLOR}
          opacity={opacity}
          dimInfo={`varm['${key}'] — ${dims.n_vars} vars`}
        />
      ))}

      {isDemo && (
        <Html position={[0, -h / 2 - 1.5, 0]} center>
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
      camera={{ position: [8, 6, 12], fov: 45 }}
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
