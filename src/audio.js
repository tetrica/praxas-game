let context, master
let muted = false
try {
  muted = localStorage.praxMute === '1'
} catch {}
export const isMuted = () => muted
export function audioOn() {
  if (!window.AudioContext) return
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.connect(context.destination)
    master.gain.value = muted ? 0 : 0.42
  }
  if (context.state !== 'running') context.resume()
}
export function toggle() {
  muted = !muted
  audioOn()
  if (master) master.gain.value = muted ? 0 : 0.42
  try {
    localStorage.praxMute = muted ? '1' : '0'
  } catch {}
  return muted
}
function tone(from, to, dur = 0.2, type = 'sine', gain = 0.35, delay = 0) {
  if (!master || muted) return
  const osc = context.createOscillator(),
    env = context.createGain(),
    t = context.currentTime + delay
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.linearRampToValueAtTime(gain, t + 0.009)
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(env).connect(master)
  osc.start(t)
  osc.stop(t + dur)
}
// Short filtered noise bursts give the handclaps and hats distinct transients.
let noise
function percussion(hz, duration, level, offset = 0) {
  if (!master || muted) return
  if (!noise) {
    noise = context.createBuffer(1, context.sampleRate * 0.3, context.sampleRate)
    const pcm = noise.getChannelData(0)
    for (let i = 0; i < pcm.length; i++) pcm[i] = Math.random() * 2 - 1
  }
  const src = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    gain = context.createGain()
  const t = context.currentTime + offset
  src.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.value = hz
  filter.Q.value = 0.65
  gain.gain.setValueAtTime(level, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  src.connect(filter).connect(gain).connect(master)
  src.start(t)
  src.stop(t + duration)
}
const tune = [
  0, 7, 10, 12, 7, 15, 14, 10, 5, 12, 15, 17, 12, 15, 19, 17, 3, 10, 14, 15, 10, 19, 17, 15, 7, 14, 17, 19,
  22, 19, 17, 14,
]
export function groove(n, stage) {
  // One 16th note at 120 bpm. The boss shares this clock.
  const idx = n % 16,
    bar = Math.floor(n / 16) % 4,
    bass = [55, 73.42, 65.41, 82.41][bar]
  if ([0, 3, 6, 10, 11, 14].includes(idx)) {
    tone(205, 41, 0.21, 'sine', 0.87)
    percussion(1180, 0.052, 0.19)
  }
  if ([2, 5, 7, 9, 12, 15].includes(idx)) {
    const low = [5, 9, 15].includes(idx)
    tone(low ? 226 : 394, low ? 91 : 162, 0.145, 'triangle', 0.34)
  }
  if (idx === 4 || idx === 12) {
    for (let i = 0; i < 3; i++) percussion(1740 + i * 210, 0.126, 0.32, i * 0.012)
  }
  if (n % 2 || stage === 1) percussion(8100, idx === 15 ? 0.17 : 0.054, 0.16)
  if ([0, 3, 6, 10, 12, 14].includes(idx)) tone(bass, bass * (idx === 10 ? 2 : 1), 0.27, 'triangle', 0.53)
  if ([1, 4, 7, 9, 12, 14].includes(idx)) {
    const note = 220 * 2 ** (tune[(n >> 1) % 32] / 12)
    tone(note, note, 0.21, stage === 2 ? 'square' : 'triangle', stage === 2 ? 0.052 : 0.17)
    tone(note * 1.5, note * 1.5, 0.15, 'sine', 0.082, 0.055)
  }
}
export function sound(id, n = 0) {
  switch (id) {
    case 'jump':
      tone(260 + n * 180, 880 + n * 290, 0.24, 'triangle')
      break
    case 'glass':
    case 'win':
      ;[330, 494, 659, 784, 988, 1318].forEach((f, i) => {
        tone(f, f, 0.48, 'triangle', 0.4, i * (id === 'win' ? 0.11 : 0.044))
      })
      break
    case 'note': {
      const f = 440 * 2 ** ([0, 3, 5, 7, 10, 12, 15, 19][n % 8] / 12)
      tone(f, f, 0.19)
      tone(2 * f, f * 2, 0.13, 'sine', 0.09)
      break
    }
    case 'slam':
      tone(205, 40, 0.31, 'sawtooth', 0.24)
      break
    case 'dash':
      tone(190, 1700, 0.24, 'sawtooth', 0.12)
      tone(630, 90, 0.29)
      break
    case 'launch':
      tone(160, 1920, 0.5, 'triangle', 0.55)
      tone(130, 30, 0.29)
      break
    case 'hit':
      tone(220, 60, 0.28, 'triangle', 0.6)
      tone(750, 220, 0.13, 'square', 0.11)
      break
    case 'hurt':
      tone(320, 44, 0.55, 'sawtooth', 0.26)
      break
    case 'perfect':
      tone(520, 1040, 0.18, 'triangle', 0.36)
      percussion(2500, 0.17, 0.41)
      break
    case 'goal':
      for (let i = 0; i < 6; i++) percussion(1000 + i * 150, 0.29, 0.46, i * 0.075)
      tone(1040, 1230, 0.5, 'sine', 0.25)
      break
    case 'warn':
      tone(370, 370, 0.17, 'square', 0.07)
      break
  }
}
