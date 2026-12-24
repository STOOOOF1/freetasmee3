import { db } from './profile'
import type { Mode } from './missions'

type Room = 'lab' | 'factory' | 'plant'
const effects = {
  click: ['sfx', 0.38],
  pick: ['servo', 0.7],
  wire: ['contact', 0.58],
  fail: ['breaker', 0.82],
  win: ['startup', 0.55],
  bell: ['buzzer', 0.66],
  train: ['train', 0.62],
} as const
let ctx: AudioContext, master: GainNode, machines: GainNode, events: GainNode
let room: Room = 'lab'
let loop: { key: Room; source: AudioBufferSourceNode; gain: GainNode } | undefined
let speaking: AudioBufferSourceNode | undefined,
  request = -1
const files = new Map<string, AudioBuffer>()

export function startAudio() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    machines = ctx.createGain()
    events = ctx.createGain()
    machines.connect(master)
    events.connect(master)
    master.connect(ctx.destination)
    volume()
    const keys = new Set([
      'volt',
      room,
      ...Object.values(effects).map(([name]) => name),
      'lab',
      'plant',
      'factory',
    ])
    for (const key of keys)
      fetch('./' + key + '.mp3')
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((b) => {
          files.set(key, b)
          if (key === 'volt' && request >= 0) say(request)
          if (room === key) track(room)
        })
        .catch(() => {}) // A missing sound should never block the simulation.
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
}
export function volume() {
  if (!master) return
  master.gain.setTargetAtTime(db.mute || document.hidden ? 0 : db.volume, ctx.currentTime, 0.03)
  machines.gain.setTargetAtTime(
    db.ambience * (speaking ? 0.13 : 0.54),
    ctx.currentTime,
    speaking?.buffer ? 0.04 : 0.19
  )
  events.gain.setTargetAtTime(speaking ? 0.55 : 1, ctx.currentTime, 0.04)
}

// The board has its own quiet fan noise. Timed work keeps the conveyor audible.
export function environment(mode: Mode, id: number, board = false): Room {
  if (mode === 'race' || mode === 'pro' || (mode === 'story' && [7, 10].includes(id))) return 'factory'
  if (mode === 'lab' || mode === 'fault' || id === 1 || (board && id < 11)) return 'lab'
  return 'plant'
}
export function track(key: Room) {
  room = key
  if (loop?.key === key) return
  const buffer = files.get(key)
  if (!buffer) return
  const now = ctx.currentTime
  if (loop) {
    const old = loop
    old.gain.gain.setTargetAtTime(0, now, 0.13)
    old.source.onended = () => {
      old.source.disconnect()
      old.gain.disconnect()
    }
    old.source.stop(now + 0.75)
  }
  const source = ctx.createBufferSource(),
    gain = ctx.createGain()
  source.buffer = buffer
  source.loop = true
  gain.gain.value = 0
  gain.gain.setTargetAtTime(1, now, 0.18)
  source.connect(gain).connect(machines)
  source.start()
  loop = { key, source, gain }
}
export function fx(kind: keyof typeof effects = 'click') {
  const [name, level] = effects[kind]
  const buffer = files.get(name)
  if (!buffer || db.mute || document.hidden) return
  const source = ctx.createBufferSource(),
    gain = ctx.createGain()
  source.buffer = buffer
  gain.gain.value = level
  source.connect(gain).connect(events)
  source.onended = () => {
    source.disconnect()
    gain.disconnect()
  }
  if (kind === 'click') source.start(0, 0, 0.46)
  else source.start()
}
export function say(n: number) {
  if (speaking) {
    speaking.onended = null
    speaking.stop()
    speaking.disconnect()
    speaking = undefined
  }
  request = n
  if (n < 0 || !db.voice || db.mute || db.lang) {
    volume()
    return
  }
  const buffer = files.get('volt')
  if (!buffer) return
  const s = ctx.createBufferSource()
  s.buffer = buffer
  s.connect(master)
  speaking = s
  volume()
  s.onended = () => {
    s.disconnect()
    if (speaking === s) {
      speaking = undefined
      volume()
    }
  }
  s.start(0, n * 4, 3.99)
}
