import { useState, useRef, useCallback } from 'react'
import { UploadScreen }  from './components/UploadScreen'
import ThreeCanvas       from './components/ThreeCanvas'
import { Crosshair }     from './components/Crosshair'
import { HUD }           from './components/HUD'
import { PromptPanel }   from './components/PromptPanel'
import { generateTexture } from './utils/textureGen'
import {
  saveApiKey, loadApiKey,
  saveMaterials, loadMaterials,
  savePromptHistory, loadPromptHistory,
} from './utils/storage'

export default function App() {
  // ── App phase ───────────────────────────────────────────────────────────
  const [phase, setPhase] = useState('upload') // 'upload' | 'scene'

  // ── Model ────────────────────────────────────────────────────────────────
  const [modelFile, setModelFile]     = useState(null) // { name, data: ArrayBuffer }

  // ── API key ──────────────────────────────────────────────────────────────
  const [apiKey, setApiKey] = useState(() => loadApiKey())

  // ── Scene state ──────────────────────────────────────────────────────────
  const [isLocked,    setIsLocked]    = useState(false)
  const [selectedWall, setSelectedWall] = useState(null) // { id, name, type } | null
  const [surfaceInfo,  setSurfaceInfo]  = useState(null) // { meshCount, wallCount }

  // ── Texture / material state ─────────────────────────────────────────────
  const [wallMaterials, setWallMaterials] = useState(() => loadMaterials())
  const [isGenerating,  setIsGenerating]  = useState(false)
  const [error,         setError]         = useState('')

  // ── Prompt history ───────────────────────────────────────────────────────
  const [promptHistory, setPromptHistory] = useState(() => loadPromptHistory())

  // ── Save timestamp ───────────────────────────────────────────────────────
  const [lastSavedAt, setLastSavedAt] = useState(null)

  // ── Toast notification ───────────────────────────────────────────────────
  const [toast, setToast] = useState(null)

  // ── Three.js canvas ref ──────────────────────────────────────────────────
  const sceneRef = useRef(null)

  // ─── Helpers ──────────────────────────────────────────────────────────────

  const showToast = useCallback((msg, color = 'var(--cyan)') => {
    setToast({ msg, color })
    setTimeout(() => setToast(null), 3000)
  }, [])

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const handleFile = useCallback((file) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      setModelFile({ name: file.name, data: e.target.result })
      setPhase('scene')
      setWallMaterials({})
      setSelectedWall(null)
      setSurfaceInfo(null)
      setError('')
    }
    reader.onerror = () => setError('Failed to read file.')
    reader.readAsArrayBuffer(file)
  }, [])

  const handleApiKey = useCallback((key) => {
    setApiKey(key)
    saveApiKey(key)
  }, [])

  // Three.js callbacks
  const handleWallSelect = useCallback((id, name, type) => {
    setSelectedWall({ id, name, type })
    setError('')
  }, [])

  const handleWallDeselect = useCallback(() => {
    setSelectedWall(null)
  }, [])

  const handleLockChange = useCallback((locked) => {
    setIsLocked(locked)
  }, [])

  const handleClassified = useCallback((info) => {
    setSurfaceInfo(info)
    if (info.wallCount === 0) {
      showToast('No walls classified. All surfaces are selectable by face normal.', 'var(--orange)')
    } else {
      showToast(`Model loaded — ${info.wallCount} wall${info.wallCount > 1 ? 's' : ''} detected`, 'var(--cyan)')
    }
  }, [showToast])

  const handleModelLoaded = useCallback(({ wallCount, meshCount }) => {
    // onClassified fires from inside, toast is there
  }, [])

  const handleError = useCallback((msg) => {
    setError(msg)
    setIsGenerating(false)
  }, [])

  const handleGenerate = useCallback(async (prompt) => {
    if (!selectedWall || !apiKey) return

    setIsGenerating(true)
    setError('')

    try {
      const dataUrl = await generateTexture(apiKey, prompt)

      // Apply to Three.js scene
      sceneRef.current?.applyTexture(selectedWall.id, dataUrl)

      // Persist in state + localStorage
      const updated = {
        ...wallMaterials,
        [selectedWall.id]: {
          prompt,
          dataUrl,
          wallName: selectedWall.name,
          appliedAt: Date.now(),
        },
      }
      setWallMaterials(updated)
      saveMaterials(updated)

      // Update prompt history
      const newHistory = [...promptHistory, prompt].slice(-20)
      setPromptHistory(newHistory)
      savePromptHistory(newHistory)

      showToast('✦ Texture applied!', 'var(--orange)')
    } catch (err) {
      const msg = err?.message ?? String(err)
      setError(msg)
    } finally {
      setIsGenerating(false)
    }
  }, [selectedWall, apiKey, wallMaterials, promptHistory, showToast])

  const handleSave = useCallback(() => {
    const result = saveMaterials(wallMaterials)
    if (result.ok === false) {
      setError(result.error)
      return
    }
    const ts = new Date().toISOString()
    setLastSavedAt(ts)
    savePromptHistory(promptHistory)
    showToast('State saved to localStorage ✓')
  }, [wallMaterials, promptHistory, showToast])

  const handleDeselect = useCallback(() => {
    setSelectedWall(null)
  }, [])

  // ─── Render ────────────────────────────────────────────────────────────────

  if (phase === 'upload') {
    return (
      <UploadScreen
        onFile={handleFile}
        apiKey={apiKey}
        onApiKey={handleApiKey}
      />
    )
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0a0a0f' }}>
      {/* ── Full-screen Three.js canvas ──────────────────────────────── */}
      <ThreeCanvas
        ref={sceneRef}
        modelFile={modelFile}
        onWallSelect={handleWallSelect}
        onWallDeselect={handleWallDeselect}
        onLockChange={handleLockChange}
        onClassified={handleClassified}
        onModelLoaded={handleModelLoaded}
        onError={handleError}
      />

      {/* ── Crosshair (only when locked) ────────────────────────────── */}
      <Crosshair visible={isLocked} active={!!selectedWall} />

      {/* ── HUD overlays ────────────────────────────────────────────── */}
      <HUD
        isLocked={isLocked}
        surfaceInfo={surfaceInfo}
        selectedWall={selectedWall}
        wallMaterialCount={Object.keys(wallMaterials).length}
      />

      {/* ── Bottom prompt panel ─────────────────────────────────────── */}
      <PromptPanel
        selectedWall={selectedWall}
        isLocked={isLocked}
        isGenerating={isGenerating}
        apiKey={apiKey}
        onApiKey={handleApiKey}
        onGenerate={handleGenerate}
        onSave={handleSave}
        onDeselect={handleDeselect}
        wallMaterials={wallMaterials}
        promptHistory={promptHistory}
        lastSavedAt={lastSavedAt}
        error={error}
      />

      {/* ── Top center: model name + back button ────────────────────── */}
      <div style={{
        position: 'fixed',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 30,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}>
        <div className="hud-panel" style={{ padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{
            fontFamily: '"Barlow Condensed", sans-serif',
            fontWeight: 700,
            fontSize: 16,
            letterSpacing: '0.12em',
            color: 'var(--text)',
          }}>
            ROOM<span style={{ color: 'var(--orange)' }}>SCAN</span>
          </span>
          <span style={{
            width: 1, height: 14,
            background: 'var(--border)',
            display: 'inline-block',
          }} />
          <span style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'Space Mono', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {modelFile?.name}
          </span>
          <button
            onClick={() => { setPhase('upload'); setSelectedWall(null) }}
            style={{
              fontSize: 9,
              fontFamily: 'Space Mono',
              color: 'var(--muted)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              letterSpacing: '0.08em',
            }}
          >
            ← NEW FILE
          </button>
        </div>
      </div>

      {/* ── Toast notification ──────────────────────────────────────── */}
      {toast && (
        <div
          className="toast"
          style={{
            position: 'fixed',
            top: 60,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 50,
            background: 'rgba(10,10,15,0.92)',
            border: `1px solid ${toast.color}`,
            color: toast.color,
            fontFamily: 'Space Mono',
            fontSize: 10,
            letterSpacing: '0.08em',
            padding: '7px 16px',
            borderRadius: 3,
            pointerEvents: 'none',
            backdropFilter: 'blur(8px)',
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  )
}
