import { useState } from 'react'
import { AppV1 } from './AppV1'
import { AppV2 } from './AppV2'
import { AppV3 } from './AppV3'

function App() {
  const [version, setVersion] = useState<'v1' | 'v2' | 'v3'>('v2')
  const [darkMode, setDarkMode] = useState(true)

  return (
    <>
      <div style={{
        position: 'fixed',
        top: 10,
        right: 16,
        zIndex: 100,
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
      {version === 'v1'
        ? <AppV1 darkMode={darkMode} onToggleDarkMode={() => setDarkMode(d => !d)} />
        : version === 'v3'
        ? <AppV3 darkMode={darkMode} onToggleDarkMode={() => setDarkMode(d => !d)} />
        : <AppV2 darkMode={darkMode} onToggleDarkMode={() => setDarkMode(d => !d)} />}
    </>
  )
}

export default App
