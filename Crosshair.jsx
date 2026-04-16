/**
 * Crosshair — four lines with a centre gap, shown when pointer is locked.
 */
export function Crosshair({ visible = true, active = false }) {
  if (!visible) return null

  const color  = active ? 'rgba(255,107,53,0.85)' : 'rgba(255,255,255,0.7)'
  const shadow = active
    ? '0 0 4px rgba(255,107,53,0.6)'
    : '0 0 3px rgba(0,0,0,0.7)'

  const seg = (style) => (
    <div
      className="crosshair-line"
      style={{
        boxShadow: shadow,
        background: color,
        transition: 'background 0.15s, box-shadow 0.15s',
        ...style,
      }}
    />
  )

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      <div style={{ position: 'relative', width: 0, height: 0 }}>
        {/* top    */} {seg({ width: 1, height: 8, top: -13, left: -0.5 })}
        {/* bottom */} {seg({ width: 1, height: 8, top:   5, left: -0.5 })}
        {/* left   */} {seg({ width: 8, height: 1, top: -0.5, left: -13 })}
        {/* right  */} {seg({ width: 8, height: 1, top: -0.5, left:   5 })}
        {/* dot    */}
        <div style={{
          position: 'absolute',
          width: 2, height: 2,
          background: color,
          boxShadow: shadow,
          top: -1, left: -1,
          borderRadius: '50%',
          transition: 'background 0.15s',
        }} />
      </div>
    </div>
  )
}
