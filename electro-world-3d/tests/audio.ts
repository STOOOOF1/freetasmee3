import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import { db, read } from '../src/profile'
import { startAudio, environment, track, fx, volume, say } from '../src/audio'

// Record calls to the browser's Web Audio interface without playing sound in CI.
class NodeStub {
  connect<T>(dest: T) {
    return dest
  }
  disconnect() {}
}
class Source extends NodeStub {
  loop = false
  buffer = ''
  stopped = false
  args: number[] = []
  onended: null | (() => void) = null
  stop() {
    this.stopped = true
  }
  start(...args: number[]) {
    this.args = args
    started.push(this)
  }
}
class Gain extends NodeStub {
  gain = {
    value: 1,
    setTargetAtTime: (x: number) => {
      this.gain.value = x
    },
  }
}
const started: Source[] = [],
  gains: Gain[] = [],
  requested: string[] = []
class Context {
  state = 'running'
  currentTime = 0
  destination = {}
  createGain() {
    const g = new Gain()
    gains.push(g)
    return g
  }
  createBufferSource() {
    return new Source()
  }
  async decodeAudioData(id: string) {
    return id
  }
}
const page = { hidden: false }
Object.assign(globalThis, {
  AudioContext: Context,
  window: { AudioContext: Context },
  document: page,
  fetch: async (url: string) => {
    const name = url.slice(2)
    requested.push(name)
    assert.ok(statSync('public/' + name).size > 1000)
    return { arrayBuffer: async () => name }
  },
})
const legacy = { ...db, ambience: undefined }
legacy.players[0].xp = 240
const migrated = read({ getItem: () => JSON.stringify(legacy) })
assert.equal(migrated.ambience, 0.6)
assert.equal(migrated.players[0].xp, 240)
startAudio()
track('plant')
track('factory')
say(2)
await new Promise((resolve) => setImmediate(resolve))
startAudio()
const assets = readdirSync('public')
  .filter((f) => f.endsWith('.mp3'))
  .sort()
assert.deepEqual(requested.sort(), assets)
assert.equal(assets.length, 11)
const active = () => started.filter((s) => s.loop && !s.stopped).map((s) => s.buffer)
assert.deepEqual(active(), ['factory.mp3'])
const first = started.find((s) => s.buffer === 'volt.mp3')!
assert.deepEqual(first.args, [0, 8, 3.99])
const ducked = gains[1].gain.value
first.onended!()
assert.ok(gains[1].gain.value > ducked)
for (const [mode, id, board, clip] of [
  ['story', 1, false, 'lab'],
  ['story', 6, false, 'plant'],
  ['story', 6, true, 'lab'],
  ['story', 7, true, 'factory'],
  ['story', 10, false, 'factory'],
  ['story', 12, true, 'plant'],
  ['lab', 1, true, 'lab'],
  ['race', 1, true, 'factory'],
  ['pro', 8, true, 'factory'],
  ['fault', 9, true, 'lab'],
] as const) {
  const room = environment(mode, id, board)
  assert.equal(room, clip)
  track(room)
  track(room)
  assert.deepEqual(active(), [clip + '.mp3'])
}
db.ambience = 0
volume()
assert.equal(gains[1].gain.value, 0)
assert.equal(gains[0].gain.value, db.volume)
assert.equal(gains[2].gain.value, 1)
for (const [kind, name] of [
  ['click', 'sfx'],
  ['pick', 'servo'],
  ['wire', 'contact'],
  ['win', 'startup'],
  ['fail', 'breaker'],
  ['train', 'train'],
  ['bell', 'buzzer'],
] as const) {
  fx(kind)
  assert.equal(started.at(-1)!.buffer, name + '.mp3')
  assert.ok(!started.at(-1)!.loop)
}
const count = started.length
db.mute = true
volume()
fx()
say(1)
assert.equal(gains[0].gain.value, 0)
assert.equal(started.length, count)
db.mute = false
page.hidden = true
volume()
assert.equal(gains[0].gain.value, 0)
page.hidden = false
volume()
assert.equal(gains[0].gain.value, db.volume)
db.voice = false
say(1)
assert.equal(started.length, count)
console.log('Verified 11 sound assets, room changes, events, voice ducking, mute and old profiles.')
