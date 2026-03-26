import { useRef, useState } from 'react'
import { useH5AD } from './hooks/useH5AD'
import { useHeatmapTextures } from './hooks/useHeatmapTextures'
import { AnnDataScene } from './components/AnnDataScene'
import type { AnnDataMetadata } from './types/anndata'

function DimensionSummary({ data }: { data: AnnDataMetadata }) {
  return (
    <span style={{ color: '#9ca3af', fontSize: '13px', fontFamily: 'monospace' }}>
      {data.fileName} — {data.dims.n_obs.toLocaleString()} obs × {data.dims.n_vars.toLocaleString()} vars
      {data.layerKeys.length > 0 && ` · ${data.layerKeys.length} layer${data.layerKeys.length > 1 ? 's' : ''}`}
      {data.obsmKeys.length > 0 && ` · ${data.obsmKeys.length} embedding${data.obsmKeys.length > 1 ? 's' : ''}`}
    </span>
  )
}

export function AppV2() {
  const { loadingState, loadFile } = useH5AD()
  const inputRef = useRef<HTMLInputElement>(null)
  const [opacity, setOpacity] = useState(0.95)
  const [currentFile, setCurrentFile] = useState<File | null>(null)
  const [nanTransparent, setNanTransparent] = useState(false)

  const metadata = loadingState.status === 'loaded' ? loadingState.data : null
  const isLoading = loadingState.status === 'loading'

  const { textures, status: heatmapStatus } = useHeatmapTextures(currentFile, metadata, nanTransparent)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header style={{
        padding: '8px 90px 8px 16px',
        borderBottom: '1px solid #2e303a',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: '#16171d',
        color: '#f3f4f6',
        flexShrink: 0,
      }}>
        <span style={{ fontWeight: 600, fontSize: '15px' }}>AnnData Viewer</span>

        <button
          disabled={isLoading}
          onClick={() => inputRef.current?.click()}
          style={{
            padding: '4px 12px',
            background: '#3b3d4a',
            color: '#f3f4f6',
            border: '1px solid #4b4d5a',
            borderRadius: '4px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            fontSize: '13px',
          }}
        >
          {isLoading ? 'Loading...' : 'Open .h5ad file'}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept=".h5ad"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) {
              setCurrentFile(file)
              loadFile(file)
            }
            e.target.value = ''
          }}
        />

        {loadingState.status === 'loading' && loadingState.progress && (
          <span style={{ color: '#9ca3af', fontSize: '13px' }}>{loadingState.progress}</span>
        )}

        {heatmapStatus === 'loading' && (
          <span style={{ color: '#9ca3af', fontSize: '13px' }}>Loading heatmap...</span>
        )}

        {loadingState.status === 'error' && (
          <span style={{ color: '#f87171', fontSize: '13px' }}>Error: {loadingState.message}</span>
        )}

        {metadata && <DimensionSummary data={metadata} />}

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#9ca3af' }}>
          <input
            type="checkbox"
            checked={nanTransparent}
            onChange={(e) => setNanTransparent(e.target.checked)}
            style={{ accentColor: '#6aac35' }}
          />
          NaN transparent
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#9ca3af', marginLeft: 'auto' }}>
          Opacity
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.01}
            value={opacity}
            onChange={(e) => setOpacity(parseFloat(e.target.value))}
            style={{ width: '80px', accentColor: '#6aac35' }}
          />
        </label>
      </header>

      <main style={{ flex: 1, position: 'relative' }}>
        <AnnDataScene
          metadata={metadata}
          opacity={opacity}
          heatmapTextures={textures}
          nanTransparent={nanTransparent}
        />
      </main>
    </div>
  )
}
