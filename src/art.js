import concreteUrl from '../assets/concrete.webp'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { track } from './game.js'
const { PI, sin, cos } = Math
const geo = {
  ball: new T.SphereGeometry(1, 16, 12),
  block: new RoundedBoxGeometry(1, 1, 1, 2, 0.115),
  box: new T.BoxGeometry(),
  ring: new T.TorusGeometry(1, 0.135, 10, 36),
  disc: new T.CylinderGeometry(1, 1, 1, 28),
  gem: new T.OctahedronGeometry(1),
  cone: new T.ConeGeometry(1, 1, 14),
}
const satin = new T.MeshStandardMaterial({ roughness: 0.62 }),
  lit = new T.MeshBasicMaterial()
const colors = new Map()
function mat(c, flat) {
  const id = c + flat
  if (!colors.has(id)) {
    const m = (flat ? lit : satin).clone()
    m.color.set(c)
    colors.set(id, m)
  }
  return colors.get(id)
}
export const ink = '#0c1014',
  danger = '#ff3028',
  cyan = '#20edff',
  chrome = '#b8c2ca',
  cream = '#eeefeb'
// Collapse repeated forms into instanced draws, including the distant skyline.
export function kit() {
  const group = new T.Group(),
    batches = new Map(),
    tmp = new T.Object3D()
  function shape(kind, c, x, y, z, w, h = w, d = w, r = 0, rx = 0, ry = 0, flat = false) {
    tmp.position.set(x, y, z)
    tmp.scale.set(w, h, d)
    tmp.rotation.set(rx, ry, r)
    tmp.updateMatrix()
    const key = kind + (flat ? '_lit' : '')
    if (!batches.has(key)) batches.set(key, { kind, flat, parts: [] })
    batches.get(key).parts.push([tmp.matrix.clone(), new T.Color(c)])
  }
  const ball = (...args) => shape('ball', ...args),
    block = (...args) => shape('block', ...args),
    box = (...args) => shape('box', ...args)
  const line = (c, a, b, w = 0.1, flat = false) => {
    const v = a.map((n, i) => n - b[i])
    const len = Math.hypot(...v)
    const mesh = new T.Mesh(new T.CylinderGeometry(w, w, len, 8), mat(c, flat))
    mesh.position.set(...a.map((n, i) => (n + b[i]) * 0.5))
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...v).normalize())
    group.add(mesh)
  }
  const tube = (c, points, w = 0.1, flat = false) => {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    group.add(
      new T.Mesh(new T.TubeGeometry(path, Math.max(32, points.length * 2), w, 9, false), mat(c, flat)),
    )
  }
  function done() {
    for (const { kind, parts, flat } of batches.values()) {
      const mesh = new T.InstancedMesh(geo[kind], flat ? lit : satin, parts.length)
      parts.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, c)
      })
      group.add(mesh)
    }
    return group
  }
  return { group, shape, ball, block, box, line, tube, done }
}
// Textured cast concrete; UV scale follows the length of the slab.
const concrete = new T.TextureLoader().load(concreteUrl)
concrete.wrapS = concrete.wrapT = T.RepeatWrapping
const slabMat = new T.MeshStandardMaterial({ map: concrete, color: '#babebe', roughness: 0.91 })
function slab(k, x, y, z, w, h, d) {
  const geo = new T.BoxGeometry(w, h, d)
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX() * w) / 3, (uv.getY() * h) / 2.4)
  const m = new T.Mesh(geo, slabMat)
  m.position.set(x, y, z)
  k.group.add(m)
}
function lamp(k, c, x, y, z, w, h, d, r = 0) {
  k.shape('box', c, x, y, z, w, h, d, r, 0, 0, true)
}
function woofer(k, x, y, z, r) {
  k.shape('disc', '#050607', x, y, z, r, 0.13, r, 0, PI / 2)
  k.shape('ring', '#3a3f44', x, y, z + 0.068, 0.87 * r, 0.87 * r, 0.55 * r, 0)
  k.shape('ring', '#181b20', x, y, z + 0.101, 0.71 * r, 0.71 * r, 0.66 * r)
  k.ball('#30343a', x, y, z + 0.133, r * 0.36, r * 0.36, 0.099)
}
export function isle(w, type = 'isle') {
  const k = kit()
  if (type === 'isle') {
    slab(k, 0, -0.32, 0, w, 0.65, 3.2)
    k.box('#242a2d', 0, -0.91, 0, w - 0.23, 0.61, 2.85)
    k.box('#0a1015', 0, -1.34, 0, w - 0.56, 0.27, 2.64)
    for (let i = -w / 2 + 0.4; i < w / 2; i += 2.68) {
      k.box('#44494a', i, -0.33, 1.605, 0.025, 0.64, 0.02)
      for (let j = 0; j < 2; j++) k.ball('#282e31', i + 0.16, -0.17 - j * 0.33, 1.609, 0.045, 0.045, 0.023)
      k.box('#494e52', i, -0.91, 1.48, 0.17, 0.6, 0.15)
      k.box('#e0e0d8', i + 0.43, 0.02, 0.48, 0.85, 0.02, 0.115)
    }
    for (let i = -w / 2 + 1.26; i < w / 2; i += 5.5) {
      slab(k, i, -4.22, 0, 1.05, 5.6, 1.42)
      k.box('#484d52', i, -1.8, 0, 1.75, 0.67, 1.99)
      k.box('#35393e', i, -2.15, 0.726, 1.06, 0.39, 0.05)
      for (let j = -2; j <= 2; j++) k.box('#aaaead', i + j * 0.2, -2.15, 0.76, 0.087, 0.39, 0.012, -0.38)
    }
    lamp(k, '#e5e7e5', 0, -0.055, 1.62, w, 0.058, 0.025)
  } else {
    const crack = type === 'crack'
    k.box('#13171a', 0, -0.63, 0, w, 1.28, 2.26)
    const n = Math.floor(w / 1.15)
    for (let i = 0; i < n; i++) woofer(k, -w / 2 + (w * (i + 0.5)) / n, -0.66, 1.141, 0.52)
    lamp(k, crack ? danger : cyan, 0, -0.05, 1.17, w, 0.1, 0.04)
    for (const d of [-1, 1]) k.box('#6b747c', d * (w / 2 - 0.05), -0.69, 1.15, 0.07, 1.13, 0.05)
  }
  return k.done()
}
export function city(stage) {
  const k = kit(),
    sub = kit()
  for (const base of [-31, -5, 21, 47]) {
    if (stage === 0) {
      k.box('#151f27', base, -1, 0, 11.1, 3.93, 2.7)
      for (let i = -17; i <= 17; i++) {
        k.box(i % 4 ? '#526875' : '#2c3f4a', base + i * 0.31, -0.76, 1.37, 0.294, 3.17, 0.03)
        if (i % 5 === 0) lamp(k, '#7b878b', base + i * 0.31, 0.66, 1.4, 0.23, 0.04, 0.02)
      }
      for (let i = 0; i < 4; i++) k.box(ink, base, -0.2 - i * 0.83, 1.42, 10.9, 0.065, 0.09)
      for (const d of [-1, 1]) k.box('#923c36', base + 4.52 * d, -2, 1.6, 0.56, 7.42, 0.55)
      k.box('#943934', base, 1.51, 1.6, 9.58, 0.44, 0.55)
      k.box('#080809', base, -0.68, 1.57, 3.49, 1.29, 0.115)
      const cv = document.createElement('canvas')
      cv.width = 384
      cv.height = 128
      const ctx = cv.getContext('2d')
      ctx.fillStyle = '#c4cfd2'
      ctx.font = '900 110px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('MASP', 192, 105)
      const label = new T.Mesh(
        new T.PlaneGeometry(3.31, 1.1),
        new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true }),
      )
      label.position.set(base, -0.66, 1.71)
      k.group.add(label)
    } else if (stage === 1) {
      for (let i = -16; i <= 16; i++) {
        const z = 1.6 * sin(i * 0.23),
          x = base + i * 0.48
        k.box('#151b21', x, -0.65, z, 0.54, 10, 2.8)
        for (let j = 0; j < 16; j++) k.box('#888d8f', x, -4.7 + j * 0.61, z + 1.35, 0.55, 0.15, 0.78)
      }
    } else {
      for (const d of [-1, 1]) {
        k.line('#8f9494', [base - 2.8 * d, -5, 0], [base + 1.1 * d, 6, 0], 0.27)
        for (let j = 0; j <= 11; j++)
          k.line(
            '#93b2b7',
            [base + d * (1.1 - j * 0.19), 6 - j * 0.54, 0],
            [base + d * (12 - j * 0.92), -2.9, 0.4],
            0.032,
          )
      }
      k.box('#41464c', base, -3, 0, 26, 0.53, 2)
    }
    k.box('#161a20', base, -5, 1.9, 26, 0.58, 2)
    for (let i = -12; i <= 12; i++) k.box('#494c51', base + i, -4.51, 1.9, 0.036, 0.68, 0.036)
    k.box('#494c51', base, -4.2, 1.9, 26, 0.04, 0.04)
    for (let i = 0; i < 2; i++) {
      const x = base + 8 + i * 2.3
      k.box('#15171b', x, -2.8, 2, 2.25, 7, 1.85)
      for (let j = 0; j < 3; j++) woofer(sub, x, -0.44 - j * 2.15, 2.94, 0.99)
      for (let j = 0; j < 9; j++) lamp(k, '#688588', x - 0.94, 0.57 - j * 0.66, 2.97, 0.05, 0.21, 0.07)
    }
  }
  const speakers = sub.done()
  speakers.name = 'subs'
  k.group.add(speakers)
  return k.done()
}
export function moustache() {
  const k = kit()
  for (const d of [-1, 1]) {
    for (let i = 0; i < 21; i++) {
      const t = i / 20,
        r = 0.34 * (1 - t ** 1.5) + 0.03
      k.ball('#171516', d * (0.21 + 0.99 * t), 0.2 * t - 0.31 * sin(PI * t), 0, r, r, r * 0.86)
    }
    for (let i = 0; i < 3; i++)
      k.ball(
        '#d3dbde',
        d * (1.21 - i * 0.08),
        0.56 - i * 0.28,
        -0.14,
        0.67 - i * 0.09,
        0.16,
        0.16,
        d * (0.72 - i * 0.24),
      )
  }
  return k.done()
}
export function railModel(a, b) {
  const k = kit()
  for (const d of [-1, 1]) {
    const points = []
    for (let i = 0; i <= 70; i++) {
      const x = a + ((b - a) * i) / 70,
        { y, z } = track(x)
      points.push([x, y - 0.14, z + d * 0.54])
      if (i % 3 === 0 && d === 1) k.block(ink, x, y - 0.32, z, 0.46, 0.27, 2.1)
    }
    k.tube('#343a40', points, 0.19)
    k.tube(
      '#3ae6f1',
      points.map(([x, y, z]) => [x, y + 0.13, z]),
      0.089,
      true,
    )
  }
  return k.done()
}
// Coupe shell swept through cross-sections, rear quarters and a slanted windshield.
function shell(k, sections, color, roughness) {
  const verts = [],
    idx = []
  sections.forEach(([x, base, top, a, b], i) => {
    verts.push(x, base, a, x, top, b, x, top, -b, x, base, -a)
    if (i)
      for (let j = 0; j < 4; j++) {
        const p = i * 4 + j,
          q = i * 4 + ((j + 1) % 4)
        idx.push(p - 4, q - 4, p, q - 4, q, p)
      }
  })
  const n = sections.length * 4 - 4
  idx.push(0, 1, 2, 0, 2, 3, n, n + 2, n + 1, n, n + 3, n + 2)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setIndex(idx)
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  const paint = new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide })
  k.group.add(new T.Mesh(flat, paint))
}
function glow(k, x, y, z, w, h, color, opacity = 0.66) {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.21, '#ffffff7e')
  g.addColorStop(1, '#fff0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const light = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      color,
      opacity,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  light.position.set(x, y, z)
  light.scale.set(w, h, 1)
  k.group.add(light)
}
export function lowrider() {
  const k = kit(),
    paint = '#383e42',
    trim = '#101316',
    chrome = '#c4cfd3'
  shell(
    k,
    [
      [-3.39, 0.36, 1.17, 1.27, 1.26],
      [-3.25, 0.23, 1.26, 1.39, 1.33],
      [-1.73, 0.22, 1.37, 1.415, 1.34],
      [2.32, 0.22, 1.4, 1.415, 1.34],
      [3.26, 0.27, 1.31, 1.35, 1.28],
    ],
    paint,
    0.29,
  )
  shell(
    k,
    [
      [-1.78, 1.34, 1.38, 1.34, 1.31],
      [-0.79, 1.34, 2.26, 1.33, 1.15],
      [1.63, 1.34, 2.26, 1.33, 1.16],
      [2.43, 1.34, 1.39, 1.33, 1.3],
    ],
    '#0b151c',
    0.16,
  )
  k.block('#62676a', 0.42, 2.267, 0, 2.56, 0.124, 2.39)
  k.box(trim, 0.44, 2.224, 0, 2.53, 0.037, 2.415)
  k.box('#40474b', -2.52, 1.295, 0, 1.38, 0.026, 2.47, 0.062)
  k.box(trim, 1.76, 2.318, 0, 0.4, 0.06, 2.42)
  for (const z of [-1.1, 1.1]) k.line('#34383a', [-1.65, 1.477, z], [-1.55, 1.57, z - 0.58], 0.022)
  for (const d of [-1, 1]) {
    k.line(paint, [-1.83, 1.35, d * 1.35], [-0.81, 2.266, d * 1.15], 0.079)
    k.line('#71787b', [-1.8, 1.37, d * 1.345], [-0.8, 2.306, d * 1.15], 0.024)
    k.line(trim, [0.56, 1.37, d * 1.36], [0.56, 2.26, d * 1.19], 0.088)
    k.line(paint, [2.35, 1.35, d * 1.327], [1.63, 2.24, d * 1.16], 0.105)
    for (const x of [-0.14, 1.15]) k.box('#294051', x, 1.84, 1.26 * d, 0.16, 0.87, 0.034, -0.38, -0.2 * d)
    k.box('#828b8f', 0.27, 1.4, 1.34 * d, 4.14, 0.042, 0.055)
    k.box(trim, -0.39, 0.89, 1.41 * d, 2.05, 0.084, 0.07)
    k.box(trim, 0.51, 0.83, 1.402 * d, 0.026, 0.99, 0.081)
    k.block(trim, 0.23, 1.209, 1.394 * d, 0.32, 0.085, 0.065)
    k.block('#111416', -1.35, 1.54, d * 1.488, 0.39, 0.233, 0.47)
    k.box('#969b9c', -1.525, 1.587, d * 1.51, 0.05, 0.024, 0.408)
    k.box('#10151b', 0, 0.39, 1.42 * d, 6.54, 0.25, 0.09)
    k.box('#8a9095', 0, 0.24, 1.42 * d, 6.48, 0.038, 0.098)
    lamp(k, cyan, 0, 0.2, 1.42 * d, 4, 0.026, 0.07)
    glow(k, 0, 0.127, 1.46 * d, 4.5, 0.51, cyan, 0.64)
    k.box('#040608', 0, 0.81, 1.41 * d, 6.59, 0.089, 0.065)
    for (const x of [-2.19, 2.09]) {
      const z = 1.446 * d
      k.shape('disc', '#080809', x, 0.59, z, 0.69, 0.275, 0.69, 0, PI / 2)
      k.shape('ring', '#242426', x, 0.59, z * 1.072, 0.584, 0.584, 0.78)
      k.shape('ring', chrome, x, 0.59, z * 1.109, 0.504, 0.504, 0.51)
      k.shape('disc', '#1a1d20', x, 0.59, z * 1.116, 0.452, 0.05, 0.452, 0, PI / 2)
      k.shape('disc', '#a3afb6', x, 0.59, z * 1.137, 0.432, 0.025, 0.432, 0, PI / 2)
      for (let j = 0; j < 5; j++) {
        const a = j * PI * 0.4
        k.ball('#171c22', x + 0.289 * cos(a), 0.59 + 0.289 * sin(a), z * 1.152, 0.091, 0.143, 0.018, a + 0.39)
        k.ball('#202227', x + 0.101 * cos(a), 0.59 + 0.101 * sin(a), z * 1.16, 0.024)
      }
      k.shape('disc', chrome, x, 0.59, z * 1.17, 0.07, 0.03, 0.07, 0, PI / 2)
    }
    k.box('#0b1014', -3.431, 0.913, d * 0.908, 0.078, 0.432, 0.838)
    lamp(k, '#f2faff', -3.48, 0.924, d * 0.865, 0.028, 0.303, 0.618)
    glow(k, -3.54, 0.911, d * 0.85, 1.88, 1.31, '#d1faff', 0.96)
    glow(k, -3.57, 0.91, d * 0.85, 3.8, 0.099, '#deffff', 0.93)
    for (let j = 0; j < 5; j++) k.box('#abc0ca', -3.503, 0.92, d * (0.595 + 0.122 * j), 0.01, 0.31, 0.016)
    k.box('#899ca0', -3.47, 0.903, 1.247 * d, 0.04, 0.327, 0.13)
    k.box(chrome, -3.52, 0.632, 0.64 * d, 0.055, 0.03, 1.28)
  }
  k.box('#131718', -3.42, 0.904, 0, 0.076, 0.47, 1.16)
  for (let j = 0; j < 5; j++) k.box('#484e51', -3.467, 0.758 + j * 0.075, 0, 0.03, 0.027, 1.07)
  k.box('#101316', -3.455, 0.453, 0, 0.21, 0.412, 2.64)
  k.box('#22272a', -3.5, 0.215, 0, 0.27, 0.131, 2.69)
  // A dark, custom show plate instead of a blown-out white rectangle.
  const plate = document.createElement('canvas')
  plate.width = 384
  plate.height = 106
  const sign = plate.getContext('2d')
  sign.fillStyle = '#101314'
  sign.fillRect(0, 0, 384, 106)
  sign.strokeStyle = '#f0f1ef'
  sign.lineWidth = 6
  sign.strokeRect(4, 4, 376, 98)
  sign.font = '900 81px sans-serif'
  sign.textAlign = 'center'
  sign.fillStyle = '#f1f2ed'
  sign.fillText('PRAXAS', 192, 83)
  const plateMesh = new T.Mesh(
    new T.PlaneGeometry(0.97, 0.252),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(plate) }),
  )
  plateMesh.position.set(-3.58, 0.46, 0)
  plateMesh.rotation.y = -PI / 2
  k.group.add(plateMesh)
  k.shape('ring', chrome, -3.497, 0.92, 0, 0.135, 0.135, 0.25, 0, 0, PI / 2)
  for (const d of [-1, 1]) {
    lamp(k, '#e4f8ff', -3.575, 0.403, d * 1.027, 0.033, 0.116, 0.31)
    k.box(trim, 2.69, 1.78, d * 1.02, 0.91, 1.18, 0.44)
    for (let i = 0; i < 2; i++) woofer(k, 2.704, 1.55 + i * 0.52, d * 1.25, 0.245)
    k.box('#8e9698', 2.72, 2.375, d, 1.02, 0.03, 0.6)
    for (let i = 0; i < 3; i++) k.box('#98b3b8', 1.37 + i * 0.13, 1.62, d * 1.34, 0.064, 0.26, 0.019, -0.39)
  }
  return k.done()
}
export function prop(kind) {
  const k = kit()
  if (kind === 'glasses') {
    for (const d of [-1, 1]) {
      k.ball(ink, d * 0.41, 0, 0, 0.48, 0.33, 0.12, d * 0.2)
      k.ball('#08cbde', d * 0.41, 0, 0.068, 0.406, 0.26, 0.109, d * 0.2)
      k.ball(cyan, d * 0.38, 0.09, 0.156, 0.26, 0.04, 0.027, d * 0.2)
      k.line(ink, [d * 0.77, 0, 0], [d * 0.79, 0, -0.65], 0.06)
    }
  } else if (kind === 'drum') {
    k.shape('disc', ink, 0, 0, 0, 1, 0.64, 1)
    k.shape('disc', cream, 0, 0.33, 0, 0.93, 0.12, 0.93)
    for (let i = 0; i < 2; i++) k.shape('ring', cyan, 0, i * 0.58 - 0.3, 0, 0.97, 0.97, 0.81, 0, PI / 2)
    for (let i = -2; i <= 2; i++)
      k.shape('gem', cream, i * 0.37, 0, Math.sqrt(1 - (i * 0.37) ** 2), 0.12, 0.22, 0.08)
  } else if (kind === 'wall') {
    for (let i = 0; i < 7; i++) {
      k.block(i % 2 ? '#142b36' : '#16212a', 0, 0.52 + i * 1.05, 0, 0.85, 1, 2.6)
      for (const d of [-1, 1])
        k.block(cyan, 0, 0.52 + i * 1.05 + d * 0.129, 1.313, 0.12, 0.46, 0.08, d * 0.95)
    }
  } else if (kind === 'medal') {
    k.shape('ring', chrome, 0, 0, 0, 0.67, 0.67, 0.81)
    k.shape('gem', cyan, 0, 0, 0, 0.56, 0.75, 0.43)
  } else if (kind === 'note') {
    k.ball('#23e9fb', -0.084, -0.076, 0, 0.238, 0.186, 0.135, 0.32)
    k.block('#defdff', 0.095, 0.17, 0, 0.094, 0.55, 0.1)
    k.block('#13f0ff', 0.22, 0.38, 0, 0.31, 0.13, 0.11, -0.27)
    k.ball('#fffee6', -0.14, -0.01, 0.121, 0.071, 0.04, 0.03)
  } else if (kind === 'saw') {
    k.shape('disc', ink, 0, 0, 0, 0.58, 0.28, 0.58, 0, PI / 2)
    k.shape('ring', '#ff2018', 0, 0, 0.15, 0.43, 0.43, 0.65)
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5
      k.shape('cone', danger, sin(a) * 0.61, cos(a) * 0.61, 0, 0.135, 0.38, 0.13, -a - 0.53)
    }
  }
  return k.done()
}
