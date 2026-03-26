import { useState } from 'react'
import { useH5AD } from './hooks/useH5AD'
import { AppV1 } from './AppV1'
import { AppV2 } from './AppV2'
import { AppV3 } from './AppV3'

function App() {
  const [version, setVersion] = useState<'v1' | 'v2' | 'v3'>('v3')
  const [darkMode, setDarkMode] = useState(true)
  const { loadingState, loadFile } = useH5AD()
  const [currentFile, setCurrentFile] = useState<File | null>(null)

  function handleFileOpen(file: File) {
    setCurrentFile(file)
    loadFile(file)
  }

  const toggleDark = () => setDarkMode(d => !d)
  const sharedFileProps = { loadingState, onFileOpen: handleFileOpen }

  return (
    <>
      <div style={{
        position: 'fixed',
        top: 10,
        right: 16,
        zIndex: 200,
        display: 'flex',
        gap: '4px',
      }}>
        {(['v1', 'v2', 'v3'] as const).map(v => (
          <button
            key={v}
            onClick={() => setVersion(v)}
            style={{
              padding: '3px 10px',
              fontSize: '12px',
              background: version === v ? '#6aac35' : '#3b3d4a',
              color: '#f3f4f6',
              border: '1px solid #4b4d5a',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: version === v ? 600 : 400,
            }}
          >
            {v}
          </button>
        ))}
      </div>

      {/* All three versions stay mounted — visibility toggled so state persists */}
      <div style={{ position: 'fixed', inset: 0, visibility: version === 'v1' ? 'visible' : 'hidden', pointerEvents: version === 'v1' ? 'auto' : 'none' }}>
        <AppV1 {...sharedFileProps} darkMode={darkMode} onToggleDarkMode={toggleDark} />
      </div>
      <div style={{ position: 'fixed', inset: 0, visibility: version === 'v2' ? 'visible' : 'hidden', pointerEvents: version === 'v2' ? 'auto' : 'none' }}>
        <AppV2 {...sharedFileProps} currentFile={currentFile} darkMode={darkMode} onToggleDarkMode={toggleDark} />
      </div>
      <div style={{ position: 'fixed', inset: 0, visibility: version === 'v3' ? 'visible' : 'hidden', pointerEvents: version === 'v3' ? 'auto' : 'none' }}>
        <AppV3 {...sharedFileProps} currentFile={currentFile} darkMode={darkMode} onToggleDarkMode={toggleDark} />
      </div>
    </>
  )
}

export default App
