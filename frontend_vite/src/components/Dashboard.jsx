import React, { useMemo } from 'react'

function clampName(name) {
  const trimmed = (name || '').toString().trim()
  if (!trimmed) return ''
  return trimmed.slice(0, 14).toUpperCase()
}

export default function Dashboard({
  visible,
  mode,
  speedId,
  speeds,
  players,
  onModeChange,
  onSpeedChange,
  onPlayersChange,
  onStart,
  apiStatus,
  apiBaseUrl,
}) {
  const canStart = useMemo(() => players.every((p) => clampName(p.name).length > 0), [players])

  if (!visible) return null

  return (
    <div className="dashboard">
      <div className="dashboard__panel">
        <div className="scanlines" aria-hidden="true" />
        <div className="dashboard__hero">
          <div className="hero__title">RETRO ARCADE</div>
          <div className="hero__subtitle">Pick your mode. Set speed. Survive.</div>
        </div>

        <div className="dashboard__grid">
          <section className="card" aria-label="Game mode">
            <div className="card__header">
              <h2 className="card__title">Mode</h2>
            </div>
            <div className="card__body">
              <div className="segmented" role="group" aria-label="Mode selector">
                <button
                  type="button"
                  className={`segmented__btn ${mode === 'single' ? 'is-active' : ''}`}
                  onClick={() => onModeChange('single')}
                >
                  Single
                </button>
                <button
                  type="button"
                  className={`segmented__btn ${mode === 'versus' ? 'is-active' : ''}`}
                  onClick={() => onModeChange('versus')}
                >
                  Versus
                </button>
              </div>
              <p className="muted">
                Versus = same-device survival competition. Each player has lives; last snake standing wins.
              </p>
            </div>
          </section>

          <section className="card" aria-label="Speed">
            <div className="card__header">
              <h2 className="card__title">Speed</h2>
            </div>
            <div className="card__body">
              <div className="speed-list">
                {speeds.map((s) => (
                  <label key={s.id} className={`speed-item ${speedId === s.id ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="speed"
                      value={s.id}
                      checked={speedId === s.id}
                      onChange={() => onSpeedChange(s.id)}
                    />
                    <span className="speed-item__label">{s.label}</span>
                    <span className="speed-item__meta">{s.tickMs}ms</span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          <section className="card" aria-label="Players">
            <div className="card__header">
              <h2 className="card__title">Players</h2>
            </div>
            <div className="card__body">
              <div className="players">
                {players.map((p, idx) => (
                  <div className="player-row" key={p.id}>
                    <div className="player-row__tag" style={{ background: p.color }} aria-hidden="true" />
                    <div className="player-row__fields">
                      <label className="field">
                        <span className="field__label">{p.id}</span>
                        <input
                          className="field__input"
                          value={p.name}
                          onChange={(e) => {
                            const next = [...players]
                            next[idx] = { ...next[idx], name: e.target.value }
                            onPlayersChange(next)
                          }}
                          placeholder={p.id === 'P2' ? 'PLAYER 2' : 'PLAYER 1'}
                          maxLength={14}
                          aria-label={`${p.id} name`}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <div className="start-row">
                <button className="btn btn--primary btn--big" type="button" onClick={onStart} disabled={!canStart}>
                  START GAME
                </button>
                <div className="muted">
                  Backend: <span className="mono">{apiBaseUrl || '(same origin)'}</span>
                  {apiStatus?.error ? <div className="error-text">API: {apiStatus.error}</div> : null}
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="dashboard__footer muted">
          Tip: Eat apples to grow. Avoid walls and yourself. In Versus, you can also outlast the other player.
        </div>
      </div>
    </div>
  )
}
