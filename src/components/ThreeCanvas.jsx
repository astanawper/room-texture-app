import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react'
import { SceneManager } from '../three/SceneManager'

/**
 * ThreeCanvas — mounts a full-screen WebGL canvas and manages the SceneManager lifecycle.
 * Exposes `applyTexture`, `lock`, `unlock` via ref.
 */
const ThreeCanvas = forwardRef(function ThreeCanvas(
  { modelFile, onWallSelect, onWallDeselect, onLockChange, onClassified, onError, onModelLoaded },
  ref
) {
  const canvasRef = useRef(null)
  const smRef     = useRef(null)

  // Keep callbacks in a ref so SceneManager always calls the latest version
  // without needing to be re-created on every render.
  const cbRef = useRef({})
  cbRef.current = { onWallSelect, onWallDeselect, onLockChange, onClassified, onError, onModelLoaded }

  // ── Mount / unmount ──────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const sm = new SceneManager(canvas, {
      onWallSelect:  (...a) => cbRef.current.onWallSelect?.(...a),
      onWallDeselect:(...a) => cbRef.current.onWallDeselect?.(...a),
      onLockChange:  (...a) => cbRef.current.onLockChange?.(...a),
      onClassified:  (...a) => cbRef.current.onClassified?.(...a),
      onError:       (...a) => cbRef.current.onError?.(...a),
    })
    smRef.current = sm

    return () => {
      sm.destroy()
      smRef.current = null
    }
  }, []) // intentionally empty — SceneManager owns its own lifecycle

  // ── Load model when file changes ─────────────────────────────────────────
  useEffect(() => {
    if (!modelFile || !smRef.current) return

    smRef.current
      .loadModel(modelFile.data, modelFile.name)
      .then((info) => cbRef.current.onModelLoaded?.(info))
      .catch((err) => cbRef.current.onError?.(err.message ?? String(err)))
  }, [modelFile])

  // ── Expose public API ────────────────────────────────────────────────────
  useImperativeHandle(ref, () => ({
    applyTexture: (meshId, dataUrl) => smRef.current?.applyTexture(meshId, dataUrl),
    lock:         ()                 => smRef.current?.lock(),
    unlock:       ()                 => smRef.current?.unlock(),
    getMeshInfo:  (meshId)           => smRef.current?.getMeshInfo(meshId),
    get isLocked()                   { return smRef.current?.isLocked ?? false },
  }))

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
    />
  )
})

export default ThreeCanvas
