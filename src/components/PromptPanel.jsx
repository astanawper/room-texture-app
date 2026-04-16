import { useState, useEffect, useRef } from 'react'

const SUGGESTIONS = [
  'rough concrete with exposed aggregate',
  'white painted plaster with hairline cracks',
  'weathered red brick with mortar',
  'dark stone tile — slate texture',
  'oak wood panel — horizontal grain',
  'aged terracotta tile, terracotta color',
  'polished white marble with grey veins',
  'industrial corrugated metal, galvanized',
  'graffiti on grey concrete wall',
  'reclaimed wood planks, dark stain',
]

export function PromptPanel({
  selectedWall,
  isLocked,
  isGenerating,
  apiKey,
  onApiKey,
  onGenerate,
  onSave,
  onDeselect,
  wallMaterials,
  promptHistory,
  lastSavedAt,
  error,
}) {
  const [prompt, setPrompt]           = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [apiKeyInput, setApiKeyInput] = useState(apiKey || '')
  const [editKey, setEditKey]         = useState(!apiKey)
  const [saveFlash, setSaveFlash]     = useState(false)
  const inputRef = useRef(null)

  // Pre-fill prompt if this wall already has a texture
  useEffect(() => {
    if (selectedWall && wallMaterials[selectedWall.id]) {
      setPrompt(wallMaterials[selectedWall.id].prompt || '')
    } else if (selectedWall) {
      // leave current prompt
    }
  }, [selectedWall?.id])

  // Focus prompt when a wall is selected
  useEffect(() => {
    if (selectedWall && !isLocked && inputRef.current) {
      inputRef.current.focus()
    }
  }, [selectedWall?.id, isLocked])

  const handleGenerate = () => {
    if (!prompt.trim()) return
    onGenerate(prompt.trim())
  }

  const handleSave = () => {
    onSave()
    setSaveFlash(true)
    setTimeout(() => setSaveFlash(false), 1800)
  }

  const handleSaveApiKey = () => {
    onApiKey(apiKeyInput.trim())
    setEditKey(false)
  }

  const canGenerate = !!selectedWall && !!prompt.trim() && !!apiKey && !isGenerating

  const materialCount = Object.keys(wallMaterials).length
  const hasTexture    = selectedWall && wallMaterials[selectedWall.id]

  return (
    <div
      className="prompt-panel animate-slide-up"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 40,
        padding: '12px 20px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        opacity: isLocked ? 0.6 : 1,
        transition: 'opacity 0.2s',
        pointerEvents: isLocked ? 'none' : 'auto',
      }}
    >
      {/* ── Status bar ─────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          {selectedWall ? (
            <>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--orange)', boxShadow: '0 0 5px var(--orange)', flexShrink: 0 }} />
              <span style={{ fontSize: 10, color: 'var(--orange)', fontFamily: 'Space Mono', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                SELECTED: {selectedWall.name}
              </span>
              {hasTexture && (
                <span className="surface-badge badge-wall" style={{ flexShrink: 0 }}>TEXTURED</span>
              )}
              <button
                onClick={onDeselect}
                style={{ fontSize: 9, color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Space Mono', flexShrink: 0 }}
              >
                [clear]
              </button>
            </>
          ) : (
            <span style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'Space Mono', fontStyle: 'italic' }}>
              No wall selected — enter first-person (click) then press{' '}
              <span style={{ color: 'var(--text)', fontStyle: 'normal', fontWeight: 700 }}>E</span>{' '}
              to select a wall
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          {materialCount > 0 && (
            <span style={{ fontSize: 9, color: 'var(--muted)', fontFamily: 'Space Mono' }}>
              {materialCount} texture{materialCount > 1 ? 's' : ''} applied
            </span>
          )}
          {lastSavedAt && !saveFlash && (
            <span style={{ fontSize: 9, color: 'var(--muted)', fontFamily: 'Space Mono' }}>
              saved {new Date(lastSavedAt).toLocaleTimeString()}
            </span>
          )}
          {saveFlash && (
            <span style={{ fontSize: 9, color: 'var(--cyan)', fontFamily: 'Space Mono' }}>
              ✓ SAVED
            </span>
          )}

          {/* API key indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{
              width: 5, height: 5, borderRadius: '50%',
              background: apiKey ? 'var(--cyan)' : 'var(--muted)',
            }} />
            <span
              style={{ fontSize: 9, color: apiKey ? 'var(--cyan)' : 'var(--muted)', fontFamily: 'Space Mono', cursor: 'pointer' }}
              onClick={() => setEditKey(e => !e)}
            >
              {apiKey ? 'API KEY ✓' : 'NO API KEY'}
            </span>
          </div>
        </div>
      </div>

      {/* ── API key editor (shown if no key or user clicks) ──────── */}
      {editKey && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'Space Mono', whiteSpace: 'nowrap' }}>
            OPENAI KEY:
          </span>
          <input
            type="password"
            placeholder="sk-..."
            value={apiKeyInput}
            onChange={e => setApiKeyInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSaveApiKey()}
            className="prompt-input"
            style={{ flex: 1, padding: '5px 8px', borderRadius: 2, height: 30 }}
          />
          <button onClick={handleSaveApiKey} className="btn-primary" style={{ padding: '5px 12px', borderRadius: 2, height: 30 }}>
            SAVE
          </button>
          {apiKey && (
            <button onClick={() => setEditKey(false)} style={{ fontSize: 10, color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Space Mono' }}>
              cancel
            </button>
          )}
        </div>
      )}

      {/* ── Main prompt row ──────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        {/* Prompt input */}
        <div style={{ flex: 1, position: 'relative' }}>
          <textarea
            ref={inputRef}
            className="prompt-input"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                if (canGenerate) handleGenerate()
              }
            }}
            placeholder={
              selectedWall
                ? 'Describe the wall material… e.g. "dark concrete with subtle graffiti"'
                : 'Select a wall surface first, then describe the material…'
            }
            disabled={!selectedWall || isGenerating}
            rows={2}
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: 3,
              lineHeight: 1.5,
            }}
          />

          {/* Suggestion chip row */}
          {selectedWall && !isGenerating && (
            <div style={{ marginTop: 4, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {SUGGESTIONS.slice(0, 5).map(s => (
                <button
                  key={s}
                  onClick={() => setPrompt(s)}
                  style={{
                    fontSize: 9,
                    fontFamily: 'Space Mono',
                    background: 'var(--dim)',
                    border: '1px solid var(--border)',
                    color: 'var(--muted)',
                    padding: '2px 7px',
                    borderRadius: 2,
                    cursor: 'pointer',
                    transition: 'border-color 0.15s, color 0.15s',
                  }}
                  onMouseEnter={e => { e.target.style.borderColor = 'var(--orange)'; e.target.style.color = 'var(--text)' }}
                  onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--muted)' }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Buttons column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {/* Generate */}
          <button
            className="btn-primary"
            onClick={handleGenerate}
            disabled={!canGenerate}
            style={{
              padding: '0 20px',
              height: 38,
              borderRadius: 3,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              minWidth: 140,
              justifyContent: 'center',
            }}
          >
            {isGenerating ? (
              <>
                <Spinner />
                <span>GENERATING…</span>
              </>
            ) : (
              <>
                <span style={{ fontSize: 14 }}>✦</span>
                <span>APPLY TEXTURE</span>
              </>
            )}
          </button>

          {/* Save */}
          <button
            className="btn-secondary"
            onClick={handleSave}
            disabled={materialCount === 0}
            style={{ padding: '0 20px', height: 28, borderRadius: 3 }}
          >
            {saveFlash ? '✓ SAVED' : 'SAVE STATE'}
          </button>
        </div>
      </div>

      {/* ── Error display ────────────────────────────────────────── */}
      {error && (
        <div style={{
          fontSize: 10,
          color: '#ff4444',
          fontFamily: 'Space Mono',
          background: 'rgba(255,40,40,0.06)',
          border: '1px solid rgba(255,40,40,0.2)',
          padding: '6px 10px',
          borderRadius: 3,
        }}>
          ⚠ {error}
        </div>
      )}

      {/* ── Locked overlay hint ──────────────────────────────────── */}
      {isLocked && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}>
          <span style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'Space Mono', background: 'rgba(10,10,15,0.7)', padding: '4px 10px', borderRadius: 3 }}>
            PRESS ESC TO INTERACT WITH UI
          </span>
        </div>
      )}
    </div>
  )
}

function Spinner() {
  return (
    <div
      className="animate-spin-slow"
      style={{
        width: 12,
        height: 12,
        border: '2px solid rgba(10,10,15,0.3)',
        borderTopColor: 'rgba(10,10,15,0.9)',
        borderRadius: '50%',
      }}
    />
  )
}
