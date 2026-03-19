import React from 'react'

function formatNumber(n) {
  if (typeof n !== 'number') return '-'
  return n.toLocaleString()
}

export default function LeaderboardPanel({ loading, error, leaderboard, stats, onRefresh }) {
  return (
    <section className="card card--leaderboard" aria-label="Leaderboard">
      <div className="card__header">
        <h2 className="card__title">Leaderboard</h2>
        <button type="button" className="btn btn--ghost" onClick={onRefresh} disabled={loading}>
          Refresh
        </button>
      </div>

      <div className="card__body">
        {error ? <div className="callout callout--error">Backend unreachable: {error}</div> : null}

        <ol className="leaderboard">
          {(leaderboard || []).map((row, idx) => (
            <li key={`${row.player_name}-${idx}`} className="leaderboard__row">
              <span className="leaderboard__rank">#{idx + 1}</span>
              <span className="leaderboard__name">{row.player_name}</span>
              <span className="leaderboard__meta">{row.mode}</span>
              <span className="leaderboard__score">{formatNumber(row.score)}</span>
            </li>
          ))}
          {!loading && (!leaderboard || leaderboard.length === 0) ? (
            <li className="leaderboard__empty">No scores yet. Be the first!</li>
          ) : null}
        </ol>

        <div className="stats">
          <div className="stats__title">Stats</div>
          <div className="stats__grid">
            <div className="stats__item">
              <div className="stats__label">Games</div>
              <div className="stats__value">{formatNumber(stats?.games_total)}</div>
            </div>
            <div className="stats__item">
              <div className="stats__label">Scores</div>
              <div className="stats__value">{formatNumber(stats?.scores_total)}</div>
            </div>
            <div className="stats__item">
              <div className="stats__label">Top Score</div>
              <div className="stats__value">{formatNumber(stats?.top_score)}</div>
            </div>
            <div className="stats__item">
              <div className="stats__label">Last Played</div>
              <div className="stats__value">{stats?.last_played_at ? new Date(stats.last_played_at).toLocaleString() : '-'}</div>
            </div>
          </div>
        </div>

        {loading ? <div className="muted">Loading…</div> : null}
      </div>
    </section>
  )
}
