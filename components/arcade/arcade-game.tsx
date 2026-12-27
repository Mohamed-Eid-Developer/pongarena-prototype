'use client'

import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  CircleHelp,
  Cpu,
  Gamepad2,
  Gauge,
  Keyboard,
  Medal,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArenaScene, type ArenaInputs, type PlayerSide } from './arena-scene'

type GameStatus = 'ready' | 'countdown' | 'playing' | 'paused' | 'won'
type GameMode = 'duel' | 'practice' | 'cpu'

const MODES: { id: GameMode; name: string; eyebrow: string; detail: string; icon: typeof Gamepad2 }[] = [
  { id: 'duel', name: 'Two player', eyebrow: 'LOCAL CO-OP', detail: 'Two hands. One table. No excuses.', icon: Gamepad2 },
  { id: 'practice', name: 'Practice', eyebrow: 'SOLO SESSION', detail: 'Find your rhythm against a steady return.', icon: Gauge },
  { id: 'cpu', name: 'AI opponent', eyebrow: 'PROTOTYPE', detail: 'Take on a reactive computer player.', icon: Cpu },
]

const FEATURES = [
  { title: 'Fluid control', detail: 'Responsive movement keeps every rally in your hands.', icon: Zap },
  { title: 'Live scoring', detail: 'Points update on contact, with a clear race to seven.', icon: AudioLines },
  { title: 'Real collisions', detail: 'Paddle angles shape every return across the table.', icon: CircleHelp },
  { title: 'Boundary play', detail: 'Read the bounce. Keep the ball in the rally.', icon: Sparkles },
]

export function ArcadeGame() {
  const [status, setStatus] = useState<GameStatus>('ready')
  const [mode, setMode] = useState<GameMode>('duel')
  const [countdown, setCountdown] = useState(3)
  const [scores, setScores] = useState({ left: 0, right: 0 })
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [winner, setWinner] = useState<PlayerSide | null>(null)
  const [soundOn, setSoundOn] = useState(false)
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(() => new Set())
  const inputs = useRef<ArenaInputs>({ leftUp: false, leftDown: false, rightUp: false, rightDown: false })
  const audio = useRef<AudioContext | null>(null)
  const scoreTotal = scores.left + scores.right
  const progress = Math.min(100, (scoreTotal / 7) * 100)
  const matchClock = `${Math.floor(elapsedSeconds / 60).toString().padStart(2, '0')}:${(elapsedSeconds % 60).toString().padStart(2, '0')}`

  const startCountdown = useCallback((clearScores = false) => {
    if (clearScores) setScores({ left: 0, right: 0 })
    setWinner(null)
    setElapsedSeconds(0)
    setCountdown(3)
    setStatus('countdown')
  }, [])

  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => setElapsedSeconds((seconds) => seconds + 1), 1000)
    return () => window.clearInterval(timer)
  }, [status])

  useEffect(() => {
    if (status !== 'countdown') return
    const timer = window.setTimeout(() => {
      if (countdown <= 0) {
        setStatus('playing')
        return
      }
      setCountdown((value) => value - 1)
    }, 850)
    return () => window.clearTimeout(timer)
  }, [status, countdown])

  const setInput = useCallback((key: string, down: boolean) => {
    const normalized = key.toLowerCase()
    if (normalized === 'w') inputs.current.leftUp = down
    if (normalized === 's') inputs.current.leftDown = down
    if (normalized === 'arrowup') inputs.current.rightUp = down
    if (normalized === 'arrowdown') inputs.current.rightDown = down
    setPressedKeys((current) => {
      const next = new Set(current)
      if (down) next.add(normalized)
      else next.delete(normalized)
      return next
    })
  }, [])

  useEffect(() => {
    const handleDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (['w', 's', 'arrowup', 'arrowdown'].includes(key)) {
        event.preventDefault()
        setInput(key, true)
      }
      if (key === ' ' && (status === 'playing' || status === 'paused')) {
        event.preventDefault()
        setStatus((current) => current === 'playing' ? 'paused' : 'playing')
      }
    }
    const handleUp = (event: KeyboardEvent) => setInput(event.key, false)
    const clearKeys = () => {
      inputs.current = { leftUp: false, leftDown: false, rightUp: false, rightDown: false }
      setPressedKeys(new Set())
    }
    window.addEventListener('keydown', handleDown)
    window.addEventListener('keyup', handleUp)
    window.addEventListener('blur', clearKeys)
    return () => {
      window.removeEventListener('keydown', handleDown)
      window.removeEventListener('keyup', handleUp)
      window.removeEventListener('blur', clearKeys)
    }
  }, [setInput, status])

  const handlePoint = useCallback((scorer: PlayerSide) => {
    const next = { ...scores, [scorer]: scores[scorer] + 1 }
    setScores(next)
    if (next[scorer] >= 7) {
      setWinner(scorer)
      setStatus('won')
    }
  }, [scores])

  const playPointSound = useCallback(() => {
    if (!soundOn) return
    try {
      const AudioContextClass = window.AudioContext
      audio.current ??= new AudioContextClass()
      const oscillator = audio.current.createOscillator()
      const gain = audio.current.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = 480
      gain.gain.setValueAtTime(0.04, audio.current.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, audio.current.currentTime + 0.09)
      oscillator.connect(gain)
      gain.connect(audio.current.destination)
      oscillator.start()
      oscillator.stop(audio.current.currentTime + 0.09)
    } catch {
      // Audio is an optional enhancement; gameplay remains available if blocked.
    }
  }, [soundOn])

  const handleTouch = (key: string, down: boolean) => (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    setInput(key, down)
  }

  const statusLabel = status === 'playing' ? 'LIVE MATCH' : status === 'paused' ? 'MATCH PAUSED' : status === 'won' ? 'MATCH COMPLETE' : status === 'countdown' ? 'GET READY' : 'READY TO PLAY'

  return (
    <main className="arcade-shell">
      <div className="ambient-grid" aria-hidden="true" />
      <header className="topbar">
        <a className="brand-lockup" href="#top" aria-label="Rally home">
          <span className="brand-mark"><span /></span>
          <span className="brand-name">RALLY<span className="brand-dot">.</span></span>
        </a>
        <div className="topbar-center"><span className="topbar-line" />ARCADE / TABLE 01<span className="topbar-line" /></div>
        <button className="sound-toggle" type="button" onClick={() => setSoundOn((value) => !value)} aria-pressed={soundOn}>
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span>SOUND {soundOn ? 'ON' : 'OFF'}</span>
        </button>
      </header>

      <section className="hero-section" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-pip" /> THE CLASSIC, REWIRED</div>
          <h1>OWN THE<br /><span>NEXT POINT.</span></h1>
          <p className="hero-description">A clean serve. A split-second read.<br className="desktop-break" /> The rest is all you.</p>
          <div className="hero-meta"><span><i className="live-pip" /> {statusLabel}</span><span className="meta-separator" /> FIRST TO 7</div>
        </div>

        <div className="game-console">
          <div className="scoreboard">
            <div className="score-side score-blue">
              <span className="player-caption"><span className="player-dot" /> PLAYER 01</span>
              <span className="score-number">{scores.left.toString().padStart(2, '0')}</span>
              <span className="score-tag">BLUE SIDE</span>
            </div>
            <div className="versus"><span>VS</span><i /></div>
            <div className="score-side score-red">
              <span className="player-caption"><span className="player-dot" /> PLAYER 02</span>
              <span className="score-number">{scores.right.toString().padStart(2, '0')}</span>
              <span className="score-tag">RED SIDE</span>
            </div>
            <span className="score-match-label">RALLY SCORE <span>·</span> BEST OF 7</span>
          </div>

          <div className={`arena-frame ${status === 'playing' ? 'arena-live' : ''}`}>
            <div className="arena-topline"><span><span className="arena-status-dot" /> {statusLabel}</span><span>{matchClock}</span></div>
            <ArenaScene
              active={status === 'playing'}
              mode={mode}
              inputs={inputs}
              onPoint={handlePoint}
              onRally={playPointSound}
              soundOn={soundOn}
            />
            <AnimatePresence>
              {(status === 'paused' || status === 'countdown' || status === 'won') && (
                <motion.div className={`arena-overlay ${status === 'won' ? 'winner-overlay' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {status === 'countdown' && <><span className="overlay-kicker">GET SET</span><strong className="count-number">{countdown || 'GO'}</strong></>}
                  {status === 'paused' && <><Pause size={25} /><strong>PAUSED</strong><span className="overlay-kicker">TAKE YOUR TIME</span></>}
                  {status === 'won' && <><Medal size={27} /><span className="overlay-kicker">{winner === 'left' ? 'BLUE' : 'RED'} SIDE WINS</span><strong>VICTORY</strong></>}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="arena-corner arena-corner-left" aria-hidden="true" />
            <div className="arena-corner arena-corner-right" aria-hidden="true" />
          </div>

          <div className="match-progress" aria-label={`Match progress ${Math.round(progress)} percent`}>
            <span>MATCH PROGRESS</span><div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div><span className="progress-count">{scoreTotal}<i>/</i>7</span>
          </div>

          <div className="game-toolbar">
            <div className="toolbar-buttons">
              {status === 'ready' || status === 'won' ? (
                <button className="primary-action" type="button" onClick={() => startCountdown(status === 'won')}><Play size={15} fill="currentColor" /> {status === 'won' ? 'PLAY AGAIN' : 'START GAME'}</button>
              ) : status === 'countdown' ? (
                <button className="primary-action is-disabled" type="button" disabled><span className="button-loader" /> STARTING</button>
              ) : status === 'paused' ? (
                <button className="primary-action" type="button" onClick={() => setStatus('playing')}><Play size={15} fill="currentColor" /> RESUME</button>
              ) : (
                <button className="primary-action pause-action" type="button" onClick={() => setStatus('paused')}><Pause size={15} fill="currentColor" /> PAUSE</button>
              )}
              <button className="icon-action" type="button" aria-label="Restart match" title="Restart match" onClick={() => startCountdown(true)}><RotateCcw size={16} /></button>
              <button className="reset-score" type="button" onClick={() => { setScores({ left: 0, right: 0 }); setWinner(null); if (status === 'won') setStatus('ready') }}>RESET SCORE</button>
            </div>
            <span className="toolbar-hint"><Keyboard size={14} /> SPACE TO {status === 'paused' ? 'RESUME' : 'PAUSE'}</span>
          </div>
        </div>
      </section>

      <section className="play-controls section-wrap" aria-labelledby="controls-heading">
        <div className="section-heading-row">
          <div><span className="section-index">01 / SETUP</span><h2 id="controls-heading">Pick your side.</h2></div>
          <span className="section-note">GOOD GAMES START HERE</span>
        </div>
        <div className="setup-grid">
          <div className="mode-panel">
            <div className="panel-heading"><span>GAME MODE</span><span className="panel-rule" /></div>
            <div className="mode-list" role="group" aria-label="Choose game mode">
              {MODES.map(({ id, name, eyebrow, detail, icon: Icon }) => (
                <button key={id} className={`mode-option ${mode === id ? 'mode-selected' : ''}`} type="button" onClick={() => { if (status !== 'playing' && status !== 'countdown') setMode(id) }} aria-pressed={mode === id} disabled={status === 'playing' || status === 'countdown'}>
                  <span className="mode-icon"><Icon size={17} /></span><span className="mode-copy"><span className="mode-eyebrow">{eyebrow}</span><strong>{name}</strong><span className="mode-detail">{detail}</span></span><span className="mode-radio" />
                </button>
              ))}
            </div>
          </div>

          <div className="controls-panel">
            <div className="panel-heading"><span>PLAYER CONTROLS</span><span className="panel-rule" /></div>
            <div className="player-keys">
              <div className="key-player key-player-blue"><span className="key-player-title"><i /> PLAYER 01 <small>BLUE</small></span><div className="key-row"><div className="key-cluster"><Keycap label="W" active={pressedKeys.has('w')} /><Keycap label="S" active={pressedKeys.has('s')} /></div><div className="key-explain"><span>MOVE UP</span><span>MOVE DOWN</span></div></div></div>
              <div className="key-player key-player-red"><span className="key-player-title"><i /> PLAYER 02 <small>RED</small></span><div className="key-row"><div className="key-cluster"><Keycap label="↑" active={pressedKeys.has('arrowup')} /><Keycap label="↓" active={pressedKeys.has('arrowdown')} /></div><div className="key-explain"><span>MOVE UP</span><span>MOVE DOWN</span></div></div></div>
            </div>
            <div className="touch-controls" aria-label="Touch paddle controls">
              <div className="touch-side touch-blue"><span>P1</span><button type="button" aria-label="Player 1 move up" onPointerDown={handleTouch('w', true)} onPointerUp={handleTouch('w', false)} onPointerCancel={handleTouch('w', false)}><ArrowUp size={17} /></button><button type="button" aria-label="Player 1 move down" onPointerDown={handleTouch('s', true)} onPointerUp={handleTouch('s', false)} onPointerCancel={handleTouch('s', false)}><ArrowDown size={17} /></button></div>
              <span className="touch-label">TOUCH CONTROLS</span>
              <div className="touch-side touch-red"><span>P2</span><button type="button" aria-label="Player 2 move up" onPointerDown={handleTouch('arrowup', true)} onPointerUp={handleTouch('arrowup', false)} onPointerCancel={handleTouch('arrowup', false)}><ArrowUp size={17} /></button><button type="button" aria-label="Player 2 move down" onPointerDown={handleTouch('arrowdown', true)} onPointerUp={handleTouch('arrowdown', false)} onPointerCancel={handleTouch('arrowdown', false)}><ArrowDown size={17} /></button></div>
            </div>
          </div>
        </div>
      </section>

      <section className="how-section section-wrap">
        <div className="section-heading-row"><div><span className="section-index">02 / THE GAME</span><h2>Simple rules.<br /><span>Serious rallies.</span></h2></div><p className="how-intro">Move your paddle. Read the angle. Send it back. First player to seven takes the table.</p></div>
        <div className="how-strip"><HowStep number="01" title="Serve it up" detail="Hit start. The countdown gives both sides a fair start." /><span className="step-connector" /><HowStep number="02" title="Own the angle" detail="Use your keys to meet the ball and shape your return." /><span className="step-connector" /><HowStep number="03" title="Take the point" detail="Miss a return and the other side moves one closer to seven." /></div>
      </section>

      <section className="features-section section-wrap">
        <div className="section-heading-row feature-title-row"><div><span className="section-index">03 / BUILT FOR THE RALLY</span><h2>Every frame counts.</h2></div><span className="section-note">THE MECHANICS, IN MOTION</span></div>
        <div className="feature-grid">{FEATURES.map(({ title, detail, icon: Icon }) => <motion.article className="feature-card" key={title} whileHover={{ y: -4 }} transition={{ duration: 0.2 }}><Icon size={17} /><h3>{title}</h3><p>{detail}</p><span className="feature-corner" /></motion.article>)}</div>
      </section>

      <section className="architecture-section section-wrap" aria-labelledby="architecture-title">
        <div className="section-heading-row architecture-heading"><div><span className="section-index">04 / UNDER THE HOOD</span><h2 id="architecture-title">One game. Four parts.</h2></div><span className="section-note">THE ORIGINAL, REIMAGINED</span></div>
        <div className="architecture-flow" role="img" aria-label="GameScreen contains and coordinates Paddle, Ball, and ScoreBoard; Paddle movement affects ball collisions, and ball scoring updates the ScoreBoard.">
          <div className="arch-main"><span className="arch-node-label">GAME LOOP</span><strong>GameScreen</strong><span>Coordinates state & input</span><div className="arch-branches"><i /><i /><i /></div></div>
          <div className="arch-children"><div className="arch-node arch-blue"><span>01 / CONTROL</span><strong>Paddle</strong><small>Player movement</small></div><div className="arch-node arch-ball"><span>02 / PHYSICS</span><strong>Ball</strong><small>Bounces & collisions</small></div><div className="arch-node arch-red"><span>03 / SCORE</span><strong>ScoreBoard</strong><small>Tracks each point</small></div></div>
          <div className="arch-feedback"><span /> Paddle movement shapes the ball return <span /> Ball crossing the edge updates the score
          </div>
        </div>
      </section>

      <footer className="footer"><a className="brand-lockup" href="#top"><span className="brand-mark"><span /></span><span className="brand-name">RALLY<span className="brand-dot">.</span></span></a><span>MADE FOR THE LOVE OF THE GAME.</span><span className="footer-year">CLASSIC PING PONG · 2026</span></footer>
    </main>
  )
}

function Keycap({ label, active }: { label: string; active: boolean }) {
  return <kbd className={`keycap ${active ? 'key-active' : ''}`}>{label}</kbd>
}

function HowStep({ number, title, detail }: { number: string; title: string; detail: string }) {
  return <article className="how-step"><span className="step-number">{number}</span><h3>{title}</h3><p>{detail}</p></article>
}
