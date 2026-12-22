import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useLoader, useFrame } from '@react-three/fiber'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import heroUrl from '../assets/praxedes.glb'
import clipUrl from '../assets/clip.webp'
import snipUrl from '../assets/snip.webp'
import bossUrl from '../assets/boss.webp'
import { kit, city, isle, railModel, prop, lowrider, moustache, cyan, danger, chrome } from './art.js'
import { rails, track, clamp, step } from './game.js'

const { PI, sin, cos, abs, min, max } = Math
const gfx = {}
function model(name) {
  if (!gfx[name]) {
    if (name === 'car') gfx[name] = lowrider()
    else if (name === 'stache') gfx[name] = moustache()
    else gfx[name] = prop(name)
  }
  return gfx[name]
}
const inCar = (g) => g.mode !== 'menu' && g.x >= 116 && g.x < 239
const title = (g) => g.mode === 'menu' || g.mode === 'help'
const vector = new T.Vector3()

function Puppet({ g }) {
  const { scene, nodes: n } = useLoader(GLTFLoader, heroUrl)
  const marker = useRef()
  const shadow = useRef(),
    root = useRef(),
    car = useMemo(() => model('car').clone(), [])
  const float = useMemo(() => model('stache').clone(), [])
  useFrame(({ clock }) => {
    const t = title(g) || g.mode === 'won' ? clock.elapsedTime : g.clock,
      menu = title(g),
      drive = inCar(g) && !menu
    const win = g.mode === 'won',
      h = g.viewHeight,
      w = g.viewWidth,
      small = w / h <= 1.1
    const px = small ? 0.19 : w * 0.215
    const base = small ? min(h * 0.043, w * 0.098) : min(1.055, w * 0.062)
    const garageScale = small ? min(h * 0.0645, w * 0.123) : min(1.57, w * 0.075)
    const road = small ? -h * 0.226 : -h * 0.303
    const suspension = 0.036 * sin(t * PI * 4)
    const py = road + garageScale * 2.292 + suspension
    const run = !win && abs(g.v) > 0.4 && g.grounded && !g.dash,
      cycle = sin(t * 17),
      bounce = run ? abs(cycle) * 0.058 : 0.022 * sin(t * 3.8)
    const jump = !win && !g.grounded,
      dir = g.dir
    root.current.visible = win || !drive
    shadow.current.visible = menu || win || (g.grounded && !g.rail)
    const shadowSize = drive || menu ? 2.18 : 0.59
    shadow.current.scale.set(shadowSize, shadowSize * 0.56, 1)
    shadow.current.position.set(g.x, g.y + 0.081, g.z)
    if (menu) {
      shadow.current.position.set(px, road + 0.04, 0)
      shadow.current.scale.set(garageScale * 4.04, garageScale * 2.16, 1)
    }
    if (win) shadow.current.position.set(g.x, 0.09, 0)
    marker.current.visible = !menu && !win && !drive && g.grounded
    marker.current.position.set(g.x, g.y + 0.095, g.z)
    marker.current.scale.setScalar(0.67 + abs(sin(t * PI * 2)) * 0.066)
    if (menu) {
      root.current.scale.setScalar(base)
      root.current.position.set(px + 0.24 * garageScale, py + base * 3.363, 0.08)
      root.current.rotation.set(0, -0.37 + 0.034 * sin(t * 1.3), 0.035)
      car.position.set(px, road + suspension, 0.06)
      car.scale.setScalar(garageScale)
      car.rotation.set(0, 0.49 + 0.016 * sin(t * 0.86), 0)
      float.scale.setScalar(0.426 * base)
      float.rotation.set(0, 0.2, 0.21 * sin(2 * t))
    } else {
      const s = win ? 0.91 : 0.441
      const feet = win ? 0.12 : g.y
      const blink = g.invul > 0 && !win ? 0.12 * abs(sin(t * 25)) : 0
      root.current.position.set(g.x, feet + s * 3.46 + bounce + blink, g.z)
      root.current.scale.setScalar(s)
      let lean = run ? -dir * 0.12 : 0
      if (g.flight) lean = -dir * 0.55
      if (g.dash > 0) lean = -dir * 0.91
      if (win) lean = 0
      if (g.latch) lean = 0.63
      root.current.rotation.set(g.smash ? g.clock * 21 : 0, win ? -0.3 : dir * 0.99, lean)
      car.scale.setScalar(0.616)
      car.position.set(g.x, g.y + 0.02 + abs(sin(g.clock * 2 * PI)) * 0.042, g.z)
      car.rotation.set(
        0,
        PI - 0.14,
        g.rail
          ? Math.atan2(track(g.x + 0.09).y - track(g.x).y, 0.09) * 0.77
          : clamp(g.vy * 0.016, -0.22, 0.19),
      )
      float.position.set(g.boss.x, 1.9 + 0.32 * sin(t * 3), 0)
      float.scale.setScalar(0.66)
    }
    car.visible = menu || drive
    float.visible = !menu && !g.boss.hp && !win
    n.Shades.visible = (menu || g.glasses) && !win
    n.Moustache.visible = win
    n.Head.scale.setScalar(menu ? 0.91 : 1.02)
    const look = win ? 0.24 : -dir * 0.39
    n.Head.rotation.set(
      menu ? 0.085 + 0.04 * sin(t * 2) : 0,
      menu ? -0.05 + 0.08 * cos(t) : look,
      menu ? 0.11 + 0.05 * sin(t * 2) : 0,
    )
    for (const d of [-1, 1]) {
      const arm = d === -1 ? n.ArmL : n.ArmR,
        leg = d === -1 ? n.LegL : n.LegR
      let swing = jump ? -0.4 : 0.12
      let spread = jump ? 1.59 : 0.23
      let stride = jump ? d * 1.04 : 0
      if (run) {
        swing = cycle * d * 1.1
        stride = -cycle * d * 0.91
      }
      if (g.kick && d === 1) stride = -1.55
      if (win) {
        spread = 2.3 + 0.19 * sin(t * 6)
        stride = d * 0.17
      }
      if (menu) {
        swing = d === -1 ? -0.31 : -0.11
        spread = 0.078
        stride = d * 0.14
      }
      arm.rotation.set(swing, 0, d * spread)
      leg.rotation.set(stride, 0, d * (menu ? 0.213 : 0.045))
    }
  })
  return (
    <>
      <mesh ref={shadow} rotation-x={-PI / 2}>
        <circleGeometry args={[1, 36]} />
        <meshBasicMaterial color="#020407" opacity={0.62} transparent depthWrite={false} />
      </mesh>
      <mesh ref={marker} rotation-x={-PI / 2}>
        <ringGeometry args={[0.88, 1, 48]} />
        <meshBasicMaterial color={cyan} transparent opacity={0.92} depthWrite={false} />
      </mesh>
      <group ref={root}>
        <primitive object={scene} />
      </group>
      <primitive object={car} />
      <primitive object={float} />
    </>
  )
}

function Background({ g }) {
  const towns = useMemo(() => [city(0), city(1), city(2)], [])
  useFrame(() => {
    towns.forEach((o, i) => {
      o.visible = !title(g) && g.stage === i
      if (!o.visible) return
      const offset = ((g.cx * 0.24 + 13) % 26) - 13
      const bass = Math.pow(Math.max(0, cos(g.clock * 4 * PI)), 4)
      o.position.set(g.cx - offset, g.cy - 3.3 + bass * 0.105, -8.8)
      o.rotation.z = g.flash * 0.18 * sin(g.clock * 11)
      o.scale.y = 1 + bass * 0.024 + g.flash * 0.18
      const bank = o.getObjectByName('subs')
      if (bank) bank.scale.z = 1 + bass * 0.079
    })
  })
  return (
    <>
      {towns.map((o) => (
        <primitive key={o.id} object={o} />
      ))}
    </>
  )
}
function ballModel() {
  // Pentagonal patches sit at the twelve vertices of an icosahedron.
  const k = kit(),
    ico = new T.IcosahedronGeometry(1, 0),
    p = ico.attributes.position,
    seen = new Set()
  k.ball('#fff9df', 0, 0, 0, 0.54)
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i)
    const id = v.toArray().join(',')
    if (seen.has(id)) continue
    seen.add(id)
    const m = new T.Mesh(
      new T.CircleGeometry(0.147, 5),
      new T.MeshBasicMaterial({ color: '#101126', side: T.DoubleSide }),
    )
    m.position.copy(v).multiplyScalar(0.544)
    m.lookAt(v)
    k.group.add(m)
  }
  return k.done()
}
function course(g, textures) {
  const root = new T.Group(),
    updaters = []
  const put = (obj, x, y, z = 0, update) => {
    root.add(obj)
    obj.position.set(x, y, z)
    updaters.push(() => {
      obj.visible = abs(x - g.cx) < g.viewWidth * 0.75 + 15
      if (obj.visible && update) update(obj)
    })
    return obj
  }
  const enemy = (i, s) => {
    const m = new T.SpriteMaterial({ map: textures[i], transparent: true, depthWrite: false })
    const sprite = new T.Sprite(m)
    sprite.scale.set(s, s, 1)
    return sprite
  }
  for (const b of g.ground) {
    put(isle(b.r - b.x, b.type), (b.r + b.x) / 2, b.y, 0, (o) => {
      o.position.y = b.y + (b.crack > 0 ? 0.06 * sin(g.clock * 48) : 0)
      o.visible = b.crack === 0 || b.crack > 2
    })
  }
  for (const [a, b] of rails) root.add(railModel(a, b))
  for (const d of g.drums)
    put(model('drum').clone(), d.x, d.y, 0, (o) => {
      const bounce = d.last && g.clock - d.last < 0.33
      o.scale.y = bounce ? 1 + 0.44 * sin((g.clock - d.last) * 26) : 1 + 0.17 * cos(g.clock * PI * 4)
    })
  for (const b of g.walls)
    put(model('wall').clone(), b.x, 0, 0, (o) => {
      o.visible = !b.broken
    })
  for (const h of g.hooks) {
    const hook = put(model('stache').clone(), h.x, h.y, 0, (o) => {
      o.position.x = h.x - (g.latch === h ? g.pull * 1.6 : 0)
      o.position.y = h.y + (g.latch === h ? -0.7 * g.pull : sin(g.clock * 4) * 0.25)
      o.scale.x = 1 + (g.latch === h ? g.pull * 0.5 : 0)
    })
    const hoop = new T.Mesh(new T.TorusGeometry(1.42, 0.085, 8, 36), new T.MeshBasicMaterial({ color: cyan }))
    hoop.position.z = -0.35
    hook.add(hoop)
  }
  for (const a of g.items)
    put(model(a.kind).clone(), a.x, a.y, a.z, (o) => {
      o.visible = !a.got
      o.rotation.y = sin(g.clock * 3 + a.x) * 0.53
      o.position.y = a.y + sin(g.clock * 4 + a.x) * 0.097
    })
  for (const e of g.enemies) {
    const saw = e.kind === 'saw',
      snip = e.kind === 'snip'
    const foe = snip ? 1 : 0
    put(saw ? model('saw').clone() : enemy(foe, 1.62), e.x, e.y + 0.69, saw ? track(e.x).z : 0, (o) => {
      o.visible = !e.dead
      o.position.x = e.x
      o.position.y = e.y + 0.69
      if (saw) o.rotation.z = -g.clock * 9
      else {
        o.material.color.set(e.mode === 'aim' ? danger : 'white')
        o.material.rotation = 0.08 * sin(g.clock * 6)
      }
    })
  }
  const pitch = kit()
  pitch.block('#424b4a', 318, -0.08, 0, 26, 0.24, 3.6)
  for (let i = 0; i < 10; i++) pitch.box('#475352', 306 + i * 2.6, 0.051, 0, 1.3, 0.02, 3.5)
  for (let i = 0; i < 9; i++) pitch.box('#dae9ff', 321 + i * 0.57, 2, -1.46, 0.042, 4, 0.04)
  for (let i = 0; i < 8; i++) pitch.box('#dae9ff', 323.3, 0.5 + i * 0.5, -1.45, 4.61, 0.044, 0.048)
  for (const x of [321, 325.6]) pitch.block('#fff', x, 2, -1.2, 0.16, 4.3, 0.16)
  pitch.block('#fff', 323.3, 4.12, -1.2, 4.8, 0.16, 0.16)
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 37; i++) {
      const x = 304 + i * 0.75 + row * 0.19,
        y = 0.52 + row * 0.63 + 0.12 * sin(23 * i),
        z = -3 - row * 0.56
      const jersey = ['#243138', '#637276', '#192329', '#9ba5ab'][(i * 7 + row) % 4]
      pitch.ball(jersey, x, y, z, 0.34, 0.46, 0.35)
      pitch.ball('#111820', x, y + 0.45, z, 0.31)
      pitch.ball(jersey, x, y + 0.58, z, 0.33, 0.22, 0.32)
      for (const d of [-1, 1]) {
        pitch.ball('#fffbe8', x + 0.112 * d, y + 0.43, z + 0.269, 0.049, 0.085, 0.053)
        pitch.ball(jersey, x + 0.34 * d, y + 0.26, z, 0.096, 0.29, 0.12, -d * 0.51)
      }
    }
  for (let i = 0; i < 6; i++) {
    const x = 305 + i * 4
    pitch.box('#22292c', x, 2, -4.7, 0.08, 4, 0.08)
    pitch.box(i % 2 ? chrome : cyan, x + 0.71, 3.71, -4.7, 1.42, 0.85, 0.08)
    pitch.shape('gem', '#0d1013', x + 0.71, 3.71, -4.6, 0.28, 0.28, 0.09)
  }
  root.add(pitch.done())
  put(enemy(2, 3.88), 323, 1.42, 0, (o) => {
    o.visible = !!g.boss.hp
    o.position.set(g.boss.x, g.boss.y + 1.4, 0)
    o.material.rotation = g.boss.hit ? 0.43 : sin(g.clock * 5) * 0.097
  })
  for (let i = 0; i < 4; i++) {
    for (const pinkBall of [false, true]) {
      put(pinkBall ? ballModel() : model('saw').clone(), 320, 0, 0, (o) => {
        const b = g.shots[i]
        o.visible = !!b && b.pink === pinkBall
        if (o.visible) {
          o.position.set(b.x, b.y + (b.back ? (b.x - 315) * 0.13 : 0), 0.24)
          o.rotation.z = g.clock * 7
        }
      })
    }
  }
  root.userData.tick = () => {
    for (const fn of updaters) fn()
  }
  return root
}
function Course({ g }) {
  const maps = useLoader(T.TextureLoader, [clipUrl, snipUrl, bossUrl])
  const level = useMemo(() => {
    for (const t of maps) t.colorSpace = T.SRGBColorSpace
    return course(g, maps)
  }, [g, maps])
  useFrame(() => {
    level.visible = !title(g)
    if (level.visible) level.userData.tick()
  })
  return <primitive object={level} />
}
function FX({ g }) {
  const mesh = useRef(),
    dummy = useMemo(() => new T.Object3D(), []),
    color = useMemo(() => new T.Color(), [])
  useFrame(() => {
    let i = 0
    const add = (x, y, z, s, c) => {
      if (i >= 384) return
      dummy.position.set(x, y, z)
      dummy.scale.setScalar(s)
      dummy.rotation.set(x, y, z)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
      mesh.current.setColorAt(i++, color.set(c))
    }
    if (!title(g)) {
      for (const p of g.particles) add(p.x, p.y, p.z, 0.26 * p.t, p.color)
      for (const p of g.trail) {
        const age = (g.clock - p.born) / 0.22
        for (let j = 0; j < 5; j++)
          add(
            p.x,
            p.y + j * 0.145 - 0.38,
            p.z,
            (1 - age) * 0.26,
            [chrome, cyan, '#edfafa', cyan, '#14728a'][j],
          )
      }
    }
    mesh.current.count = i
    mesh.current.instanceMatrix.needsUpdate = true
    if (i) mesh.current.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[null, null, 384]} frustumCulled={false}>
      <octahedronGeometry />
      <meshBasicMaterial />
    </instancedMesh>
  )
}
function Rig({ g, onTick }) {
  const acc = useRef(0),
    light = useRef(),
    fog = useRef()
  useFrame(({ camera, size }, dt) => {
    acc.current += min(dt, 0.1)
    while (acc.current >= 1 / 120) {
      step(g, 1 / 120)
      acc.current -= 1 / 120
    }
    const aspect = size.width / size.height,
      menu = title(g),
      duel = g.boss.mode === 'battle',
      win = g.mode === 'won'
    let h = max(11.65, 16 / aspect) + (g.flight ? 3 : 0)
    if (menu) h = max(11.6, 9.6 / aspect)
    if (win) h = max(8.2, 5.8 / aspect)
    g.viewHeight = h
    g.viewWidth = h * aspect
    let x = g.x + min(5.2, g.viewWidth * 0.191),
      y = max(2.82, g.y + 1.32)
    if (menu) {
      x = 0
      y = 0
    } else if (win) {
      x = g.x + (aspect < 1.1 ? 0 : 2.65)
      y = aspect < 1.1 ? 0.04 : 2.2
    } else if (duel) {
      x = 316
      y = 3.2
    }
    const snap = menu || g.cx === undefined || abs(x - g.cx) > 17 || g.snap
    const lerp = snap ? 1 : 1 - Math.exp(-dt * 8.5)
    g.snap = false
    g.cx = snap ? x : g.cx + lerp * (x - g.cx)
    g.cy = snap ? y : g.cy + (y - g.cy) * lerp
    const desired = max(duel && !win ? 23 / aspect : 0, h) * 1.45 + (menu ? 0 : g.z * 0.87)
    g.distance = snap ? desired : g.distance + (desired - g.distance) * lerp
    const kick = g.shake * (Math.random() - 0.5)
    camera.position.set(g.cx + kick, g.cy + g.distance * (menu ? 0.035 : 0.123) + kick, g.distance)
    camera.lookAt(vector.set(g.cx, g.cy, 0))
    camera.rotateZ(g.rail ? sin(g.x * 0.42) * 0.057 : g.dash * 0.16)
    fog.current.near = g.distance + 3
    fog.current.far = g.distance + 32
    light.current.intensity = 2.52 + g.flash * 6
    onTick()
  }, -1)
  return (
    <>
      <fog ref={fog} attach="fog" args={['#10191f', 20, 50]} />
      <hemisphereLight args={['#e2f2ff', '#8c8785', 0.83]} />
      <directionalLight ref={light} position={[-6, 7, 7]} color="#f4faff" />
      <directionalLight position={[5, 4, -5]} color="#bcfaff" intensity={5.1} />
      <directionalLight position={[-6, 2, -3]} color="#87ddff" intensity={1.72} />
    </>
  )
}
export default function Stage({ g, onTick }) {
  return (
    <Canvas
      dpr={[1, 1.65]}
      flat
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 38, near: 0.1, far: 145 }}
    >
      <Rig g={g} onTick={onTick} />
      <Suspense fallback={null}>
        <Background g={g} />
        <Puppet g={g} />
        <Course g={g} />
        <FX g={g} />
      </Suspense>
    </Canvas>
  )
}
