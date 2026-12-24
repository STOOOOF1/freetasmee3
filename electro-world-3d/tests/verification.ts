import assert from 'node:assert/strict'
import { part, probe, solve, type Network } from '../src/circuit'
import { task, check, type Task } from '../src/missions'
import { count, player, evaluate, read, db, type Run } from '../src/profile'
let total = 0
function test(ok: boolean, label: string) {
  assert.ok(ok, label)
  total++
}
function close(actual: number, expected: number) {
  test(Math.abs(actual - expected) < 0.003, actual + ' ≠ ' + expected)
}
function wires(...pairs: number[]) {
  return Array.from({ length: pairs.length / 2 }, (_, i) => ({ a: pairs[i * 2], b: pairs[2 * i + 1] }))
}
function set(q: Task, ...pairs: number[]) {
  q.net.wires = wires(...pairs)
}
const sp = {
  parts: [part('battery', 6), part('resistor', 12), part('resistor', 24)],
  wires: wires(0, 2, 3, 4, 5, 1),
}
let r = solve(sp)
close(r.current, 1 / 6)
close(r.eq, 36)
close(r.drop[1], 2)
close(r.drop[2], 4)
close(r.watts, 1)
sp.wires = wires(0, 2, 3, 1, 0, 4, 5, 1)
r = solve(sp)
close(r.current, 0.75)
close(r.eq, 8)
close(r.amps[1], 0.5)
close(r.amps[2], 0.25)
close(r.watts, 4.5)
test(solve({ ...sp, wires: wires(0, 1) }).status === 'short', 'short')
test(solve({ ...sp, wires: wires(0, 22) }).status === 'invalid', 'index')
test(solve({ ...sp, wires: [] }).status === 'open', 'open')
test(probe(solve({ ...sp, wires: [] }), 0, 2) === null, 'floating')
for (const k of ['lamp', 'fuse'] as const) {
  const n: Network = {
    parts: [part('battery', 12), part(k), part('resistor', 2)],
    wires: wires(0, 2, 3, 4, 5, 1),
  }
  test(solve(n).burn.includes(1), 'overload ' + k)
  n.parts[1].failed = true
  test(solve(n).status === 'open', 'failed ' + k)
}
const volt = {
  parts: [part('battery'), part('resistor'), part('voltmeter')],
  wires: wires(0, 2, 1, 3, 2, 4, 3, 5),
}
close(solve(volt).drop[2], 6)
const multi = {
  parts: [part('battery'), part('battery'), part('resistor')],
  wires: wires(1, 2, 0, 4, 5, 3),
}
close(solve(multi).drop[2], 12)
for (let seed = 0; seed < 3; seed++) {
  const p = player('فحص')
  for (let i = 1; i <= 12; i++) {
    let q = task(i, 0, () => seed / 3)
    test(check(q) !== 'win', 'no initial win ' + i)
    let parts = q.net.parts
    switch (i) {
      case 1:
        set(q, 0, 3, 1, 2)
        break
      case 2:
      case 9: {
        const f = q.net.wires[q.fault],
          s = solve(q.net)
        close(Math.abs(probe(s, f.a, f.b)!), 6)
        q.found = q.scan = true
        f.broken = false
        break
      }
      case 3:
        set(q, 0, 2, 3, 4, 5, 1)
        test(check(q) === 'openTest', 'open test')
        parts[2].closed = true
        break
      case 4:
        set(q, 0, 2, 3, 4, 5, 1)
        test(check(q) !== 'win', 'insulator')
        parts[2].material = seed ? 'graphite' : 'copper'
        break
      case 5:
      case 6:
        if (i === 5) set(q, 0, 2, 3, 4, 5, 1)
        else set(q, 0, 2, 3, 1, 2, 4, 3, 5)
        test(check(q) === 'disconnect', 'disconnect')
        parts[1].closed = false
        test(check(q) === 'restore', 'restore')
        parts[1].closed = true
        break
      case 7:
      case 10:
        set(q, 0, 2, 3, 1, 0, 4, 5, 1)
        test(check(q) !== 'win', 'bypass')
        set(q, 0, 6, 7, 2, 3, 1, 7, 4, 5, 1)
        parts[3].closed = true
        break
      case 8:
      case 12:
        set(q, 0, 2, 3, 4, 5, 6, 7, 1)
        test(check(q) !== 'win', 'incorrect R')
        parts[2].value = 6 / q.target - 12
        if (i === 12) {
          test(check(q) === 'next', 'calibration')
          q = task(12, 1)
          set(q, 0, 6, 7, 8, 9, 2, 3, 1, 9, 4, 5, 1)
          q.net.parts[4].closed = true
        }
        break
      case 11:
        set(q, 0, 2, 3, 1, 0, 4, 5, 1, 0, 6, 7, 1)
        test(check(q) === 'budget', 'over budget')
        q.net.wires.splice(4)
        break
    }
    test(q.net.wires.length === q.opt, 'wire budget ' + i)
    test(check(q) === 'win', 'level ' + i)
    const run: Run = {
      q,
      mode: 'story',
      seconds: 25,
      tries: 1,
      errors: [],
      diff: 0,
      bonus: false,
      hints: 0,
      got: [],
      cross: false,
      limit: 0,
    }
    p.records.push(evaluate(run))
    p.run = run
    test(count(p) === i, 'progress')
  }
  const restored = read({ getItem: () => JSON.stringify({ ...db, players: [p] }) }).players[0]
  test(count(restored) === 12 && check(restored.run!.q) === 'win', 'save/load')
  console.log('All 12 electrical missions passed for variant ' + (seed + 1))
}
console.log(total + ' assertions passed')
// Rendering-independent movement and environmental checks.
import * as T from 'three'
import { createCity } from '../src/city'
import { makePart } from '../src/parts'
import type { Kind } from '../src/circuit'
for (const kind of [
  'lamp',
  'switch',
  'motor',
  'bell',
  'battery',
  'fuse',
  'ammeter',
  'voltmeter',
  'material',
  'resistor',
  'socket',
] as Kind[]) {
  const item = makePart(kind)
  for (let i = 0; i < 8; i++)
    item.update(i / 4, i / 8, i % 2 === 1, i % 3 === 1, kind === 'material' ? 'copper' : '12')
  const box = new T.Box3().setFromObject(item.object)
  test(Number.isFinite(box.max.y) && box.min.x < 0 && box.max.x > 0, kind)
}
const ctx = new Proxy({} as Record<string, unknown>, { get: (o, k) => o[k as string] ?? (() => {}) })
Object.defineProperty(globalThis, 'document', {
  value: { documentElement: { lang: 'ar' }, createElement: () => ({ getContext: () => ctx }) },
  configurable: true,
})
for (const low of [false, true]) {
  const scene = new T.Scene()
  const city = createCity(scene, low)
  test(city.sites.length === 12, 'sites')
  for (const [i, p] of city.sites.entries()) {
    city.update(i, 0.016, Array(12).fill(0), i, false, true)
    for (let dz = 1; dz < 8.6; dz += 0.2)
      test(city.canWalk(p.x, p.z + dz, false), 'console approach ' + i)
    if (i === 0) {
      test(!city.canWalk(p.x + 9, p.z + 6, false) && city.canWalk(p.x + 9, p.z + 6, true), 'drone door')
    }
    if (i === 3) test(!city.canWalk(p.x, p.z - 6, false), 'closed bridge')
    city.update(i + 1, 0.016, Array(12).fill(1), i, true, false)
    if (i === 3)
      for (let dz = 1; dz >= -10; dz -= 0.2) test(city.canWalk(p.x, p.z + dz, false), 'bridge path')
  }
  scene.traverse((o) => {
    if (o instanceof T.InstancedMesh) test(o.instanceMatrix.array.every(Number.isFinite), 'matrices')
  })
}
console.log('Simulation, profiles, components, city and collision checks passed:', total)
