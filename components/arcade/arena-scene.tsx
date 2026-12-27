'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { forwardRef, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { MutableRefObject } from 'react'

export type PlayerSide = 'left' | 'right'
export type ArenaInputs = { leftUp: boolean; leftDown: boolean; rightUp: boolean; rightDown: boolean }

type ArenaSceneProps = {
  active: boolean
  mode: 'duel' | 'practice' | 'cpu'
  inputs: MutableRefObject<ArenaInputs>
  onPoint: (side: PlayerSide) => void
  onRally: () => void
  soundOn: boolean
}

const TABLE_WIDTH = 11.2
const TABLE_HEIGHT = 4.25
const PADDLE_X = 4.72
const PADDLE_LIMIT = 1.48

export function ArenaScene(props: ArenaSceneProps) {
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null)

  useEffect(() => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    setWebglAvailable(Boolean(context))
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  }, [])

  return (
    <div className="three-stage" aria-label="Animated 3D ping pong game arena">
      {webglAvailable === true ? (
        <Canvas shadows camera={{ position: [0, -1.8, 15.8], fov: 37 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 }}>
          <Suspense fallback={null}>
            <color attach="background" args={['#080d19']} />
            <ambientLight intensity={0.5} />
            <hemisphereLight args={['#eef4fb', '#111b2c', 0.85]} />
            <directionalLight position={[-3, 6, 8]} intensity={2.2} color="#eef4fb" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0002} />
            <spotLight position={[0, 5.5, 7]} intensity={22} angle={0.48} penumbra={0.88} distance={20} decay={2} color="#eef4fb" />
            <pointLight position={[-5, 1.8, 2]} intensity={8.5} color="#28d8ff" distance={9} />
            <pointLight position={[5, -1.7, 2]} intensity={7} color="#ff4566" distance={9} />
            <pointLight position={[0, 4.3, -2.5]} intensity={7} color="#28d8ff" distance={9} />
            <ArenaObjects {...props} />
          </Suspense>
        </Canvas>
      ) : webglAvailable === false ? (
        <CanvasFallback {...props} />
      ) : (
        <div className="arena-loading" aria-hidden="true" />
      )}
      <div className="arena-scanline" aria-hidden="true" />
    </div>
  )
}

function CanvasFallback({ active, mode, inputs, onPoint, onRally, soundOn }: ArenaSceneProps) {
  const physics = useRef({ x: 0, y: 0.1, vx: 4.7, vy: 1.75, left: 0, right: 0, elapsed: 0 })
  const [frame, setFrame] = useState(physics.current)

  useEffect(() => {
    let animationFrame = 0
    let lastTime = 0
    const tick = (time: number) => {
      const dt = Math.min((time - (lastTime || time)) / 1000, 0.035)
      lastTime = time
      const state = physics.current
      state.elapsed += dt
      if (active) {
        const controls = inputs.current
        if (controls.leftUp) state.left = Math.min(1.5, state.left + dt * 4.8)
        if (controls.leftDown) state.left = Math.max(-1.5, state.left - dt * 4.8)
        if (mode !== 'duel') state.right += (state.y - state.right) * Math.min(1, dt * (mode === 'practice' ? 0.85 : 1.45))
        else {
          if (controls.rightUp) state.right = Math.min(1.5, state.right + dt * 4.8)
          if (controls.rightDown) state.right = Math.max(-1.5, state.right - dt * 4.8)
        }
        state.x += state.vx * dt
        state.y += state.vy * dt
        if (state.y > 1.7 || state.y < -1.7) {
          state.vy *= -1
          state.y = Math.max(-1.7, Math.min(1.7, state.y))
        }
        if (state.vx < 0 && state.x < -4.55 && state.x > -4.9 && Math.abs(state.y - state.left) < 0.65) {
          state.vx = Math.abs(state.vx) * 1.035
          state.vy += (state.y - state.left) * 1.2
          if (soundOn) onRally()
        }
        if (state.vx > 0 && state.x > 4.55 && state.x < 4.9 && Math.abs(state.y - state.right) < 0.65) {
          state.vx = -Math.abs(state.vx) * 1.035
          state.vy += (state.y - state.right) * 1.2
          if (soundOn) onRally()
        }
        if (state.x < -5.5 || state.x > 5.5) {
          const scorer: PlayerSide = state.x < 0 ? 'right' : 'left'
          onPoint(scorer)
          state.x = 0
          state.y = 0.08
          state.vx = scorer === 'left' ? -4.7 : 4.7
          state.vy = (Math.random() - 0.5) * 2.2
        }
      } else {
        state.left = Math.sin(state.elapsed * 0.8) * 0.16
        state.right = Math.sin(state.elapsed * 0.8 + 1.5) * 0.16
        state.x = Math.sin(state.elapsed * 0.76) * 0.7
        state.y = Math.sin(state.elapsed * 1.6) * 0.4
      }
      if (Math.floor(time / 40) !== Math.floor((time - dt * 1000) / 40)) setFrame({ ...state })
      animationFrame = requestAnimationFrame(tick)
    }
    animationFrame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animationFrame)
  }, [active, inputs, mode, onPoint, onRally, soundOn])

  const particles = Array.from({ length: 19 }, (_, index) => ({ left: `${(index * 47 + 11) % 97}%`, top: `${(index * 31 + 17) % 89}%`, delay: `${(index % 5) * -0.7}s` }))
  return (
    <div className="fallback-stage" aria-label="Animated ping pong arena">
      {particles.map((particle, index) => <i key={index} className={`fallback-particle ${index % 4 === 0 ? 'particle-red' : ''}`} style={particle} />)}
      <div className="fallback-table">
        <i className="fallback-center-line" />
        <i className="fallback-side-line fallback-top-line" />
        <i className="fallback-side-line fallback-bottom-line" />
        <i className="fallback-paddle fallback-paddle-blue" style={{ top: `${50 - frame.left * 21}%` }} />
        <i className="fallback-paddle fallback-paddle-red" style={{ top: `${50 - frame.right * 21}%` }} />
        <i className="fallback-ball" style={{ left: `${50 + frame.x * 7.2}%`, top: `${50 - frame.y * 21}%` }} />
        <i className="fallback-ball-trail" style={{ left: `${50 + (frame.x - Math.sign(frame.vx) * 0.18) * 7.2}%`, top: `${50 - (frame.y - frame.vy * 0.035) * 21}%` }} />
      </div>
      <div className="fallback-base" />
    </div>
  )
}

function ArenaObjects({ active, mode, inputs, onPoint, onRally, soundOn }: ArenaSceneProps) {
  const leftPaddle = useRef<THREE.Group>(null)
  const rightPaddle = useRef<THREE.Group>(null)
  const ball = useRef<THREE.Mesh>(null)
  const ballGlow = useRef<THREE.Mesh>(null)
  const trail = useRef<THREE.Group>(null)
  const ballState = useRef({ x: 0, y: 0.1, vx: 5.2, vy: 1.8, lastHit: 0, time: 0 })
  const lastPoint = useRef(0)
  const particleRefs = useRef<(THREE.Mesh | null)[]>([])
  const particleData = useMemo(() => Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 37) % 101) / 10 - 5,
    y: ((i * 61) % 67) / 10 - 3.3,
    z: -1.3 - (i % 5) * 0.3,
    speed: 0.25 + (i % 4) * 0.12,
    size: 0.012 + (i % 3) * 0.008,
  })), [])
  const trailRefs = useRef<(THREE.Mesh | null)[]>([])
  const rallyRef = useRef(0)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.035)
    ballState.current.time += dt
    const state = ballState.current
    const left = leftPaddle.current
    const right = rightPaddle.current
    const currentInputs = inputs.current
    const practiceAI = mode === 'practice'
    const cpuAI = mode === 'cpu'
    const leftTarget = left?.position.y ?? 0
    const rightTarget = right?.position.y ?? 0
    let nextLeftY = leftTarget
    let nextRightY = rightTarget

    if (active) {
      if (currentInputs.leftUp) nextLeftY += dt * 5.1
      if (currentInputs.leftDown) nextLeftY -= dt * 5.1
      if (practiceAI) nextRightY += (state.y - nextRightY) * Math.min(1, dt * 0.82)
      else if (cpuAI) nextRightY += (state.y - nextRightY) * Math.min(1, dt * 1.45)
      else {
        if (currentInputs.rightUp) nextRightY += dt * 5.1
        if (currentInputs.rightDown) nextRightY -= dt * 5.1
      }
      if (left) left.position.y = THREE.MathUtils.damp(left.position.y, THREE.MathUtils.clamp(nextLeftY, -PADDLE_LIMIT, PADDLE_LIMIT), 17, dt)
      if (right) right.position.y = THREE.MathUtils.damp(right.position.y, THREE.MathUtils.clamp(nextRightY, -PADDLE_LIMIT, PADDLE_LIMIT), 17, dt)

      state.x += state.vx * dt
      state.y += state.vy * dt
      if (state.y > TABLE_HEIGHT / 2 - 0.28 || state.y < -TABLE_HEIGHT / 2 + 0.28) {
        state.vy *= -1
        state.y = THREE.MathUtils.clamp(state.y, -TABLE_HEIGHT / 2 + 0.28, TABLE_HEIGHT / 2 - 0.28)
      }

      const leftY = left?.position.y ?? 0
      const rightY = right?.position.y ?? 0
      if (state.vx < 0 && state.x <= -PADDLE_X + 0.25 && state.x >= -PADDLE_X - 0.18 && Math.abs(state.y - leftY) < 0.68) {
        state.vx = Math.abs(state.vx) * 1.035
        state.vy += (state.y - leftY) * 1.2
        state.x = -PADDLE_X + 0.26
        state.lastHit = -1
        if (soundOn) onRally()
      }
      if (state.vx > 0 && state.x >= PADDLE_X - 0.25 && state.x <= PADDLE_X + 0.18 && Math.abs(state.y - rightY) < 0.68) {
        state.vx = -Math.abs(state.vx) * 1.035
        state.vy += (state.y - rightY) * 1.2
        state.x = PADDLE_X - 0.26
        state.lastHit = 1
        if (soundOn) onRally()
      }
      state.vy = THREE.MathUtils.clamp(state.vy, -5.5, 5.5)

      if (state.x < -TABLE_WIDTH / 2 - 0.2 || state.x > TABLE_WIDTH / 2 + 0.2) {
        if (performance.now() - lastPoint.current > 650) {
          lastPoint.current = performance.now()
          const scorer: PlayerSide = state.x < 0 ? 'right' : 'left'
          onPoint(scorer)
          state.x = 0
          state.y = 0.08
          state.vx = scorer === 'left' ? -5.2 : 5.2
          state.vy = (Math.random() - 0.5) * 2.4
        }
      }
    } else {
      if (left) left.position.y = THREE.MathUtils.damp(left.position.y, Math.sin(state.time * 0.8) * 0.18, 2, dt)
      if (right) right.position.y = THREE.MathUtils.damp(right.position.y, Math.sin(state.time * 0.8 + 1.5) * 0.18, 2, dt)
      state.x = Math.sin(state.time * 0.76) * 0.7
      state.y = Math.sin(state.time * 1.6) * 0.45
    }

    if (ball.current) {
      ball.current.position.set(state.x, state.y, 0.39)
      ball.current.rotation.x += dt * 2
      ball.current.rotation.y += dt * 2.4
    }
    if (ballGlow.current) ballGlow.current.position.set(state.x, state.y, 0.36)
    if (trail.current) {
      const direction = state.vx >= 0 ? -1 : 1
      trail.current.children.forEach((child, index) => {
        const object = child as THREE.Mesh
        const distance = (index + 1) * 0.13
        object.position.set(state.x + direction * distance, state.y - state.vy * 0.012 * (index + 1), 0.34 - index * 0.002)
        object.scale.setScalar(1 - index * 0.1)
      })
    }

    particleRefs.current.forEach((particle, index) => {
      if (!particle) return
      const data = particleData[index]
      particle.position.y = data.y + Math.sin(state.time * data.speed + index) * 0.06
      particle.position.x = data.x + Math.cos(state.time * data.speed * 0.7 + index) * 0.045
    })
    rallyRef.current += dt
  })

  return (
    <group>
      <mesh position={[0, 0, -0.12]} receiveShadow>
        <boxGeometry args={[TABLE_WIDTH, TABLE_HEIGHT, 0.32]} />
        <meshStandardMaterial color="#111b2c" roughness={0.3} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[TABLE_WIDTH - 0.16, TABLE_HEIGHT - 0.16]} />
        <meshStandardMaterial color="#101b2c" roughness={0.42} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.085]}>
        <boxGeometry args={[0.027, TABLE_HEIGHT - 0.14, 0.035]} />
        <meshStandardMaterial color="#a9f5ff" emissive="#28d8ff" emissiveIntensity={1.65} />
      </mesh>
      <mesh position={[0, TABLE_HEIGHT / 2 - 0.08, 0.09]}><boxGeometry args={[TABLE_WIDTH - 0.15, 0.025, 0.035]} /><meshStandardMaterial color="#4edfff" emissive="#28d8ff" emissiveIntensity={1.15} /></mesh>
      <mesh position={[0, -TABLE_HEIGHT / 2 + 0.08, 0.09]}><boxGeometry args={[TABLE_WIDTH - 0.15, 0.025, 0.035]} /><meshStandardMaterial color="#4edfff" emissive="#28d8ff" emissiveIntensity={1.15} /></mesh>
      <mesh position={[-TABLE_WIDTH / 2 + 0.08, 0, 0.09]}><boxGeometry args={[0.025, TABLE_HEIGHT - 0.14, 0.035]} /><meshStandardMaterial color="#4edfff" emissive="#28d8ff" emissiveIntensity={1.15} /></mesh>
      <mesh position={[TABLE_WIDTH / 2 - 0.08, 0, 0.09]}><boxGeometry args={[0.025, TABLE_HEIGHT - 0.14, 0.035]} /><meshStandardMaterial color="#4edfff" emissive="#28d8ff" emissiveIntensity={1.15} /></mesh>
      <mesh position={[0, 0, -0.42]}><boxGeometry args={[10.3, 0.16, 0.36]} /><meshStandardMaterial color="#18253a" roughness={0.32} metalness={0.65} /></mesh>
      <mesh position={[-3.5, -2.2, -0.34]}><boxGeometry args={[0.18, 0.38, 0.65]} /><meshStandardMaterial color="#1b2b43" metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[3.5, -2.2, -0.34]}><boxGeometry args={[0.18, 0.38, 0.65]} /><meshStandardMaterial color="#1b2b43" metalness={0.5} roughness={0.35} /></mesh>
      <Paddle ref={leftPaddle} color="#28d8ff" x={-PADDLE_X} />
      <Paddle ref={rightPaddle} color="#ff4566" x={PADDLE_X} />
      <mesh ref={ball} position={[0, 0, 0.39]} castShadow>
        <sphereGeometry args={[0.145, 32, 32]} />
        <meshPhysicalMaterial color="#f3f7ff" emissive="#e8f4ff" emissiveIntensity={0.8} roughness={0.13} metalness={0.12} clearcoat={1} clearcoatRoughness={0.06} />
      </mesh>
      <mesh ref={ballGlow} position={[0, 0, 0.36]}>
        <sphereGeometry args={[0.21, 20, 20]} />
        <meshBasicMaterial color="#d4f7ff" transparent opacity={0.13} />
      </mesh>
      <group ref={trail}>
        {Array.from({ length: 7 }, (_, index) => <mesh key={index} ref={(node) => { trailRefs.current[index] = node }}><sphereGeometry args={[0.1 - index * 0.007, 12, 12]} /><meshBasicMaterial color="#c8f5ff" transparent opacity={0.28 - index * 0.03} /></mesh>)}
      </group>
      {particleData.map((particle, index) => <mesh key={index} ref={(node) => { particleRefs.current[index] = node }} position={[particle.x, particle.y, particle.z]}><sphereGeometry args={[particle.size, 8, 8]} /><meshBasicMaterial color={index % 3 === 0 ? '#ff4566' : '#28d8ff'} transparent opacity={0.36} /></mesh>)}
      <pointLight position={[0, 0, 1]} intensity={1.6} color="#d9faff" distance={2.7} />
    </group>
  )
}

const Paddle = forwardRef<THREE.Group, { color: string; x: number }>(function Paddle({ color, x }, ref) {
  return (
    <group ref={ref} position={[x, 0, 0.27]}>
      <mesh position={[0, 0, -0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.12, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.05} metalness={0.5} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.37, -0.03]} castShadow>
        <cylinderGeometry args={[0.095, 0.11, 0.55, 18]} />
        <meshStandardMaterial color="#d9e8f2" metalness={0.64} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.018, 32]} />
        <meshStandardMaterial color="#eafaff" emissive={color} emissiveIntensity={0.3} metalness={0.12} roughness={0.25} />
      </mesh>
      <pointLight position={[0, 0, 0.22]} intensity={2.2} color={color} distance={2.2} />
    </group>
  )
})
