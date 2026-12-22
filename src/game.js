import { groove, sound } from './audio.js'

export const acts = ['Batidão na Paulista', 'Baile no asfalto', 'Final de rua']
const { sin, cos, PI, abs, min, max } = Math
export const clamp = (v, a, b) => max(a, min(b, v))
export const start = [0, 116, 239],
  end = 326
export const rails = [
  [131, 161],
  [167, 194],
  [200, 225],
]
// Elevation and depth are shared by the rider, rail mesh, notes and obstacles.
export function track(x) {
  const [a, b] = rails.find(([l, r]) => x >= l && x <= r) ?? [x, x + 1]
  const t = (x - a) / (b - a)
  return { y: 1.1 + sin(PI * t) * (1.6 + 1.65 * sin(PI * 3 * t)), z: sin(t * PI * 2) * 2.8 }
}
export function newWorld() {
  const ground = [],
    items = [],
    enemies = [],
    drums = [],
    hooks = [],
    walls = []
  const floor = (x, r, y = 0, type = 'isle', amp = 0) =>
    ground.push({ x, r, y, base: y, type, amp, crack: 0 })
  const notes = (x, y, n, h = 0, step = 1.27) => {
    for (let i = 0; i < n; i++)
      items.push({ x: x + i * step, y: y + h * sin((PI * i) / (n - 1)), z: 0, kind: 'note' })
  }
  const enemy = (x, y = 0, kind = 'clip') =>
    enemies.push({ x, y, base: y, home: x, kind, mode: 'idle', timer: 0 })
  const hook = (x, y, to, ty) => hooks.push({ x, y, to, ty })
  const drum = (x, y = 0) => drums.push({ x, y })
  // First street teaches the glass dash. A drum feeds a chain of slingshots.
  floor(-9, 19)
  floor(22, 31, 0.5)
  floor(36, 43, 1.3)
  floor(58, 67)
  floor(69, 75, 1, 'lift', 1)
  floor(79, 85, 2.2)
  floor(105, 132)
  floor(16.6, 19.6, 2.2, 'roof')
  floor(26, 30, 3.2, 'roof')
  floor(62, 65, 2.8, 'roof')
  items.push({ x: 5.7, y: 1, kind: 'glasses', z: 0 })
  walls.push({ x: 10, y: 0 }, { x: 60.8, y: 0 }, { x: 124, y: 0 })
  enemy(13.7)
  enemy(17)
  enemy(27, 0.5)
  enemy(38, 4.9, 'snip')
  enemy(64)
  enemy(81, 2.2)
  enemy(111)
  drum(30, 0.5)
  drum(42, 1.3)
  drum(84, 2.2)
  hook(46, 5.3, 59, 1)
  hook(88, 6.3, 98, 5.8)
  hook(98, 5.8, 108, 1)
  notes(2, 1, 3)
  notes(11.5, 1, 5)
  notes(18.2, 1.6, 5, 2.6)
  notes(24, 1.6, 5, 3.2)
  notes(30.8, 3.7, 6, 3.2)
  notes(38, 2.3, 4)
  notes(62, 4, 4)
  notes(69, 3, 5, 1.6)
  notes(78, 3.3, 5, 1)
  notes(107, 1, 6)
  for (const h of hooks)
    for (let i = 1; i <= 7; i++) {
      const p = flightPoint(h, i / 8)
      items.push({ ...p, y: p.y + 0.8, kind: 'note' })
    }
  // The elevated line: jumping over saws or smashing them keeps the groove alive.
  floor(160, 168)
  floor(193, 201)
  floor(224, 250)
  for (const [a, b] of rails) {
    for (let x = a + 0.8; x < b; x += 1.48) {
      const { y, z } = track(x)
      items.push({ x, y: y + 0.95, z, kind: 'note' })
    }
    for (let x = a + 9; x < b - 2; x += 11) enemy(x, track(x).y, 'saw')
  }
  drum(164)
  drum(197)
  enemy(231)
  enemy(235)
  walls.push({ x: 228, y: 0 })
  // Percussion bridge, then arena.
  floor(253, 261, 1, 'crack')
  floor(262, 269, 2, 'crack')
  floor(272, 280, 1, 'crack')
  floor(283, 289, 2, 'lift', 1.5)
  floor(305, 332)
  drum(249)
  drum(277, 1)
  drum(288, 2)
  hook(292, 6, 307, 1)
  enemy(264, 5.5, 'snip')
  enemy(284, 5.6, 'snip')
  notes(240, 1, 7, 1)
  notes(251, 4.4, 6, 2)
  notes(261, 4, 6, 1)
  notes(271, 3, 6, 1)
  notes(281, 5, 6, 1)
  for (const [x, y] of [
    [28.5, 5.1],
    [173, 7.1],
    [266, 6.4],
  ])
    items.push({ x, y, z: 0, kind: 'medal' })
  return {
    mode: 'menu',
    ground,
    items,
    enemies,
    drums,
    hooks,
    walls,
    particles: [],
    trail: [],
    shots: [],
    rail: false,
    x: 0,
    y: 0,
    z: 0,
    v: 0,
    vy: 0,
    dir: 1,
    grounded: true,
    grace: 0.1,
    air: true,
    jumpBuffer: 0,
    cool: 0,
    dash: 0,
    smash: false,
    invul: 0,
    shake: 0,
    clock: 0,
    beat: -1,
    streak: 0,
    chain: 0,
    points: 0,
    medals: 0,
    lives: 4,
    notes: 0,
    stage: 0,
    glasses: false,
    checkpoint: 0,
    respawn: 0,
    flash: 0,
    bubble: 0,
    tip: null,
    pressed: new Set(),
    held: new Set(),
    boss: { hp: 3, x: 323, y: 0, mode: 'waiting', tick: 0 },
    best: getBest(),
  }
}
function getBest() {
  try {
    return +localStorage.praxRecord || 0
  } catch {
    return 0
  }
}
// Keep level objects stable: Three's animation bindings refer to their identities.
export function restoreWorld(g) {
  const fresh = newWorld()
  for (const key of ['ground', 'walls', 'items', 'drums', 'hooks', 'enemies']) {
    fresh[key].forEach((data, i) => {
      const target = g[key][i]
      for (const field of Object.keys(target)) delete target[field]
      Object.assign(target, data)
    })
    fresh[key] = g[key]
  }
  Object.assign(g, fresh, { flight: null, latch: null, snap: true, kick: 0, perfect: 0 })
}
export function reset(g, stage = 0) {
  restoreWorld(g)
  Object.assign(g, { mode: 'play', x: start[stage], checkpoint: start[stage], glasses: stage > 0, stage })
  tell(
    g,
    stage ? acts[stage] : 'O Rei da Zero roubou o bigode!',
    stage ? 'Pule e dispare para atravessar a cidade.' : 'Corra até a Juliete. O resto é loucura.',
    3,
  )
  sound('glass')
}
export function pause(g) {
  g.held.clear()
  g.pressed.clear()
  g.mode = g.mode === 'play' ? 'pause' : 'play'
}
function tell(g, title, sub, ttl = 2.5) {
  g.tip = { title, sub, ttl }
}
function finish(g, win) {
  g.mode = win ? 'won' : 'lost'
  g.held.clear()
  g.pressed.clear()
  if (win) {
    g.points += 1000 + g.lives * 100
    sound('win')
  }
  g.best = max(g.points, g.best)
  try {
    localStorage.praxRecord = g.best
  } catch {}
}
function burst(g, x, y, color = '#eeeeea', count = 13) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + g.clock,
      s = 3 + (i % 6)
    g.particles.push({ x, y, z: g.z, vx: s * cos(a), vy: s * sin(a) + 3, t: 0.44, color })
  }
}
function strike(g, x, y) {
  g.streak = g.chain > 0 ? g.streak + 1 : 1
  g.chain = 2.3
  g.points += 100 * g.streak
  g.cool = 0
  g.shake = 0.18
  g.air = true
  sound('hit')
  burst(g, x, y)
  burst(g, x, y, '#39eeff')
  if (g.streak >= 2) g.bubble = 1.25
}
function hurt(g, fall = false) {
  if (g.invul > 0 && !fall) return
  sound('hurt')
  g.chain = 0
  g.shake = 0.34
  g.invul = 1.8
  g.dash = 0
  g.smash = false
  if (--g.lives <= 0) {
    finish(g, false)
    return
  }
  if (fall) {
    Object.assign(g, {
      x: g.checkpoint,
      y: 1,
      z: 0,
      vy: 0,
      v: 0,
      air: true,
      cool: 0,
      rail: false,
      flight: null,
      latch: null,
      respawn: 0.35,
    })
    for (const o of g.ground) o.crack = 0
  } else {
    g.vy = 8
    g.air = true
    g.rail = false
  }
  burst(g, g.x, g.y + 0.7, '#ff3028')
}
export function flightPoint(h, t) {
  return { x: h.x + (h.to - h.x) * t, y: h.y + (h.ty - h.y) * t + 3.1 * sin(t * PI), z: 3.5 * sin(t * PI) }
}
function launch(g) {
  if (g.latch) {
    g.flight = g.latch
    g.latch = null
    g.travel = 0
    g.flash = 0.24
    g.bubble = 0.91
    g.tip = null
    sound('launch')
    burst(g, g.x, g.y, '#39eeff', 24)
  }
}
function sling(g, dt) {
  if (g.latch) {
    g.pull = min(1, g.pull + dt * 2.4)
    g.x = g.latch.x - g.pull * 1.6
    g.y = g.latch.y - 0.7 * g.pull
    if (g.pressed.has('jump') || g.pressed.has('dash')) launch(g)
  } else {
    g.travel = min(1, g.travel + dt * 1.03)
    Object.assign(g, flightPoint(g.flight, g.travel))
    if (g.travel === 1) {
      g.flight = null
      g.v = 8
      g.vy = 0
      g.air = true
    }
  }
}
function ride(g, dt) {
  const section = rails.find(([l, r]) => g.x >= l && g.x <= r)
  if (!section) {
    if (g.rail) {
      g.vy = 6.8
      g.rail = false
    }
    g.z *= Math.exp(-12 * dt)
    return
  }
  const pt = track(g.x)
  g.z = pt.z
  if ((g.rail || (g.vy <= 0 && g.y <= pt.y + 0.38 && g.y > pt.y - 1.65)) && !g.smash) {
    if (!g.rail) {
      sound('note', 4)
      burst(g, g.x, g.y)
    }
    g.y = pt.y
    g.vy = 0
    g.rail = true
    g.grounded = true
    g.air = true
    g.dir = 1
  }
}
function motion(g, dt) {
  const dir = Number(g.held.has('right')) - Number(g.held.has('left'))
  const onLine = rails.some(([a, b]) => g.x >= a && g.x <= b)
  const jump = g.pressed.has('jump')
  if (jump) g.jumpBuffer = 0.135
  if (g.grounded) g.grace = 0.105
  if (dir && !onLine && g.dash <= 0) g.dir = dir
  if (g.pressed.has('dash') && g.glasses && g.cool <= 0) {
    if (g.boss.mode === 'battle') g.dir = 1
    const synced = g.stage === 1 && abs(g.clock * 2 - Math.round(g.clock * 2)) < 0.225
    if (synced) {
      g.points += 150
      g.perfect = 0.63
      sound('perfect')
      burst(g, g.x, g.y + 1, '#39eeff', 18)
    }
    g.dash = 0.205
    g.cool = synced ? 0.36 : 0.81
    g.smash = false
    g.vy = 0
    g.flash = 0.18
    sound('dash')
  }
  if (g.jumpBuffer > 0 && (g.grace > 0 || (g.air && g.glasses)) && g.dash <= 0) {
    const double = g.grace <= 0
    g.vy = double ? 11.6 : 13.5
    g.air = !double
    g.grace = g.jumpBuffer = 0
    g.grounded = g.rail = g.smash = false
    burst(g, g.x, g.y, double ? '#39eeff' : '#eeeeea', 7)
    sound('jump', Number(double))
  }
  if (g.pressed.has('down') && !g.grounded && !onLine) {
    g.smash = true
    g.vy = -25
    g.dash = 0
    sound('slam')
  }
  if (onLine) g.dir = 1
  if (g.dash > 0) g.v = 26 * g.dir
  else {
    const footSpeed = g.glasses ? 8.7 : 7.2
    const roadSpeed = g.x >= 116 && g.x < 239 ? 11 : footSpeed
    const speed = onLine ? 13.8 : dir * roadSpeed
    g.v += (speed - g.v) * min(1, dt * (g.grounded ? 19 : 10))
    g.vy -= dt * (g.vy > 0 && g.held.has('jump') ? 28 : 35)
  }
  const prev = g.x,
    old = g.y
  g.x = clamp(g.x + g.v * dt, g.boss.mode === 'waiting' ? -0.8 : 306, end + 4)
  g.y += g.vy * dt
  g.grounded = false
  for (const s of g.ground) {
    const before = s.y
    s.y = s.base + s.amp * sin(g.clock * 2.7 + s.x)
    if (s.crack > 0) {
      s.crack = max(0, s.crack - dt)
      if (s.crack > 0 && s.crack < 2) continue
    }
    if (g.x >= s.x - 0.22 && g.x <= s.r + 0.22 && old >= before - 0.035 && g.y <= s.y + 0.04 && g.vy <= 0) {
      g.y = s.y
      g.vy = 0
      g.grounded = true
      g.air = true
      g.smash = false
      if (s.type === 'crack' && !s.crack) {
        s.crack = 2.87
        sound('warn')
      }
    }
  }
  if (g.y < -4.8) {
    hurt(g, true)
    return
  }
  ride(g, dt)
  for (const d of g.drums) {
    if (abs(g.x - d.x) < 0.94 && g.y <= d.y + 0.68 && g.vy <= 0 && g.y >= d.y - 0.3) {
      g.dash = 0
      g.v = min(g.v, 10)
      g.vy = 20.9
      g.air = true
      g.grounded = g.smash = false
      g.grace = 0
      d.last = g.clock
      sound('launch')
      burst(g, d.x, d.y, '#39eeff')
      g.shake = 0.12
    }
  }
  for (const h of g.hooks) {
    if (abs(g.x - h.x) < 1.45 && g.y > h.y - 4.45 && g.y < h.y + 4.25 && g.v >= 0) {
      g.latch = h
      g.pull = 0
      g.air = true
      g.smash = false
      g.dash = 0
      g.v = g.vy = 0
      sound('note', 5)
      tell(g, 'BIGODE ELÁSTICO', 'Pule para se lançar!', 120)
      break
    }
  }
  for (const w of g.walls) {
    if (w.broken || abs(g.x - w.x) > 0.63) continue
    if (g.dash > 0) {
      w.broken = true
      strike(g, w.x, g.y + 1)
    } else {
      g.x = w.x + (prev < w.x ? -0.64 : 0.64)
      g.v = 0
      tell(g, 'Atravesse o vidro!', 'X ou ⚡ para disparar', 1.8)
    }
  }
}
function collect(g) {
  for (const o of g.items) {
    if (o.got || abs(g.x - o.x) > 0.82) continue
    if (o.kind !== 'glasses' && abs(g.y + 0.86 - o.y) > 1.22) continue
    o.got = true
    g.points += 10
    burst(g, o.x, o.y, '#eeeeea', 5)
    if (o.kind === 'glasses') {
      g.glasses = true
      g.flash = 0.55
      sound('glass')
      g.bubble = 1.04
      tell(g, 'JULIETE LIGADA', 'Pulo duplo • X ou ⚡ para quebrar o vidro', 4)
    } else if (o.kind === 'medal') {
      g.medals++
      g.lives++
      g.points += 490
      sound('glass')
      tell(g, `Pingente ${g.medals}/3`, '+1 vida • +500 pontos')
    } else {
      g.cool -= 0.13
      sound('note', g.notes++)
      if (g.notes % 25 === 0) {
        g.lives++
        g.bubble = 1.2
      }
    }
  }
}
function badGuys(g, dt) {
  for (const b of g.enemies) {
    if (b.dead || abs(b.home - g.x) > 16) continue
    b.timer -= dt
    if (b.kind !== 'saw') {
      const fly = b.kind === 'snip'
      if (b.mode === 'idle') {
        b.x = b.home + sin(g.clock * 2 + b.home) * 0.78
        b.y = b.base + (fly ? 0.5 * cos(g.clock * 3) : 0)
        if (abs(g.x - b.x) < (fly ? 3.3 : 5.3)) {
          b.mode = 'aim'
          b.timer = 0.52
          b.dir = Math.sign(g.x - b.x) || -1
          sound('warn')
        }
      } else if (b.mode === 'aim' && b.timer <= 0) {
        b.mode = 'strike'
        b.timer = 0.35
      } else if (b.mode === 'strike') {
        if (fly) b.y -= dt * 10
        else b.x += b.dir * dt * 5
        if (b.timer <= 0) {
          b.mode = 'back'
          b.timer = 1.15
        }
      } else if (b.mode === 'back') {
        b.x += (b.home - b.x) * dt * 3
        b.y += (b.base - b.y) * dt * 3
        if (b.timer <= 0) b.mode = 'idle'
      }
    }
    if (abs(b.x - g.x) < 0.88 && g.y < b.y + 1.19 && g.y + 1.53 > b.y) {
      if (g.dash > 0 || g.smash || (g.vy < 0 && g.y > b.y + 0.8 && b.kind !== 'saw')) {
        b.dead = true
        strike(g, b.x, b.y + 0.7)
        if (g.dash <= 0) {
          g.vy = 14
          g.smash = false
        }
      } else hurt(g)
    }
  }
}
function duel(g, dt) {
  const b = g.boss
  if (!b.hp) {
    if (abs(g.x - b.x) < 1.55 && g.y < 3) finish(g, true)
    return
  }
  if (b.mode === 'waiting') {
    if (g.x < 307) return
    b.mode = 'battle'
    g.checkpoint = 307
    b.tick = 0
    g.shots = []
    tell(g, 'FINAL • PRAXAS × REI DA ZERO', 'Pule a serra. Use X ou ⚡ para chutar a bola!', 4.3)
  }
  b.y = 0.46 + 0.41 * sin(b.tick * PI * 2)
  b.x = 323 + 0.52 * cos(b.tick * PI)
  const beat = Math.floor(b.tick * 2)
  b.tick += dt
  if (beat !== Math.floor(b.tick * 2) && beat % 4 === 3) {
    const pink = beat % 8 === 7
    g.shots.push({ x: b.x - 1, y: pink ? 1.13 : 0.52, pink, back: false })
    sound('warn')
  }
  for (const o of g.shots) {
    o.x += dt * (o.back ? 23 : -8.6)
    if (o.back && o.x >= b.x - 1.3) {
      b.hp--
      o.dead = true
      sound('goal')
      strike(g, b.x, 1.8)
      b.hit = 0.34
      if (b.hp) {
        tell(g, 'GOOOOL DO PRAXAS!', `${3 - b.hp} × 0 • A torcida tá maluca!`, 1.65)
        g.bubble = 1.3
      }
      if (!b.hp) {
        g.points += 300
        g.shots = []
        g.bubble = 1.7
        tell(g, 'TÔ ERRADO?', 'Pegue o seu bigode de volta!', 10)
        break
      }
    } else if (!o.back && abs(o.x - g.x) < (o.pink ? 1.22 : 0.85) && g.y < o.y + 0.55) {
      if (o.pink && g.dash > 0) {
        o.back = true
        g.kick = 0.42
        g.cool = 0
        g.v = -11
        g.dash = 0
        g.shake = 0.1
        sound('launch')
        burst(g, o.x, o.y, '#39eeff')
      } else {
        hurt(g)
        o.dead = true
      }
    }
  }
  b.hit = max(0, (b.hit || 0) - dt)
  g.shots = g.shots.filter((o) => !o.dead && o.x > 304)
  if (b.hp) g.x = min(319.8, g.x)
}
export function step(g, dt) {
  if (g.mode !== 'play') return
  g.clock += dt
  g.perfect = max(0, (g.perfect || 0) - dt)
  g.kick = max(0, (g.kick || 0) - dt)
  const beat = Math.floor((g.boss.mode === 'battle' ? g.boss.tick : g.clock) * 8)
  if (beat !== g.beat) {
    g.beat = beat
    groove(beat, g.stage)
  }
  for (const k of [
    'invul',
    'cool',
    'dash',
    'bubble',
    'chain',
    'jumpBuffer',
    'grace',
    'shake',
    'flash',
    'respawn',
  ])
    g[k] = max(0, g[k] - dt)
  if (g.tip) g.tip.ttl -= dt
  if (g.flight || g.latch) sling(g, dt)
  else motion(g, dt)
  g.pressed.clear()
  if (g.mode !== 'play') return
  collect(g)
  badGuys(g, dt)
  if (g.mode !== 'play') return
  if (g.x >= start[g.stage + 1]) {
    g.stage++
    g.checkpoint = start[g.stage]
    g.flash = 0.37
    sound('glass')
    tell(
      g,
      acts[g.stage].toUpperCase(),
      g.stage === 1
        ? 'Use o turbo na batida para recarregar mais rápido!'
        : 'As pontes vermelhas desabam. Não pare!',
      3.2,
    )
  }
  for (const x of [58, 105, 160, 193, 224])
    if (g.x > x + 0.6 && g.grounded) g.checkpoint = max(g.checkpoint, x + 1)
  duel(g, dt)
  if (g.dash > 0 || g.flight || g.rail) g.trail.push({ x: g.x, y: g.y + 0.72, z: g.z, born: g.clock })
  g.trail = g.trail.filter((q) => g.clock - q.born < 0.22)
  g.particles = g.particles.filter((p) => {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.t -= dt
    p.vy -= dt * 22
    return p.t > 0
  })
}
