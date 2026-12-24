// Resistive DC modified nodal analysis. Wire resistance makes per-lead flow observable.
export type Kind =
  | 'battery'
  | 'lamp'
  | 'switch'
  | 'resistor'
  | 'motor'
  | 'bell'
  | 'fuse'
  | 'ammeter'
  | 'voltmeter'
  | 'material'
  | 'socket'
export type Part = {
  kind: Kind
  value: number
  limit?: number
  closed: boolean
  failed?: boolean
  material?: string
  name?: string
}
export type Wire = { a: number; b: number; broken?: boolean }
export type Network = { parts: Part[]; wires: Wire[] }
export const media: Record<string, number> = {
  glass: Infinity,
  rubber: Infinity,
  copper: 0.002,
  graphite: 4,
}
export const part = (
  kind: Kind,
  value = {
    battery: 6,
    lamp: 12,
    switch: 0.001,
    resistor: 12,
    motor: 12,
    bell: 24,
    fuse: 0.002,
    ammeter: 0.001,
    voltmeter: 1e7,
    material: 1,
    socket: 0.002,
  }[kind],
  limit?: number
): Part => ({
  kind,
  value,
  limit: limit ?? (kind === 'lamp' ? 4 : kind === 'fuse' ? 1 : undefined),
  closed: kind !== 'switch',
  material: kind === 'material' ? 'glass' : undefined,
})
export const resistance = (p: Part) =>
  p.failed || !p.closed
    ? Infinity
    : p.kind === 'material'
      ? (media[p.material!] ?? Infinity)
      : Math.max(0.0001, p.value)
class Sets {
  parent: number[]
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i)
  }
  find(i: number): number {
    return this.parent[i] === i ? i : (this.parent[i] = this.find(this.parent[i]))
  }
  join(a: number, b: number) {
    this.parent[this.find(a)] = this.find(b)
  }
}
function gauss(A: Float64Array[]) {
  const n = A.length
  for (let i = 0; i < n; i++) {
    let k = i
    for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j
    if (Math.abs(A[k][i]) < 1e-12) return null
    ;[A[k], A[i]] = [A[i], A[k]]
    const d = A[i][i]
    for (let j = i; j <= n; j++) A[i][j] /= d
    for (let j = 0; j < n; j++)
      if (i !== j) {
        const s = A[j][i]
        if (s) for (let l = i; l <= n; l++) A[j][l] -= s * A[i][l]
      }
  }
  const v = A.map((r) => r[n])
  return v.every(Number.isFinite) ? v : null
}
export function solve({ parts, wires }: Network) {
  const n = parts.length * 2,
    groups = new Sets(n),
    metal = new Sets(n)
  const blank = (status: string) => ({
    status,
    volts: Array<number>(n).fill(0),
    amps: parts.map(() => 0),
    power: parts.map(() => 0),
    drop: parts.map(() => 0),
    flow: wires.map(() => 0),
    current: 0,
    watts: 0,
    eq: Infinity,
    burn: [] as number[],
    islands: Array.from({ length: n }, (_, i) => i),
  })
  if (
    n > 128 ||
    wires.length > 256 ||
    parts.some(
      (p) => !Number.isFinite(p.value) || p.value <= 0 || (p.kind === 'battery' && p.value > 12)
    ) ||
    wires.some((w) => [w.a, w.b].some((i) => !Number.isInteger(i) || i < 0 || i >= n))
  )
    return blank('invalid')
  const edges: { a: number; b: number; r: number }[] = [],
    sources: number[] = []
  function link(a: number, b: number, r: number) {
    if (!isFinite(r)) return
    edges.push({ a, b, r })
    groups.join(a, b)
    if (r < 0.01) metal.join(a, b)
  }
  wires.forEach((w) => {
    if (!w.broken) link(w.a, w.b, 0.0001)
  })
  parts.forEach((p, i) => {
    if (p.kind === 'battery' && !p.failed && p.closed) {
      sources.push(i)
      groups.join(2 * i, 2 * i + 1)
    } else link(2 * i, 2 * i + 1, resistance(p))
  })
  if (sources.some((i) => metal.find(2 * i) === metal.find(2 * i + 1))) return blank('short')
  const N = n + sources.length,
    A = Array.from({ length: N }, () => new Float64Array(N + 1))
  for (const { a, b, r } of edges) {
    const g = 1 / r
    A[a][a] += g
    A[b][b] += g
    A[a][b] -= g
    A[b][a] -= g
  }
  sources.forEach((i, k) => {
    const a = 2 * i,
      b = a + 1,
      j = n + k
    A[j][a] = A[a][j] = 1
    A[j][b] = A[b][j] = -1
    A[j][N] = parts[i].value
  })
  const islands = Array.from({ length: n }, (_, i) => groups.find(i))
  // Ground one node per isolated island. Probes crossing floating islands are undefined.
  for (const root of new Set(islands)) {
    A[root].fill(0)
    A[root][root] = 1
  }
  const x = gauss(A)
  if (!x) return blank('invalid')
  const volts = x.slice(0, n),
    drop = parts.map((_, i) =>
      islands[2 * i] === islands[2 * i + 1] ? volts[2 * i] - volts[2 * i + 1] : 0
    )
  const amps = parts.map((p, i) =>
    sources.includes(i) ? x[n + sources.indexOf(i)] : drop[i] / resistance(p)
  )
  const flow = wires.map((w) => (w.broken ? 0 : (volts[w.a] - volts[w.b]) / 0.0001))
  const power = amps.map((a, i) => Math.abs(a * drop[i]))
  const burn = parts.flatMap((p, i) =>
    p.limit &&
    (p.kind === 'lamp' ? power[i] : p.kind === 'fuse' ? Math.abs(amps[i]) : 0) > p.limit + 1e-6
      ? [i]
      : []
  )
  const current = sources.reduce((s, i) => s + Math.max(-amps[i], 0), 0),
    watts = sources.reduce((s, i) => s - amps[i] * parts[i].value, 0)
  const eq = sources.length === 1 && current > 1e-10 ? parts[sources[0]].value / current : Infinity
  if (sources.some((i) => Math.abs(amps[i]) > 100)) return blank('short')
  return {
    status: burn.length ? 'overload' : current > 1e-5 ? 'live' : 'open',
    volts,
    drop,
    amps,
    power,
    flow,
    current,
    watts,
    eq,
    burn,
    islands,
  }
}
export function probe(r: ReturnType<typeof solve>, a: number, b: number) {
  return r.islands[a] === r.islands[b] ? r.volts[a] - r.volts[b] : null
}
