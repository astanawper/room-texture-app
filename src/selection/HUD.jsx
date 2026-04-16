/**
 * HUD — in-world overlay displaying controls and surface classification data.
 */
export function HUD({ isLocked, surfaceInfo, selectedWall, wallMaterialCount }) {
  return (
    <>
      {/* ── Controls help — top left ───────────────────────────────────── */}
      <div
        className="hud-panel animate-fade-in"
        style={{
          position: 'fixed',
          top: 16,
          left: 16,
          padding: '10px 14px',
          zIndex: 30,
          maxWidth: 210,
        }}
      >
        <p style={{ fontSize: 9, letterSpacing: '0.12em', color: 'var(--orange)', marginBottom: 7, fontWeight: 700 }}>
          CONTROLS
        </p>
        {[
          ['W A S D', 'Move'],
          ['MOUSE', 'Look'],
          ['E', 'Select wall'],
          ['ESC', 'Unlock / UI'],
          ['CLICK', 'Lock pointer'],
        ].map(([key, label]) => (
          <div key={key} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 3 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text)', fontFamily: 'Space Mono, monospace' }}>{key}</span>
            <span style={{ fontSize: 10, color: 'var(--text-dim)', fontFamily: 'Space Mono, monospace' }}>{label}</span>
          </div>
        ))}

        <div style={{ marginTop: 9, paddingTop: 7, borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: isLocked ? 'var(--orange)' : 'var(--muted)',
              boxShadow: isLocked ? '0 0 6px var(--orange)' : 'none',
              transition: 'background 0.2s',
            }} />
            <span style={{ fontSize: 9, color: isLocked ? 'var(--orange)' : 'var(--muted)', letterSpacing: '0.1em' }}>
              {isLocked ? 'FIRST PERSON ACTIVE' : 'CLICK TO ENTER'}
            </span>
          </div>
        </div>
      </div>

      {/* ── Surface info — top right ───────────────────────────────────── */}
      {surfaceInfo && (
        <div
          className="hud-panel animate-fade-in"
          style={{
            position: 'fixed',
            top: 16,
            right: 16,
            padding: '10px 14px',
            zIndex: 30,
            minWidth: 170,
          }}
        >
          <p style={{ fontSize: 9, letterSpacing: '0.12em', color: 'var(--cyan)', marginBottom: 7, fontWeight: 700 }}>
            SCENE ANALYSIS
          </p>
          {[
            ['TOTAL SURFACES', surfaceInfo.meshCount],
            ['WALLS DETECTED', surfaceInfo.wallCount],
            ['TEXTURES APPLIED', wallMaterialCount],
          ].map(([label, val]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 3 }}>
              <span style={{ fontSize: 9, color: 'var(--muted)', letterSpacing: '0.06em', fontFamily: 'Space Mono' }}>{label}</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text)', fontFamily: 'Space Mono' }}>{val}</span>
            </div>
          ))}

          {selectedWall && (
            <div style={{ marginTop: 8, paddingTop: 7, borderTop: '1px solid var(--border)' }}>
              <p style={{ fontSize: 9, color: 'var(--muted)', letterSpacing: '0.06em', marginBottom: 3, fontFamily: 'Space Mono' }}>
                SELECTED
              </p>
              <p style={{ fontSize: 10, color: 'var(--orange)', fontFamily: 'Space Mono', wordBreak: 'break-all' }}>
                {selectedWall.name}
              </p>
              <SurfaceBadge type={selectedWall.type} />
            </div>
          )}
        </div>
      )}
    </>
  )
}

function SurfaceBadge({ type }) {
  const cls = {
    wall:    'badge-wall',
    floor:   'badge-floor',
    ceiling: 'badge-ceiling',
    other:   'badge-other',
  }[type] ?? 'badge-other'

  return (
    <span className={`surface-badge ${cls}`} style={{ display: 'inline-block', marginTop: 4 }}>
      {type ?? 'unknown'}
    </span>
  )
}
