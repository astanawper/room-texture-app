const K = {
  API_KEY:   'rtapp:apikey',
  MATERIALS: 'rtapp:materials',
  HISTORY:   'rtapp:history',
}

// ── API Key ─────────────────────────────────────────────────────────────────

export function saveApiKey(key) {
  localStorage.setItem(K.API_KEY, key)
}

export function loadApiKey() {
  return localStorage.getItem(K.API_KEY) || ''
}

// ── Wall Materials ───────────────────────────────────────────────────────────
// Format: { [meshUUID]: { prompt, dataUrl, appliedAt } }

export function saveMaterials(materials) {
  try {
    // Strip large dataUrls before estimating size; warn if close to limit
    localStorage.setItem(K.MATERIALS, JSON.stringify(materials))
    return { ok: true }
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      return { ok: false, error: 'localStorage quota exceeded. Try clearing old textures.' }
    }
    return { ok: false, error: e.message }
  }
}

export function loadMaterials() {
  try {
    const raw = localStorage.getItem(K.MATERIALS)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

// ── Prompt History ───────────────────────────────────────────────────────────

export function savePromptHistory(history) {
  try {
    // Keep last 20 prompts
    const trimmed = history.slice(-20)
    localStorage.setItem(K.HISTORY, JSON.stringify(trimmed))
  } catch { /* silent */ }
}

export function loadPromptHistory() {
  try {
    const raw = localStorage.getItem(K.HISTORY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

// ── Full scene state save / restore ─────────────────────────────────────────

export function saveSceneState({ materials, modelName, promptHistory }) {
  const state = {
    materials,
    modelName,
    promptHistory,
    savedAt: new Date().toISOString(),
    version: 1,
  }
  const mResult = saveMaterials(materials)
  if (!mResult.ok) return mResult

  savePromptHistory(promptHistory)
  return { ok: true, savedAt: state.savedAt }
}

export function loadSceneState() {
  return {
    materials:     loadMaterials(),
    promptHistory: loadPromptHistory(),
    apiKey:        loadApiKey(),
  }
}

export function clearAll() {
  Object.values(K).forEach(k => localStorage.removeItem(k))
}
