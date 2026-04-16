import { useState, useCallback, useRef } from 'react'

const ACCEPTED = ['glb', 'gltf', 'obj']

export function UploadScreen({ onFile, apiKey, onApiKey, initialError = '' }) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError]           = useState(initialError)
  const [apiInput, setApiInput]     = useState(apiKey || '')
  const [apiSaved, setApiSaved]     = useState(!!apiKey)
  const fileInputRef = useRef(null)

  const handleFile = useCallback((file) => {
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (!ACCEPTED.includes(ext)) {
      setError(`".${ext}" is not supported. Please upload a .glb, .gltf, or .obj file.`)
      return
    }
    setError('')
    onFile(file)
  }, [onFile])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFile(e.dataTransfer.files[0])
  }, [handleFile])

  const onDragOver  = (e) => { e.preventDefault(); setIsDragging(true) }
  const onDragLeave = ()  => setIsDragging(false)
  const onInputChange = (e) => handleFile(e.target.files[0])

  const saveApiKey = () => {
    onApiKey(apiInput.trim())
    setApiSaved(true)
    setTimeout(() => setApiSaved(false), 2000)
  }

  return (
    <div
      className="upload-bg"
      style={{
        position: 'fixed', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 0,
        padding: 24,
      }}
    >
      {/* ── Corner accents ────────────────────────────────────────────── */}
      {[
        { top: 0, left: 0, borderTop: '2px solid var(--orange)', borderLeft: '2px solid var(--orange)' },
        { top: 0, right: 0, borderTop: '2px solid var(--orange)', borderRight: '2px solid var(--orange)' },
        { bottom: 0, left: 0, borderBottom: '2px solid var(--orange)', borderLeft: '2px solid var(--orange)' },
        { bottom: 0, right: 0, borderBottom: '2px solid var(--orange)', borderRight: '2px solid var(--orange)' },
      ].map((s, i) => (
        <div key={i} style={{ position: 'fixed', width: 24, height: 24, ...s }} />
      ))}

      {/* ── Logo / header ─────────────────────────────────────────────── */}
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <div style={{ marginBottom: 12 }}>
          <span style={{
            display: 'inline-block',
            fontFamily: '"Barlow Condensed", sans-serif',
            fontWeight: 700,
            fontSize: 42,
            letterSpacing: '0.12em',
            color: 'var(--text)',
            lineHeight: 1,
          }}>
            ROOM<span style={{ color: 'var(--orange)' }}>SCAN</span>
          </span>
        </div>
        <p style={{
          fontFamily: 'Space Mono, monospace',
          fontSize: 11,
          color: 'var(--muted)',
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
        }}>
          AI-Powered Wall Texture Studio
        </p>
      </div>

      {/* ── Drop zone ─────────────────────────────────────────────────── */}
      <div
        className={`drop-zone${isDragging ? ' dragging' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => fileInputRef.current?.click()}
        style={{
          width: '100%',
          maxWidth: 480,
          padding: '48px 32px',
          borderRadius: 4,
          cursor: 'pointer',
          textAlign: 'center',
          userSelect: 'none',
          position: 'relative',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf,.obj"
          onChange={onInputChange}
          style={{ display: 'none' }}
        />

        {/* Icon */}
        <div style={{
          fontSize: 36,
          marginBottom: 16,
          opacity: isDragging ? 1 : 0.5,
          transition: 'opacity 0.2s',
          filter: isDragging ? 'drop-shadow(0 0 8px var(--orange))' : 'none',
        }}>
          🏗
        </div>

        <p style={{
          fontFamily: 'Space Mono, monospace',
          fontSize: 13,
          fontWeight: 700,
          color: isDragging ? 'var(--orange)' : 'var(--text)',
          marginBottom: 8,
          transition: 'color 0.15s',
        }}>
          {isDragging ? 'DROP TO LOAD' : 'DRAG & DROP 3D ROOM SCAN'}
        </p>
        <p style={{ fontFamily: 'Space Mono, monospace', fontSize: 10, color: 'var(--muted)', marginBottom: 20 }}>
          or click to browse files
        </p>

        {/* Format chips */}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          {ACCEPTED.map(ext => (
            <span
              key={ext}
              style={{
                fontFamily: 'Space Mono, monospace',
                fontSize: 10,
                fontWeight: 700,
                padding: '3px 10px',
                border: '1px solid var(--border)',
                color: 'var(--muted)',
                borderRadius: 2,
                letterSpacing: '0.1em',
              }}
            >
              .{ext.toUpperCase()}
            </span>
          ))}
        </div>
      </div>

      {/* ── Error ─────────────────────────────────────────────────────── */}
      {error && (
        <p style={{
          fontFamily: 'Space Mono, monospace',
          fontSize: 10,
          color: '#ff4444',
          marginTop: 12,
          maxWidth: 480,
          textAlign: 'center',
        }}>
          ⚠ {error}
        </p>
      )}

      {/* ── API key section ────────────────────────────────────────────── */}
      <div style={{ marginTop: 28, width: '100%', maxWidth: 480 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <div style={{
            width: 1, flex: 1,
            height: 1,
            background: 'var(--border)',
          }} />
          <span style={{
            fontFamily: 'Space Mono, monospace',
            fontSize: 9,
            color: 'var(--muted)',
            letterSpacing: '0.15em',
            whiteSpace: 'nowrap',
          }}>
            OPENAI API KEY (required for texture generation)
          </span>
          <div style={{ width: 1, flex: 1, height: 1, background: 'var(--border)' }} />
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="password"
            placeholder="sk-..."
            value={apiInput}
            onChange={e => { setApiInput(e.target.value); setApiSaved(false) }}
            onKeyDown={e => e.key === 'Enter' && saveApiKey()}
            className="prompt-input"
            style={{ flex: 1, padding: '8px 12px', borderRadius: 3, height: 38 }}
          />
          <button
            onClick={saveApiKey}
            className={apiSaved ? 'btn-secondary' : 'btn-primary'}
            style={{ padding: '0 16px', height: 38, borderRadius: 3, minWidth: 80 }}
          >
            {apiSaved ? '✓ SAVED' : 'SAVE'}
          </button>
        </div>
        <p style={{ fontFamily: 'Space Mono, monospace', fontSize: 9, color: 'var(--muted)', marginTop: 6 }}>
          Key stored in localStorage. Uses gpt-image-1 for texture generation.
        </p>
      </div>

      {/* ── Feature list ──────────────────────────────────────────────── */}
      <div style={{
        marginTop: 32,
        display: 'flex',
        gap: 24,
        flexWrap: 'wrap',
        justifyContent: 'center',
        maxWidth: 520,
      }}>
        {[
          ['⬡', 'GLB / OBJ support'],
          ['◉', 'First-person view'],
          ['▣', 'Surface classification'],
          ['✦', 'AI texture generation'],
        ].map(([icon, label]) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--orange)', fontSize: 13 }}>{icon}</span>
            <span style={{ fontFamily: 'Space Mono', fontSize: 10, color: 'var(--text-dim)' }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}