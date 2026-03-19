import React, { useEffect, useMemo, useState } from 'react'
import GameScreen from './components/GameScreen.jsx'
import LeaderboardPanel from './components/LeaderboardPanel.jsx'
import Dashboard from './components/Dashboard.jsx'
import { getApiBaseUrl } from './lib/config.js'
import { apiGetJson, apiPostJson } from './lib/http.js'

const MODES = {
  single: 'single',
  versus: 'versus',
}

const SPEEDS = [
  { id: 'slow', label: 'Slow', tickMs: 140 },
  { id: 'normal', label: 'Normal', tickMs: 105 },
  { id: 'fast', label: 'Fast', tickMs: 80 },
  { id: 'insane', label: 'Insane', tickMs: 60 },
]

function formatMode(mode) {
  if (mode === MODES.single) return 'Single Player'
  if (mode === MODES.versus) return 'Same-device Versus'
  return mode
}

function defaultPlayersForMode(mode) {
  if (mode === MODES.versus) {
    return [
      { id: 'P1', name: 'PLAYER 1', color: 'var(--p1)' },
      { id: 'P2', name: 'PLAYER 2', color: 'var(--p2)' },
    ]
  }
  return [{ id: 'P1', name: 'PLAYER', color: 'var(--p1)' }]
}

export default function App() {
  const apiBaseUrl = useMemo(() => getApiBaseUrl(), [])
  const [view, setView] = useState('menu') // menu | playing | gameover
  const [mode, setMode] = useState(MODES.single)
  const [speedId, setSpeedId] = useState('normal')
  const [players, setPlayers] = useState(() => defaultPlayersForMode(MODES.single))
  const [session, setSession] = useState(null)

  const [leaderboard, setLeaderboard] = useState([])
  const [stats, setStats] = useState(null)
  const [apiStatus, setApiStatus] = useState({ loading: true, error: '' })

  const selectedSpeed = useMemo(() => SPEEDS.find((s) => s.id === speedId) || SPEEDS[1], [speedId])

  useEffect(() => {
    setPlayers(defaultPlayersForMode(mode))
  }, [mode])

  async function refreshSidebar() {
    setApiStatus({ loading: true, error: '' })
    try {
      const [lb, st] = await Promise.all([
        apiGetJson(`${apiBaseUrl}/api/leaderboard?limit=10`),
        apiGetJson(`${apiBaseUrl}/api/stats`),
      ])
      setLeaderboard(lb?.items || [])
      setStats(st)
      setApiStatus({ loading: false, error: '' })
    } catch (e) {
      setApiStatus({ loading: false, error: e?.message || 'Failed to reach backend API' })
    }
  }

  useEffect(() => {
    refreshSidebar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBaseUrl])

  async function startGame() {
    const payload = {
      mode,
      speed: speedId,
      players: players.map((p) => ({ player_id: p.id, name: p.name })),
    }
    try {
      const created = await apiPostJson(`${apiBaseUrl}/api/sessions`, payload)
      setSession(created)
      setView('playing')
    } catch (e) {
      setSession(null)
      setView('playing')
      setApiStatus({ loading: false, error: `Backend session init failed: ${e?.message || e}` })
    }
  }

  async function submitScore({ results, reason }) {
    try {
      const payload = {
        session_id: session?.session_id || null,
        mode,
        speed: speedId,
        ended_reason: reason,
        results,
      }
      await apiPostJson(`${apiBaseUrl}/api/scores`, payload)
      await refreshSidebar()
    } catch (e) {
      setApiStatus({ loading: false, error: `Failed to submit score: ${e?.message || e}` })
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar" role="banner">
        <div className="brand">
          <div className="brand__badge" aria-hidden="true">
            SX
          </div>
          <div className="brand__text">
            <div className="brand__title">SNAKE XENZIA</div>
            <div className="brand__subtitle">Retro Web Edition</div>
          </div>
        </div>

        <div className="topbar__meta">
          <div className="pill">
            <span className="pill__label">MODE</span>
            <span className="pill__value">{formatMode(mode)}</span>
          </div>
          <div className="pill">
            <span className="pill__label">SPEED</span>
            <span className="pill__value">{selectedSpeed.label}</span>
          </div>
        </div>
      </header>

      <main className="layout" role="main">
        <section className="stage" aria-label="Game area">
          <Dashboard
            visible={view !== 'playing'}
            mode={mode}
            speedId={speedId}
            speeds={SPEEDS}
            players={players}
            onModeChange={(m) => setMode(m)}
            onSpeedChange={(s) => setSpeedId(s)}
            onPlayersChange={(next) => setPlayers(next)}
            onStart={() => startGame()}
            apiStatus={apiStatus}
            apiBaseUrl={apiBaseUrl}
          />

          <GameScreen
            visible={view === 'playing'}
            mode={mode}
            speed={selectedSpeed}
            players={players}
            livesPerPlayer={3}
            onExitToMenu={() => {
              setView('menu')
              setSession(null)
            }}
            onGameOver={async ({ results, reason }) => {
              setView('gameover')
              await submitScore({ results, reason })
            }}
          />

          {view === 'gameover' && (
            <div className="overlay" role="dialog" aria-modal="true" aria-label="Game over">
              <div className="overlay__panel">
                <div className="overlay__title">GAME OVER</div>
                <p className="overlay__text">Your run has been recorded (when backend is available).</p>
                <div className="overlay__actions">
                  <button className="btn" type="button" onClick={() => setView('menu')}>
                    Back to Menu
                  </button>
                  <button className="btn btn--primary" type="button" onClick={() => setView('playing')}>
                    Play Again
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        <aside className="sidebar" aria-label="Leaderboard and stats">
          <LeaderboardPanel
            loading={apiStatus.loading}
            error={apiStatus.error}
            leaderboard={leaderboard}
            stats={stats}
            onRefresh={() => refreshSidebar()}
          />

          <section className="card card--help" aria-label="Controls">
            <div className="card__header">
              <h2 className="card__title">Controls</h2>
            </div>
            <div className="card__body help-grid">
              <div>
                <div className="help-grid__label">Player 1</div>
                <div className="kbd-row">
                  <span className="kbd">W</span>
                  <span className="kbd">A</span>
                  <span className="kbd">S</span>
                  <span className="kbd">D</span>
                </div>
              </div>
              <div>
                <div className="help-grid__label">Player 2</div>
                <div className="kbd-row">
                  <span className="kbd">↑</span>
                  <span className="kbd">←</span>
                  <span className="kbd">↓</span>
                  <span className="kbd">→</span>
                </div>
              </div>
              <div>
                <div className="help-grid__label">Pause</div>
                <div className="kbd-row">
                  <span className="kbd">Space</span>
                </div>
              </div>
              <div>
                <div className="help-grid__label">Exit</div>
                <div className="kbd-row">
                  <span className="kbd">Esc</span>
                </div>
              </div>
            </div>
          </section>
        </aside>
      </main>

      <footer className="footer">
        <span className="footer__dim">API:</span> <span className="footer__mono">{apiBaseUrl}</span>
      </footer>
    </div>
  )
}
