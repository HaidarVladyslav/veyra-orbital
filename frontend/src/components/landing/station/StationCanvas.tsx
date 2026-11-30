import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { MODULES, type ModuleId } from './modules'

/*
 * @react-three/fiber 9.x (latest stable) still creates a `THREE.Clock` in its store, which three r183+
 * reports as deprecated on every Canvas mount. It's harmless and not in our code, so drop exactly that
 * message and forward everything else unchanged. Remove once R3F switches to `THREE.Timer` (v10).
 */
const forwardConsole = THREE.getConsoleFunction()
THREE.setConsoleFunction((type: 'log' | 'warn' | 'error', message: string, ...params: unknown[]) => {
  if (type === 'warn' && message.startsWith('THREE.Clock: This module has been deprecated')) return
  if (forwardConsole) forwardConsole(type, message, ...params)
  else console[type](message, ...params)
})

export type FocusRequest = { id: ModuleId; n: number } | null

export type StationCanvasProps = {
  active: ModuleId | null
  focus: FocusRequest
  running: boolean
  reduceMotion: boolean
  onHover: (id: ModuleId | null) => void
  onSelect: (id: ModuleId | null) => void
  /** DOM overlays positioned every frame from projected 3D anchors */
  hotspots: RefObject<Partial<Record<ModuleId, HTMLElement | null>>>
  card: RefObject<HTMLElement | null>
}

type Interaction = { yaw: number; pitch: number; vel: number; dragging: boolean; moved: boolean; target: { yaw: number; pitch: number } | null }

export default function StationCanvas(props: StationCanvasProps) {
  const interaction = useRef<Interaction>({ yaw: 0.55, pitch: 0.28, vel: 0, dragging: false, moved: false, target: null })

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 40, near: 0.1, far: 200 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      frameloop={props.running ? 'always' : 'never'}
      // Vertical swipes keep scrolling the page; horizontal drags rotate the station
      style={{ touchAction: 'pan-y' }}
      onPointerMissed={() => !interaction.current.moved && props.onSelect(null)}
      fallback={<p className="p-6 text-center text-neutral-400">3D view isn’t available on this device — pick a module below.</p>}
    >
      <CameraRig />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#c7d2fe', '#1d4ed8', 0.7]} />
      <directionalLight position={[6, 5, 8]} intensity={2.4} />
      <Starfield />
      <Earth spin={!props.reduceMotion} />
      <Station {...props} interaction={interaction} />
    </Canvas>
  )
}

/** Keeps the whole station in frame for any aspect ratio (phones get a more distant camera). */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  useLayoutEffect(() => {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const aspect = size.width / size.height
    // Portrait screens: let the outer solar wings crop slightly so the station reads larger
    const fitWidth = aspect < 1 ? 16 : 19
    const dist = Math.max(11 / (2 * t), fitWidth / (2 * t * aspect))
    camera.position.set(0, dist * 0.1, dist)
    camera.lookAt(0, -0.3, 0)
    camera.updateProjectionMatrix()
  }, [camera, size])
  return null
}

function Starfield() {
  const geometry = useMemo(() => {
    // Seeded so the sky is identical on every render
    let seed = 11
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const pts = new Float32Array(900 * 3)
    for (let i = 0; i < 900; i++) {
      const theta = rand() * Math.PI * 2
      const z = rand() * 2 - 1
      const r = 60 + rand() * 40
      const xy = Math.sqrt(1 - z * z) * r
      pts.set([Math.cos(theta) * xy, Math.sin(theta) * xy, z * r], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pts, 3))
    return g
  }, [])
  return (
    <points geometry={geometry}>
      <pointsMaterial size={0.18} color="#ffffff" sizeAttenuation transparent opacity={0.8} />
    </points>
  )
}

function Earth({ spin }: { spin: boolean }) {
  const ref = useRef<THREE.Mesh>(null!)
  useFrame((_, dt) => {
    if (spin) ref.current.rotation.y += dt * 0.01
  })
  return (
    <group position={[0, -40, -12]}>
      <mesh ref={ref}>
        <sphereGeometry args={[27, 64, 32]} />
        <meshStandardMaterial color="#2563eb" emissive="#1e3a8a" emissiveIntensity={0.5} roughness={0.8} />
      </mesh>
      <mesh scale={1.03}>
        <sphereGeometry args={[27, 64, 32]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.35} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  )
}

/* ─────────────────────────── Station ─────────────────────────── */

type Mats = { hull: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial }
const HIGHLIGHT = new THREE.Color('#6366f1')

const glassMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: '#38bdf8', emissiveIntensity: 0.6, metalness: 0.2, roughness: 0.1 })
const lightMat = new THREE.MeshBasicMaterial({ color: '#fde68a' })
const panelMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', emissive: '#1e40af', emissiveIntensity: 0.25, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide })
const trussMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.4 })

/** A hoverable/selectable part of the station with its own (highlightable) materials. */
function Module({
  id,
  active,
  onHover,
  onSelect,
  interaction,
  children,
}: {
  id: ModuleId
  active: ModuleId | null
  onHover: (id: ModuleId | null) => void
  onSelect: (id: ModuleId) => void
  interaction: RefObject<Interaction>
  children: (m: Mats) => ReactNode
}) {
  const mats = useMemo<Mats>(
    () => ({
      hull: new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.45, roughness: 0.35, emissive: HIGHLIGHT, emissiveIntensity: 0 }),
      dark: new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.4, emissive: HIGHLIGHT, emissiveIntensity: 0 }),
    }),
    [],
  )
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])

  const glow = useRef(0)
  useFrame((_, dt) => {
    glow.current = THREE.MathUtils.damp(glow.current, active === id ? 1 : 0, 12, dt)
    mats.hull.emissiveIntensity = glow.current * 0.9
    mats.dark.emissiveIntensity = glow.current * 0.9
  })

  return (
    <group
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        onHover(id)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        onHover(null)
        document.body.style.cursor = ''
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (!interaction.current.moved) onSelect(id)
      }}
    >
      {children(mats)}
    </group>
  )
}

const tmp = new THREE.Vector3()
const nrm = new THREE.Vector3()
const toCam = new THREE.Vector3()

function Station({ active, focus, reduceMotion, onHover, onSelect, hotspots, card, interaction }: StationCanvasProps & { interaction: RefObject<Interaction> }) {
  const group = useRef<THREE.Group>(null!)
  const ring = useRef<THREE.Group>(null!)
  const gl = useThree((s) => s.gl)

  // Drag to rotate (horizontal = yaw; mouse vertical = limited pitch), with inertia.
  useEffect(() => {
    const el = gl.domElement
    const r = interaction.current
    let pointer: number | null = null
    let lastX = 0
    let lastY = 0
    let travel = 0
    const down = (e: PointerEvent) => {
      pointer = e.pointerId
      lastX = e.clientX
      lastY = e.clientY
      travel = 0
      r.dragging = true
      r.moved = false
      r.vel = 0
      r.target = null
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      travel += Math.abs(dx) + Math.abs(dy)
      if (travel > 6) r.moved = true
      r.yaw += dx * 0.008
      r.vel = dx * 0.008
      if (e.pointerType === 'mouse') r.pitch = THREE.MathUtils.clamp(r.pitch + dy * 0.005, -0.6, 0.9)
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return
      pointer = null
      r.dragging = false
      if (reduceMotion) r.vel = 0
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl, interaction, reduceMotion])

  // Turn the station so the requested module faces the camera.
  useEffect(() => {
    if (!focus) return
    interaction.current.target = { ...MODULES.find((m) => m.id === focus.id)!.view }
    interaction.current.vel = 0
  }, [focus, interaction])

  useFrame(({ camera, size }, dt) => {
    const r = interaction.current

    // ── Rotation ──
    if (r.target) {
      const diff = THREE.MathUtils.euclideanModulo(r.target.yaw - r.yaw + Math.PI, Math.PI * 2) - Math.PI
      if (reduceMotion) {
        r.yaw += diff
        r.pitch = r.target.pitch
        r.target = null
      } else {
        r.yaw = THREE.MathUtils.damp(r.yaw, r.yaw + diff, 5, dt)
        r.pitch = THREE.MathUtils.damp(r.pitch, r.target.pitch, 5, dt)
        if (Math.abs(diff) < 0.002) r.target = null
      }
    } else if (!r.dragging) {
      r.yaw += r.vel
      r.vel *= Math.pow(0.9, dt * 60)
      if (!reduceMotion && !active && Math.abs(r.vel) < 0.0005) r.yaw += dt * 0.12
    }
    group.current.rotation.set(r.pitch, r.yaw, 0)
    if (!reduceMotion) ring.current.rotation.x += dt * 0.15
    group.current.updateMatrixWorld()

    // ── Project anchors to screen for DOM hotspots + card ──
    let activeX = 0
    let activeY = 0
    for (const m of MODULES) {
      tmp.set(...m.anchor).applyMatrix4(group.current.matrixWorld)
      nrm.set(...m.normal).applyQuaternion(group.current.quaternion)
      const facing = nrm.dot(toCam.copy(camera.position).sub(tmp).normalize())
      tmp.project(camera)
      const x = (tmp.x * 0.5 + 0.5) * size.width
      const y = (-tmp.y * 0.5 + 0.5) * size.height
      if (m.id === active) {
        activeX = x
        activeY = y
      }
      const el = hotspots.current?.[m.id]
      if (el) {
        el.style.transform = `translate(${x}px, ${y}px)`
        const front = facing > -0.15 || m.id === 'solar'
        el.style.opacity = front ? '1' : '0.2'
        el.style.pointerEvents = front ? 'auto' : 'none'
      }
    }

    const c = card.current
    if (c) {
      if (!active || size.width < 640) {
        // Phones: the card is docked by CSS
        c.style.left = ''
        c.style.top = ''
      } else {
        const w = c.offsetWidth
        const h = c.offsetHeight
        const left = activeX < size.width / 2 ? activeX + 28 : activeX - 28 - w
        c.style.left = `${THREE.MathUtils.clamp(left, 12, size.width - w - 12)}px`
        c.style.top = `${THREE.MathUtils.clamp(activeY - h / 2, 12, size.height - h - 12)}px`
      }
    }
  })

  const moduleProps = { active, onHover, onSelect: (id: ModuleId) => onSelect(id), interaction }

  return (
    <group ref={group}>
      {/* Truss + core (structure, not interactive) */}
      <mesh material={trussMat}>
        <boxGeometry args={[14, 0.16, 0.16]} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} material={trussMat}>
        <cylinderGeometry args={[0.75, 0.75, 2.6, 32]} />
      </mesh>
      {[-1.9, 1.9].map((x) => (
        <mesh key={x} position={[x, 0, 0]} material={trussMat}>
          <sphereGeometry args={[0.55, 24, 16]} />
        </mesh>
      ))}

      {/* Habitat ring — cabins */}
      <Module id="cabins" {...moduleProps}>
        {(m) => (
          <group ref={ring}>
            <mesh rotation={[0, Math.PI / 2, 0]} material={m.hull}>
              <torusGeometry args={[2.5, 0.32, 16, 72]} />
            </mesh>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} rotation={[(i * Math.PI) / 2, 0, 0]} position={[0, 0, 0]} material={m.dark}>
                <cylinderGeometry args={[0.07, 0.07, 5, 8]} />
              </mesh>
            ))}
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2 + Math.PI / 12
              return [-0.31, 0.31].map((x) => (
                <mesh key={`${i}${x}`} position={[x, Math.cos(a) * 2.5, Math.sin(a) * 2.5]} material={lightMat}>
                  <sphereGeometry args={[0.06, 8, 6]} />
                </mesh>
              ))
            })}
          </group>
        )}
      </Module>

      {/* Cupola — faces Earth */}
      <Module id="cupola" {...moduleProps}>
        {(m) => (
          <group position={[0.6, -0.8, 0]}>
            <mesh material={m.dark}>
              <cylinderGeometry args={[0.55, 0.6, 0.3, 24]} />
            </mesh>
            <mesh position={[0, -0.15, 0]} rotation={[Math.PI, 0, 0]} material={glassMat}>
              <sphereGeometry args={[0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          </group>
        )}
      </Module>

      {/* Research lab */}
      <Module id="lab" {...moduleProps}>
        {(m) => (
          <group position={[1.9, 0, 1.65]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={m.hull}>
              <cylinderGeometry args={[0.55, 0.55, 2.3, 24]} />
            </mesh>
            {[-0.6, 0.2, 1].map((z) => (
              <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} material={m.dark}>
                <cylinderGeometry args={[0.58, 0.58, 0.1, 24]} />
              </mesh>
            ))}
            <mesh position={[0, 0, 1.15]} material={m.hull}>
              <sphereGeometry args={[0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          </group>
        )}
      </Module>

      {/* Galley & lounge */}
      <Module id="galley" {...moduleProps}>
        {(m) => (
          <group position={[-1.9, 0, 1.5]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={m.hull}>
              <cylinderGeometry args={[0.6, 0.6, 2, 24]} />
            </mesh>
            <mesh position={[0.6, 0, 0.1]} material={lightMat}>
              <boxGeometry args={[0.04, 0.22, 1.3]} />
            </mesh>
            <mesh position={[-0.6, 0, 0.1]} material={lightMat}>
              <boxGeometry args={[0.04, 0.22, 1.3]} />
            </mesh>
          </group>
        )}
      </Module>

      {/* Airlock */}
      <Module id="airlock" {...moduleProps}>
        {(m) => (
          <group position={[-1.9, 0, -1.1]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={m.hull}>
              <cylinderGeometry args={[0.38, 0.38, 1, 20]} />
            </mesh>
            <mesh position={[0, 0, -0.52]} material={m.dark}>
              <torusGeometry args={[0.3, 0.06, 8, 24]} />
            </mesh>
          </group>
        )}
      </Module>

      {/* Docking port with a docked capsule */}
      <Module id="dock" {...moduleProps}>
        {(m) => (
          <group position={[1.9, 0, -0.9]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={m.dark}>
              <cylinderGeometry args={[0.32, 0.32, 0.7, 20]} />
            </mesh>
            <mesh position={[0, 0, -0.75]} rotation={[-Math.PI / 2, 0, 0]} material={m.hull}>
              <cylinderGeometry args={[0.32, 0.45, 0.8, 24]} />
            </mesh>
            <mesh position={[0, 0, -1.4]} rotation={[-Math.PI / 2, 0, 0]} material={m.hull}>
              <coneGeometry args={[0.32, 0.5, 24]} />
            </mesh>
          </group>
        )}
      </Module>

      {/* Solar arrays */}
      <Module id="solar" {...moduleProps}>
        {(m) =>
          [-1, 1].map((side) =>
            [4.4, 6.2].map((x) => (
              <group key={`${side}${x}`} position={[side * x, 0, 0]}>
                {[1, -1].map((dir) => (
                  <group key={dir} position={[0, dir * 1.9, 0]}>
                    <mesh material={panelMat}>
                      <boxGeometry args={[1.5, 3.2, 0.04]} />
                    </mesh>
                    <mesh material={m.dark}>
                      <boxGeometry args={[1.56, 0.05, 0.06]} />
                    </mesh>
                  </group>
                ))}
                <mesh material={m.dark}>
                  <boxGeometry args={[0.08, 7.2, 0.08]} />
                </mesh>
              </group>
            )),
          )
        }
      </Module>
    </group>
  )
}
