import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Stage from './Stage.jsx'
import { acts, newWorld, pause, reset, restoreWorld, end } from './game.js'
import { isMuted, audioOn, toggle } from './audio.js'
import './style.css'

const keys = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  KeyX: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyS: 'down',
  ArrowDown: 'down',
}
function Logo() {
  return (
    <h1 className="logo">
      <span className="lead">As aventuras de</span>
      <span className="word" data-text="Praxedes">
        Praxedes
      </span>
      <span className="sub">Em busca do bigode</span>
    </h1>
  )
}
function Mark() {
  return (
    <div className="brand">
      <svg viewBox="0 0 100 43" aria-hidden="true">
        <path
          d="M2 4H33L46 17L33 15L23 11H9ZM11 15L30 18L38 26L18 22ZM98 4H67L54 17L67 15L77 11H91ZM89 15L70 18L62 26L82 22Z"
          fill="var(--ice)"
        />
        <path d="M50 20C38 10 29 36 12 26Q25 47 50 34Q75 47 88 26C71 36 62 10 50 20" fill="currentColor" />
      </svg>
      <strong>
        PRX<span>TV</span>
      </strong>
      <small>
        São Paulo <i /> SP
      </small>
    </div>
  )
}
function Controller() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M8 4h12c4 0 7 12 5 14s-6-3-6-3H9s-4 5-6 3S4 4 8 4Z" />
      <path d="M6 10h6M9 7v6M17 11h2M20 8h2" />
    </svg>
  )
}
function MenuFooter({ best }) {
  return (
    <footer>
      <div className="record">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M7 3h10v6c0 8-10 8-10 0zM7 5H2q0 7 6 7m9-7h5q0 7-6 7m-4 3v5m-5 1h10" />
        </svg>
        <span>Recorde</span>
        <b>{String(best || 0).padStart(6, '0')}</b>
      </div>
      <span className="ruler" />
      <div className="music">
        <i className="wave" aria-hidden="true" />
        <span>Funk paulista</span>
        <b>120 BPM</b>
      </div>
    </footer>
  )
}
function Fullscreen() {
  const [active, set] = useState(false)
  useEffect(() => {
    const change = () => set(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  if (!document.fullscreenEnabled) return null
  const flip = () => {
    const request = active ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    request.catch(() => set(Boolean(document.fullscreenElement)))
  }
  return (
    <button
      type="button"
      className="round"
      aria-label={active ? 'Sair da tela cheia' : 'Tela cheia'}
      onClick={flip}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d={active ? 'M3 8h5V3m8 0v5h5m0 8h-5v5m-8 0v-5H3' : 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'} />
      </svg>
    </button>
  )
}
function AudioIcon({ muted }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="62%" fill="white">
      <path d="M2 9h4l6-5v16l-6-5H2z" />
      <path
        d={muted ? 'M16 9l6 6m0-6-6 6' : 'M15 8q4 4 0 8m3-11q7 7 0 14'}
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}
const controls = [
  ['left', 'Esquerda', 'M15 5 8 12l7 7'],
  ['right', 'Direita', 'M9 5l7 7-7 7'],
  ['down', 'Ataque para baixo', 'M5 6l7 7 7-7M5 13l7 7 7-7'],
  ['dash', 'Arrancada, turbo ou chute', 'M14 2 4 14h7l-1 8 10-12h-7z'],
  ['jump', 'Pular', 'M5 11l7-7 7 7M12 5v15'],
]
function Touch({ g }) {
  const fingers = useRef(new Map())
  const change = (id, button) => {
    const active = fingers.current
    const previous = active.get(id)
    if (button === previous) return
    active.delete(id)
    if (previous && !Array.from(active.values()).includes(previous)) {
      g.held.delete(previous.dataset.control)
      delete previous.dataset.pressed
    }
    if (!button) return
    active.set(id, button)
    button.dataset.pressed = 'true'
    g.pressed.add(button.dataset.control)
    g.held.add(button.dataset.control)
  }
  const slide = (event) => {
    // Let the movement thumb cross the gap without releasing the other thumb's action.
    if (!fingers.current.has(event.pointerId)) return
    const target = document.elementFromPoint(event.clientX, event.clientY)
    if (target?.dataset.control === 'left' || target?.dataset.control === 'right') {
      change(event.pointerId, target)
    }
  }
  return (
    <div className="touch" onContextMenu={(e) => e.preventDefault()}>
      {controls.map(([key, label, path]) => (
        <button
          type="button"
          key={key}
          data-control={key}
          aria-label={label}
          className={`round ${key}`}
          onPointerDown={(e) => {
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
            change(e.pointerId, e.currentTarget)
          }}
          onPointerMove={key === 'left' || key === 'right' ? slide : undefined}
          onLostPointerCapture={(e) => change(e.pointerId)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill={key === 'dash' ? 'currentColor' : 'none'}>
            <path d={path} stroke="currentColor" strokeWidth={key === 'dash' ? 1.8 : 3.3} strokeLinejoin="round" />
          </svg>
        </button>
      ))}
    </div>
  )
}
function snapshot(g) {
  return {
    mode: g.mode,
    score: g.points,
    hp: g.lives,
    stage: g.stage,
    note: g.notes,
    tip: g.tip?.ttl > 0 ? g.tip : null,
    perfect: g.perfect > 0,
    progress: Math.max(0, Math.min(100, Math.floor((100 * g.x) / end))),
    cool: Math.ceil(g.cool * 10),
    glasses: g.glasses,
    bubble: g.bubble > 0,
    boss: g.boss.mode === 'battle' ? g.boss.hp : null,
    combo: g.chain > 0 ? g.streak : 0,
  }
}
function App() {
  const [g] = useState(newWorld),
    [hud, setHud] = useState(() => snapshot(g)),
    last = useRef('')
  const [muted, setMuted] = useState(isMuted)
  const onTick = useCallback(() => {
    const beat = Math.abs(g.clock * 2 - Math.round(g.clock * 2)) < 0.225
    const next = { ...snapshot(g), beat: g.stage === 1 && beat },
      key = JSON.stringify({ ...next, tip: next.tip?.title })
    if (key !== last.current) {
      last.current = key
      setHud(next)
    }
  }, [g])
  const start = useCallback(
    (stage = 0) => {
      audioOn()
      reset(g, stage)
      g.snap = true
      onTick()
    },
    [g, onTick],
  )
  const menu = useCallback(() => {
    restoreWorld(g)
    onTick()
  }, [g, onTick])
  const mute = useCallback(() => setMuted(toggle()), [])
  useEffect(() => {
    function press(e) {
      if (e.target.tagName === 'BUTTON' && e.code === 'Enter') return
      const key = keys[e.code]
      if (key || e.code === 'Enter') e.preventDefault()
      if (e.repeat) return
      if (e.code === 'KeyM') {
        mute()
        return
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (['pause', 'play'].includes(g.mode)) pause(g)
        else if (g.mode !== 'menu') menu()
      } else if (g.mode === 'play' && key) {
        g.held.add(key)
        g.pressed.add(key)
      } else if (e.code === 'KeyQ' && g.mode === 'pause') menu()
      else if (e.code === 'Enter' || e.code === 'Space') {
        if (g.mode === 'pause') pause(g)
        else if (g.mode !== 'play') start(g.mode === 'lost' ? g.stage : 0)
      }
      onTick()
    }
    const release = (e) => g.held.delete(keys[e.code])
    const blur = () => {
      if (g.mode === 'play') pause(g)
    }
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', blur)
    }
  }, [g, start, menu, mute, onTick])
  const mode = hud.mode,
    won = mode === 'won',
    playing = mode === 'play',
    paused = mode === 'pause'
  let action = 'ϟ ARRANCADA'
  if (hud.stage === 1) action = 'ϟ TURBO'
  if (hud.boss !== null) action = 'ϟ CHUTE'
  if (hud.cool) action = 'Recarregando…'
  const charge = hud.beat ? 'beat' : ''
  const endTitle = won ? 'Bigode recuperado!' : 'Foi por um fio!'
  const restart = won ? 'Jogar de novo' : 'Tentar de novo'
  const resume = () => {
    if (paused) pause(g)
    else start(won ? 0 : hud.stage)
  }
  return (
    <main className={`app ${mode} stage${hud.stage}`}>
      <div className="sky" />
      <Stage g={g} onTick={onTick} />
      <nav>
        {playing && (
          <button type="button" className="round" aria-label="Pausar" onClick={() => pause(g)}>
            Ⅱ
          </button>
        )}
        <button
          type="button"
          className="round"
          aria-label={muted ? 'Ligar som' : 'Desligar som'}
          onClick={mute}
        >
          <AudioIcon muted={muted} />
        </button>
        <Fullscreen />
      </nav>
      {mode === 'menu' && (
        <>
          <Mark />
          <section className="home">
            <Logo />
            <div className="actions">
              <button type="button" className="start" onClick={() => start()}>
                Jogar
                <svg
                  aria-hidden="true"
                  viewBox="0 0 32 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.2"
                >
                  <path d="M4 2l10 10L4 22M17 2l10 10-10 10" />
                </svg>
              </button>
              <button
                type="button"
                className="guide"
                onClick={() => {
                  g.mode = 'help'
                  onTick()
                }}
              >
                <Controller />
                Como jogar
              </button>
            </div>
          </section>
          <MenuFooter best={g.best} />
        </>
      )}
      {playing && (
        <>
          <header>
            <div className="stats">
              <b>♥ {hud.hp}</b>
              <span>♫ {hud.note}</span>
              {hud.score.toLocaleString('pt-BR')}
            </div>
            <div className="zone">{acts[hud.stage]}</div>
          </header>
          <div className="line">
            {hud.boss === null ? (
              <div className="progress">
                <div style={{ width: `${hud.progress}%` }} />
              </div>
            ) : (
              <strong>PRAXAS　{3 - hud.boss} × 0　REI</strong>
            )}
            {hud.glasses && <div className={`charge ${hud.cool ? 'empty' : charge}`}>{action}</div>}
          </div>
          {hud.tip && (
            <div className="tip">
              <strong>{hud.tip.title}</strong>
              {hud.tip.sub}
            </div>
          )}
          {hud.perfect && <div className="perfect">NO BEAT! +150</div>}
          {hud.bubble && (
            <div className="combo">
              <b>10</b> Praxas <em>“Tô errado?”</em> {hud.combo > 1 && `×${hud.combo}`}
            </div>
          )}
          <Touch g={g} />
        </>
      )}
      {mode === 'help' && (
        <div className="shade">
          <section className="panel instructions">
            <h1>Como jogar</h1>
            <p>O Rei da Zero fugiu com o bigode! Atravesse São Paulo e marque três gols para recuperá-lo.</p>
            <dl>
              <dt>← → / A D</dt>
              <dd>Correr e dirigir</dd>
              <dt>Espaço / ↑</dt>
              <dd>Pular, pular de novo e soltar o estilingue</dd>
              <dt>X / Shift / ϟ</dt>
              <dd>Disparar, ligar o turbo e chutar a bola</dd>
              <dt>Turbo no beat</dt>
              <dd>Na fase do carro, dispare quando o raio pulsar.</dd>
              <dt>↓ / S</dt>
              <dd>Atacar de cima</dd>
              <dt>Esc / P</dt>
              <dd>Pausar</dd>
            </dl>
            <p>
              Com a Juliete, quebre os vidros e encadeie ataques. Acerte um inimigo para recarregar. Cada 25
              notas valem uma vida!
            </p>
            <button type="button" className="start" onClick={() => start()}>
              Jogar
            </button>
            <button type="button" className="guide" onClick={menu}>
              Voltar
            </button>
          </section>
        </div>
      )}
      {(paused || won || mode === 'lost') && (
        <div className={`shade ${won ? 'final' : ''}`}>
          <section className="panel">
            <h1>{paused ? 'Pausa' : endTitle}</h1>
            {won && (
              <>
                <p>PRAXAS　3 × 0　REI DA ZERO</p>
                <div className="interview">
                  <b>10</b> Praxas <em>“Tô errado?”</em>
                </div>
              </>
            )}
            <p>
              {hud.score.toLocaleString('pt-BR')} pontos · {g.medals}/3 pingentes
              <br />
              Recorde: {g.best.toLocaleString('pt-BR')}
            </p>
            <button type="button" className="start" onClick={resume}>
              {paused ? 'Continuar' : restart}
            </button>
            <button type="button" className="guide" onClick={menu}>
              Menu
            </button>
          </section>
        </div>
      )}
    </main>
  )
}
createRoot(document.querySelector('#root')).render(<App />)
