import type { Mode, Task } from './missions'
export type RecordLine = {
  id: number
  mode: Mode
  mastery: number
  stars: number
  tries: number
  time: number
  score: number
  errors: string[]
  date: string
}
export type Run = {
  q: Task
  mode: Mode
  tries: number
  errors: string[]
  seconds: number
  hints: number
  got: number[]
  cross: boolean
  limit: number
  diff: number
  bonus: boolean
}
export const player = (name: string) => ({
  name,
  records: [] as RecordLine[],
  xp: 0,
  coins: 0,
  style: 0,
  outfit: 0,
  owned: [0],
  secret: false,
  run: null as Run | null,
  lab: null as Task | null,
})
export type Player = ReturnType<typeof player>
const initial = {
  lang: 0,
  volume: 0.55,
  ambience: 0.6,
  voice: true,
  mute: false,
  quality: 'auto',
  sens: 1,
  grade: 1,
  diff: 0,
  current: 0,
  players: [player('نور')],
}
const key = 'electro.world.v1'
export function read(store: Pick<Storage, 'getItem'>) {
  try {
    const raw = JSON.parse(store.getItem(key) || 'null')
    if (raw?.players?.[raw.current]?.records) return { ...initial, ...raw } as typeof initial
  } catch {}
  return structuredClone(initial)
}
export const db =
  typeof window === 'undefined'
    ? structuredClone(initial)
    : read({ getItem: (k) => window.localStorage.getItem(k) })
export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db))
  } catch {
    document.body.classList.add('storage-failed')
  }
}
export const user = () => db.players[db.current]
export const best = (p: Player, id: number) =>
  p.records.filter((r) => r.mode === 'story' && r.id === id).sort((a, b) => b.score - a.score)[0]
export const count = (p = user()) =>
  new Set(p.records.filter((r) => r.mode === 'story').map((r) => r.id)).size
export function evaluate(run: Run): RecordLine {
  const { q, tries, seconds, errors, diff, mode, hints } = run
  const extra = Math.max(0, q.net.wires.length - q.opt)
  const mastery = Math.max(
    60,
    100 - Math.min(24, errors.length * 4) - Math.min(10, hints * 2) - Math.min(6, extra * 3)
  )
  const efficiency =
    100 -
    Math.min(40, extra * 12) -
    Math.min(25, errors.length * 5) -
    Math.min(30, Math.floor(seconds / (8 + q.id)))
  const score = mastery * 7 + efficiency * 3 + diff * 25
  return {
    id: q.id,
    mode,
    mastery,
    stars: score >= 910 ? 3 : score >= 790 ? 2 : 1,
    tries,
    time: Math.ceil(seconds),
    score,
    errors: errors.slice(),
    date: new Date().toISOString(),
  }
}
export const tr = (a: string, b: string) => (db.lang ? b : a)
export const fmt = (s: number) =>
  [Math.floor(s / 60), Math.floor(s % 60)].map((v) => String(v).padStart(2, '0')).join(':')
export const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  )
export const ranks = [
  ['مكتشف الطاقة', 'Energy scout'],
  ['مهندس المستقبل', 'Future engineer'],
  ['خبير التوصيلات', 'Wiring expert'],
  ['محقق الأعطال', 'Fault detective'],
  ['عبقري الدوائر', 'Circuit genius'],
  ['أسطورة الكهرباء', 'Electric legend'],
]
export const level = () => 1 + Math.floor(user().xp / 240)
export const rank = () => ranks[Math.min(5, level() - 1)][db.lang]
export const suits = ['#25e9ff', '#fcb13a', '#ec75ff', '#7bffab', '#ff577d']
