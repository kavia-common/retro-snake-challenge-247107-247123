import React, { useEffect, useMemo, useRef, useState } from 'react'

const GRID_W = 24
const GRID_H = 18
const CELL = 18

const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

function sameDir(a, b) {
  return a && b && a.x === b.x && a.y === b.y
}

function oppositeDir(a, b) {
  if (!a || !b) return false
  return a.x === -b.x && a.y === -b.y
}

function keyToDirPlayer1(key) {
  // Player 1 controls:
  // - WASD (case-insensitive)
  // - Arrow keys (for solo mode convenience)
  if (key === 'w' || key === 'W' || key === 'ArrowUp') return DIRS.up
  if (key === 's' || key === 'S' || key === 'ArrowDown') return DIRS.down
  if (key === 'a' || key === 'A' || key === 'ArrowLeft') return DIRS.left
  if (key === 'd' || key === 'D' || key === 'ArrowRight') return DIRS.right
  return null
}

function keyToDirPlayer2(key) {
  if (key === 'ArrowUp') return DIRS.up
  if (key === 'ArrowDown') return DIRS.down
  if (key === 'ArrowLeft') return DIRS.left
  if (key === 'ArrowRight') return DIRS.right
  return null
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pointKey(p) {
  return `${p.x},${p.y}`
}

function spawnApple(occupiedSet) {
  for (let tries = 0; tries < 400; tries += 1) {
    const p = { x: randInt(1, GRID_W - 2), y: randInt(1, GRID_H - 2) }
    if (!occupiedSet.has(pointKey(p))) return p
  }
  return { x: 2, y: 2 }
}

function initialSnakeForIndex(idx) {
  if (idx === 0) {
    return {
      body: [
        { x: 6, y: 9 },
        { x: 5, y: 9 },
        { x: 4, y: 9 },
      ],
      dir: DIRS.right,
    }
  }
  return {
    body: [
      { x: 17, y: 9 },
      { x: 18, y: 9 },
      { x: 19, y: 9 },
    ],
    dir: DIRS.left,
  }
}

function addOccupied(occupiedSet, snakes) {
  snakes.forEach((s) => {
    s.body.forEach((p) => occupiedSet.add(pointKey(p)))
  })
}

function isWall(p) {
  return p.x <= 0 || p.y <= 0 || p.x >= GRID_W - 1 || p.y >= GRID_H - 1
}

function draw(ctx, state) {
  const { snakes, apple, paused } = state
  const w = GRID_W * CELL
  const h = GRID_H * CELL

  ctx.clearRect(0, 0, w, h)

  ctx.fillStyle = '#071018'
  ctx.fillRect(0, 0, w, h)

  ctx.globalAlpha = 0.08
  ctx.strokeStyle = '#69e6ff'
  ctx.lineWidth = 1
  for (let x = 0; x <= GRID_W; x += 1) {
    ctx.beginPath()
    ctx.moveTo(x * CELL + 0.5, 0)
    ctx.lineTo(x * CELL + 0.5, h)
    ctx.stroke()
  }
  for (let y = 0; y <= GRID_H; y += 1) {
    ctx.beginPath()
    ctx.moveTo(0, y * CELL + 0.5)
    ctx.lineTo(w, y * CELL + 0.5)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  ctx.fillStyle = '#153047'
  for (let x = 0; x < GRID_W; x += 1) {
    ctx.fillRect(x * CELL, 0, CELL, CELL)
    ctx.fillRect(x * CELL, (GRID_H - 1) * CELL, CELL, CELL)
  }
  for (let y = 0; y < GRID_H; y += 1) {
    ctx.fillRect(0, y * CELL, CELL, CELL)
    ctx.fillRect((GRID_W - 1) * CELL, y * CELL, CELL, CELL)
  }

  ctx.fillStyle = '#ff3a6e'
  ctx.beginPath()
  ctx.arc(apple.x * CELL + CELL / 2, apple.y * CELL + CELL / 2, CELL * 0.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffd166'
  ctx.fillRect(apple.x * CELL + CELL / 2 - 2, apple.y * CELL + CELL / 2 - 10, 4, 6)

  snakes.forEach((s) => {
    if (!s.alive) return
    ctx.fillStyle = s.color
    s.body.forEach((p, idx) => {
      const pad = idx === 0 ? 2 : 4
      ctx.fillRect(p.x * CELL + pad, p.y * CELL + pad, CELL - pad * 2, CELL - pad * 2)
    })
    const head = s.body[0]
    ctx.globalAlpha = 0.22
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(head.x * CELL + 6, head.y * CELL + 6, CELL - 12, CELL - 12)
    ctx.globalAlpha = 1
  })

  if (paused) {
    ctx.globalAlpha = 0.9
    ctx.fillStyle = '#061018'
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#b7f7ff'
    ctx.font = 'bold 20px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
    ctx.textAlign = 'center'
    ctx.fillText('PAUSED', w / 2, h / 2)
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
    ctx.fillText('SPACE to resume • ESC to quit', w / 2, h / 2 + 22)
  }
}

export default function GameScreen({
  visible,
  mode,
  speed,
  players,
  livesPerPlayer,
  onExitToMenu,
  onGameOver,
}) {
  const canvasRef = useRef(null)
  const rafRef = useRef(0)
  const lastTickRef = useRef(0)
  const startTimeRef = useRef(0)

  const [paused, setPaused] = useState(false)
  const [tickMs, setTickMs] = useState(speed.tickMs)
  const [hud, setHud] = useState({
    scores: players.map(() => 0),
    apples: players.map(() => 0),
    deaths: players.map(() => 0),
    lives: players.map(() => livesPerPlayer),
  })

  const gameRef = useRef(null)
  const playerColors = useMemo(() => players.map((p) => p.color), [players])

  useEffect(() => {
    setTickMs(speed.tickMs)
  }, [speed])

  useEffect(() => {
    if (!visible) return

    const snakes = players.map((p, idx) => {
      const init = initialSnakeForIndex(idx)
      return {
        id: p.id,
        name: p.name,
        color: playerColors[idx] || '#4cff9a',
        body: init.body,
        dir: init.dir,
        nextDir: init.dir,
        alive: true,
      }
    })

    const occupied = new Set()
    addOccupied(occupied, snakes)
    const apple = spawnApple(occupied)

    gameRef.current = {
      snakes,
      apple,
      paused: false,
      ended: false,
    }

    setPaused(false)
    setHud({
      scores: players.map(() => 0),
      apples: players.map(() => 0),
      deaths: players.map(() => 0),
      lives: players.map(() => livesPerPlayer),
    })

    startTimeRef.current = performance.now()
    lastTickRef.current = performance.now()

    const ctx = canvasRef.current.getContext('2d')

    function stepGame() {
      const g = gameRef.current
      const snakesNow = g.snakes

      snakesNow.forEach((s) => {
        if (!s.alive) return
        if (!oppositeDir(s.dir, s.nextDir) && !sameDir(s.dir, s.nextDir)) s.dir = s.nextDir
      })

      const nextHeads = snakesNow.map((s) => {
        if (!s.alive) return null
        const head = s.body[0]
        return { x: head.x + s.dir.x, y: head.y + s.dir.y }
      })

      const occupiedNow = new Set()
      addOccupied(occupiedNow, snakesNow)

      const willEat = nextHeads.map((h) => h && h.x === g.apple.x && h.y === g.apple.y)

      const collisions = snakesNow.map((s, idx) => {
        if (!s.alive) return false
        const h = nextHeads[idx]
        if (!h) return false
        if (isWall(h)) return true

        const body = s.body
        const tail = body[body.length - 1]
        const tailKey = pointKey(tail)
        const headKey = pointKey(h)
        const growing = willEat[idx]

        if (!growing) occupiedNow.delete(tailKey)
        const hit = occupiedNow.has(headKey)
        if (!growing) occupiedNow.add(tailKey)

        return hit
      })

      if (mode === 'versus') {
        for (let i = 0; i < nextHeads.length; i += 1) {
          for (let j = i + 1; j < nextHeads.length; j += 1) {
            const a = nextHeads[i]
            const b = nextHeads[j]
            if (a && b && a.x === b.x && a.y === b.y) {
              collisions[i] = true
              collisions[j] = true
            }
          }
        }
      }

      snakesNow.forEach((s, idx) => {
        if (!s.alive) return
        if (collisions[idx]) return
        const newHead = nextHeads[idx]
        s.body.unshift(newHead)
        if (!willEat[idx]) s.body.pop()
      })

      let hudNext = null

      collisions.forEach((hit, idx) => {
        if (!hit) return
        const s = snakesNow[idx]
        if (!s.alive) return

        hudNext = hudNext || { ...hud }
        const newDeaths = [...hudNext.deaths]
        const newLives = [...hudNext.lives]
        newDeaths[idx] += 1
        newLives[idx] = Math.max(0, newLives[idx] - 1)
        hudNext.deaths = newDeaths
        hudNext.lives = newLives

        if (newLives[idx] > 0) {
          const init = initialSnakeForIndex(idx)
          s.body = init.body
          s.dir = init.dir
          s.nextDir = init.dir
        } else {
          s.alive = false
        }
      })

      if (willEat.some(Boolean)) {
        const eaterIndexes = willEat.map((x, idx) => (x ? idx : -1)).filter((x) => x >= 0)
        hudNext = hudNext || { ...hud }
        const newScores = [...hudNext.scores]
        const newApples = [...hudNext.apples]
        eaterIndexes.forEach((idx) => {
          newScores[idx] += 10
          newApples[idx] += 1
        })
        hudNext.scores = newScores
        hudNext.apples = newApples

        const occupied2 = new Set()
        addOccupied(occupied2, snakesNow.filter((s) => s.alive))
        g.apple = spawnApple(occupied2)
      }

      if (hudNext) setHud(hudNext)

      if (mode === 'single') {
        if (!snakesNow[0].alive) endGame('dead')
      } else {
        const aliveCount = snakesNow.filter((s) => s.alive).length
        if (aliveCount <= 1) endGame('last-snake-standing')
      }
    }

    async function endGame(reason) {
      const g = gameRef.current
      if (!g || g.ended) return
      g.ended = true
      cancelAnimationFrame(rafRef.current)

      const duration_ms = Math.max(0, Math.round(performance.now() - startTimeRef.current))
      const results = g.snakes.map((s, idx) => ({
        player_id: s.id,
        name: s.name,
        score: hud.scores[idx] || 0,
        duration_ms,
        apples: hud.apples[idx] || 0,
        deaths: hud.deaths[idx] || 0,
      }))

      await onGameOver({ results, reason })
    }

    function tick(now) {
      if (!gameRef.current || gameRef.current.ended) return
      draw(ctx, gameRef.current)

      if (!gameRef.current.paused && now - lastTickRef.current >= tickMs) {
        stepGame()
        lastTickRef.current = now
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)

    function onKeyDown(e) {
      if (!gameRef.current) return
      if (e.key === 'Escape') {
        e.preventDefault()
        gameRef.current.ended = true
        cancelAnimationFrame(rafRef.current)
        onExitToMenu()
        return
      }
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        gameRef.current.paused = !gameRef.current.paused
        setPaused(gameRef.current.paused)
        return
      }

      const d1 = keyToDirPlayer1(e.key)
      if (d1 && gameRef.current.snakes[0]) gameRef.current.snakes[0].nextDir = d1

      if (mode === 'versus') {
        const d2 = keyToDirPlayer2(e.key)
        if (d2 && gameRef.current.snakes[1]) gameRef.current.snakes[1].nextDir = d2
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      cancelAnimationFrame(rafRef.current)
      if (gameRef.current) gameRef.current.ended = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, mode, tickMs, players, livesPerPlayer, playerColors])

  if (!visible) return null

  const canvasW = GRID_W * CELL
  const canvasH = GRID_H * CELL

  return (
    <div className="game">
      <div className="game__hud" aria-label="Game HUD">
        {players.map((p, idx) => (
          <div key={p.id} className="hud">
            <div className="hud__tag" style={{ background: playerColors[idx] }} aria-hidden="true" />
            <div className="hud__name">{p.name}</div>
            <div className="hud__line">
              <span className="hud__label">Score</span>
              <span className="hud__value">{hud.scores[idx]}</span>
            </div>
            <div className="hud__line">
              <span className="hud__label">Lives</span>
              <span className="hud__value">{hud.lives[idx]}</span>
            </div>
          </div>
        ))}
        <div className="hud hud--right">
          <div className="hud__name">{paused ? 'Paused' : 'Running'}</div>
          <div className="hud__line">
            <span className="hud__label">Speed</span>
            <span className="hud__value">{speed.label}</span>
          </div>
          <div className="hud__line">
            <span className="hud__label">Tick</span>
            <span className="hud__value">{speed.tickMs}ms</span>
          </div>
        </div>
      </div>

      <div className="game__canvas-wrap">
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          className="game__canvas"
          aria-label="Snake game canvas"
          role="img"
        />
      </div>

      <div className="game__footer muted">
        SPACE = Pause • ESC = Quit • Eat apples (+10) • Avoid walls and collisions
      </div>
    </div>
  )
}
