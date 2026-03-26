import { useRef, useState } from 'react'
import { useHeatmapTextures } from './hooks/useHeatmapTextures'
import { AnnDataScene } from './components/AnnDataSceneV3'
import { getTheme } from './utils/theme'
import type { AnnDataMetadata, LoadingState } from './types/anndata'

function DimensionSummary({ data, color }: { data: AnnDataMetadata; color: string }) {
  return (
    <span style={{ color, fontSize: '13px', fontFamily: 'monospace' }}>
      {data.fileName} — {data.dims.n_obs.toLocaleString()} obs × {data.dims.n_vars.toLocaleString()} vars
      {data.layerKeys.length > 0 && ` · ${data.layerKeys.length} layer${data.layerKeys.length > 1 ? 's' : ''}`}
      {data.obsmKeys.length > 0 && ` · ${data.obsmKeys.length} embedding${data.obsmKeys.length > 1 ? 's' : ''}`}
    </span>
  )
}

interface AppV3Props {
  darkMode: boolean
  onToggleDarkMode: () => void
  loadingState: LoadingState
  onFileOpen: (file: File) => void
  currentFile: File | null
}

export function AppV3({ darkMode, onToggleDarkMode, loadingState, onFileOpen, currentFile }: AppV3Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [opacity, setOpacity] = useState(0.95)
  const [heightScale, setHeightScale] = useState(0.26)
  const [nanTransparent, setNanTransparent] = useState(false)
  const t = getTheme(darkMode)

  const metadata = loadingState.status === 'loaded' ? loadingState.data : null
  const isLoading = loadingState.status === 'loading'

  const maxRowSamples = metadata ? Math.min(metadata.dims.n_obs, 2048) : 2048
  const { textures, status: heatmapStatus } = useHeatmapTextures(currentFile, metadata, nanTransparent, maxRowSamples)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header style={{
        padding: '8px 90px 8px 16px',
        borderBottom: `1px solid ${t.border}`,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: t.bg,
        color: t.text,
        flexShrink: 0,
      }}>
        <span style={{ fontWeight: 600, fontSize: '15px' }}>AnnData Viewer</span>

        <button
          disabled={isLoading}
          onClick={() => inputRef.current?.click()}
          style={{
            padding: '4px 12px',
            background: t.buttonBg,
            color: t.text,
            border: `1px solid ${t.buttonBorder}`,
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
            if (file) onFileOpen(file)
            e.target.value = ''
          }}
        />

        {loadingState.status === 'loading' && loadingState.progress && (
          <span style={{ color: t.textSecondary, fontSize: '13px' }}>{loadingState.progress}</span>
        )}

        {heatmapStatus === 'loading' && (
          <span style={{ color: t.textSecondary, fontSize: '13px' }}>Loading heatmap...</span>
        )}

        {loadingState.status === 'error' && (
          <span style={{ color: '#f87171', fontSize: '13px' }}>Error: {loadingState.message}</span>
        )}

        {metadata && <DimensionSummary data={metadata} color={t.textSecondary} />}

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: t.textSecondary }}>
          <input
            type="checkbox"
            checked={nanTransparent}
            onChange={(e) => setNanTransparent(e.target.checked)}
            style={{ accentColor: '#6aac35' }}
          />
          NaN transparent
        </label>

        <button
          onClick={onToggleDarkMode}
          style={{
            padding: '4px 12px',
            background: t.buttonBg,
            color: t.text,
            border: `1px solid ${t.buttonBorder}`,
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '13px',
            minWidth: '52px',
          }}
        >
          {darkMode ? 'Light' : 'Dark'}
        </button>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: t.textSecondary, marginLeft: 'auto' }}>
          Dim height
          <input
            type="range"
            min={0.02}
            max={0.5}
            step={0.01}
            value={heightScale}
            onChange={(e) => setHeightScale(parseFloat(e.target.value))}
            style={{ width: '80px', accentColor: '#6aac35' }}
          />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: t.textSecondary }}>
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
          darkMode={darkMode}
          heightScale={heightScale}
          stackDims={true}
        />
      </main>
    </div>
  )
}
