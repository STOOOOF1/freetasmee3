import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { loadActors } from './actors'
import { makePart } from './parts'
import { db, user, best, suits, tr, save, type Run } from './profile'
import { $, toast } from './ui'
import { fx } from './audio'
const V = T.Vector3
export const home = new T.Scene(),
  cityScene = new T.Scene(),
  bench = new T.Scene()
const eye = new T.PerspectiveCamera(62, 1, 0.08, 400),
  portrait = new T.PerspectiveCamera(32, 1, 0.05, 20)
const canvas = $<HTMLCanvasElement>('render')
let cpu: ReturnType<typeof import('./software').software> | undefined
let renderer: T.WebGLRenderer, actors: Awaited<ReturnType<typeof loadActors>>
let city: ReturnType<typeof import('./city').createCity>,
  low = false,
  ratio = 1
let post: import('three/addons/postprocessing/EffectComposer.js').EffectComposer | undefined
function light(scene: T.Scene) {
  scene.add(new T.HemisphereLight(0xbce6ff, 0x9377cf, 1.6))
  for (const [color, x, y, z, strength] of [
    [0xffffff, 4, 6, 4, 2.6],
    [0x40eaff, -3, 1, -2, 4.8],
    [0x8772ff, 3, 2, -3, 3.9],
  ]) {
    const l = new T.DirectionalLight(color, strength)
    l.position.set(x, y, z)
    scene.add(l)
  }
}
export const keys = new Set<string>(),
  stick = { x: 0, y: 0 },
  hero = new V(),
  robot = new V()
const target = new V(),
  start = new V(),
  focus = new V()
export let drone = false,
  first = false,
  sprint = false,
  scan = false
let yaw = 0,
  pitch = 0.18,
  intro = 0,
  win = 0,
  end = false,
  active = 0,
  guiding = false
const powered = Array(12).fill(0) as number[]
export function outfit() {
  actors?.style(user().style, suits[user().outfit])
}
export function toggle(k: string) {
  if (k === 'drone') {
    drone = !drone
    if (drone) robot.copy(hero)
    toast(
      drone ? tr('التحكم في VOLT', 'Piloting VOLT') : tr('التحكم في المهندس', 'Controlling engineer')
    )
  }
  if (k === 'camera') first = !first
  if (k === 'run') sprint = !sprint
  if (k === 'scan') scan = !scan
}
export function rotate(x: number, y: number) {
  yaw -= x * 0.005 * db.sens
  pitch = T.MathUtils.clamp(pitch + y * 0.004 * db.sens, -0.48, 0.99)
  intro = 0
}
export function resetMove() {
  keys.clear()
  stick.x = stick.y = 0
  guiding = false
}
export function quality() {
  low =
    !!cpu ||
    db.quality === 'low' ||
    (db.quality === 'auto' &&
      (matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4))
  ratio = Math.min(devicePixelRatio, low ? 1 : 1.6)
  if (renderer) {
    renderer.shadowMap.enabled = !low
    renderer.shadowMap.type = T.PCFSoftShadowMap
    resize()
  }
}
export function resize() {
  if (cpu) {
    cpu.resize()
    eye.aspect = portrait.aspect = innerWidth / innerHeight
    eye.updateProjectionMatrix()
    portrait.updateProjectionMatrix()
    return
  }
  if (!renderer) return
  const w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(ratio)
  renderer.setSize(w, h, false)
  eye.aspect = portrait.aspect = w / h
  eye.updateProjectionMatrix()
  portrait.updateProjectionMatrix()
  if (post) {
    post.setPixelRatio(ratio)
    post.setSize(w, h)
  }
}
export function paint(scene: T.Scene, cam: T.Camera) {
  cpu ? cpu.render(scene, cam) : renderer.render(scene, cam)
}
export async function init() {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!context) {
    cpu = (await import('./software')).software(canvas, powered)
    low = true
    resize()
    document.body.classList.add('cpu')
  } else {
    renderer = new T.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.22
    quality()
    const gen = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment(),
      env = gen.fromScene(room, 0.04).texture
    room.dispose()
    gen.dispose()
    for (const scene of [home, cityScene, bench]) {
      scene.environment = env
      scene.environmentIntensity = scene === cityScene ? 0.55 : 1
    }
  }
  light(home)
  light(bench)
  actors = await loadActors()
  outfit()
  showHome()
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    toast(
      tr('توقف الرسم مؤقتًا. سيُستعاد التقدم عند العودة.', 'Graphics interrupted. Progress is saved.')
    )
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
}
export function showHome() {
  home.add(actors.volt, actors.hero)
  actors.hero.visible = false
  actors.volt.visible = true
  resetMove()
}
const temp = new V()
export function cover(t: number, select: boolean) {
  const el = $(select ? 'avatar' : 'mascot')
  if (!el) return
  const b = el.getBoundingClientRect()
  portrait.position.set(0, 0, 4)
  portrait.lookAt(0, 0, 0)
  const span = 8 * Math.tan((16 * Math.PI) / 180),
    s = span / innerHeight
  portrait.setViewOffset(
    innerWidth,
    innerHeight,
    innerWidth / 2 - b.x - b.width / 2,
    innerHeight / 2 - b.y - b.height / 2,
    innerWidth,
    innerHeight
  )
  actors.hero.visible = select
  actors.volt.visible = !select
  actors.update(t, 0, false)
  const obj = select ? actors.hero : actors.volt
  obj.position.set(0, select ? -b.height * s * 0.45 : Math.sin(t * 1.9) * 0.045, 0)
  obj.scale.setScalar(Math.min(b.height, b.width * (select ? 1.65 : 1.13)) * s * (select ? 0.47 : 0.9))
  obj.rotation.set(
    select ? 0 : 0.05,
    (select ? -0.36 : 0.21) + 0.16 * Math.sin(t * 0.74),
    select ? 0 : -0.12 + 0.04 * Math.cos(t)
  )
  paint(home, portrait)
}
const drops = new T.Group()
export const pickupNames = [
  ['بطارية', 'Battery'],
  ['مصباح', 'Lamp'],
  ['أسلاك', 'Cables'],
]
const dims = [
  [0, 6.3],
  [-1.55, 4.25],
  [1.55, 2.65],
]
let chip: T.Group, marker: T.Group
const caches: T.Group[] = []
function beacon(color: number) {
  const root = new T.Group()
  const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, toneMapped: false })
  for (let j = 0; j < 3; j++) {
    const ring = new T.Mesh(new T.TorusGeometry(0.47 - 0.038 * j, 0.018, 5, 42, 5.6), m)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.04 + j * 0.08
    ring.rotation.z = j * 2
    root.add(ring)
  }
  const bar = new T.Mesh(
    new T.CylinderGeometry(0.25, 0.5, 1.45, 24, 1, true),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.115,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  )
  bar.position.y = 0.72
  root.add(bar)
  return root
}
export function warp() {
  const p = city.sites[active]
  start.copy(p)
  start.z += 8.4
  hero.copy(start)
  robot.copy(hero)
  yaw = 0
  pitch = 0.18
  intro = 0
  resetMove()
  drone = false
  sprint = false
  first = false
  scan = false
  win = 0
  end = false
  actors.hero.rotation.set(0, Math.PI, 0)
  actors.volt.rotation.set(0, 0, 0)
  actors.hero.scale.setScalar(1)
  actors.volt.scale.setScalar(0.72)
  cityScene.add(actors.hero, actors.volt)
  drops.position.copy(p)
}
let loading: Promise<void> | undefined
export async function loadCity() {
  if (!loading)
    loading = (async () => {
      const { createCity } = await import('./city')
      city = createCity(cityScene, low)
      cityScene.add(drops)
      dims.forEach(([x, z], i) => {
        const item = beacon(0xffc353)
        item.position.set(x, 0, z)
        drops.add(item)
        if (i < 2) {
          const model = makePart(i ? 'lamp' : 'battery')
          model.object.scale.setScalar(0.32)
          model.object.position.y = 0.74
          item.add(model.object)
        } else
          for (let j = 0; j < 4; j++) {
            const coil = new T.Mesh(
              new T.TorusGeometry(0.26, 0.04, 8, 24),
              new T.MeshStandardMaterial({ color: j % 2 ? 0x3a333a : 0xff6022, metalness: 0.5 })
            )
            coil.position.y = 0.84
            coil.position.z = j * 0.071
            item.add(coil)
          }
      })
      chip = beacon(0xff63f0)
      chip.position.copy(city.sites[0]).add(new V(9, 0, 4))
      cityScene.add(chip)
      for (const [site, offset] of [
        [1, 2.5],
        [5, -2.5],
        [10, 2.5],
      ]) {
        const cache = beacon(0xb772ff)
        cache.position.copy(city.sites[site]).add(new V(offset, 0, 7))
        const m = makePart(['resistor', 'fuse', 'motor'][caches.length])
        m.object.scale.setScalar(0.24)
        m.object.position.y = 0.68
        cache.add(m.object)
        caches.push(cache)
        cityScene.add(cache)
      }
      marker = beacon(0x57f7ff)
      marker.scale.set(1.65, 1.4, 1.65)
      cityScene.add(marker)
    })()
  await loading
  if (!low && !post && renderer.extensions.has('EXT_color_buffer_float')) {
    try {
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { SSAOPass }] =
        await Promise.all([
          import('three/addons/postprocessing/EffectComposer.js'),
          import('three/addons/postprocessing/RenderPass.js'),
          import('three/addons/postprocessing/UnrealBloomPass.js'),
          import('three/addons/postprocessing/OutputPass.js'),
          import('three/addons/postprocessing/SSAOPass.js'),
        ])
      const stack = new EffectComposer(renderer)
      stack.addPass(new RenderPass(cityScene, eye))
      const ao = new SSAOPass(cityScene, eye, innerWidth, innerHeight, 8)
      ao.kernelRadius = 0.58
      ao.minDistance = 0.0003
      ao.maxDistance = 0.018
      stack.addPass(ao)
      stack.addPass(new UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), 0.38, 0.34, 0.94))
      stack.addPass(new OutputPass())
      post = stack
      resize()
    } catch {
      low = true
    }
  }
}
export function startWorld(r: Run) {
  active = r.q.id - 1
  powered.forEach((_, i) => (powered[i] = best(user(), i + 1) && i !== active ? 1 : 0))
  if (r.cross) powered[active] = 1
  warp()
  intro = 1
  outfit()
}
export function celebrate(final: boolean) {
  end = final
  win = 0.001
  intro = 0
  resetMove()
}
function current(r: Run) {
  target.copy(city.sites[active])
  const next = active === 0 ? dims.findIndex((_, i) => !r.got.includes(i)) : -1
  if (r.cross) target.z -= 10
  else if (next !== -1) {
    target.x += dims[next][0]
    target.z += dims[next][1]
  }
  return next
}
export function distance(r: Run) {
  current(r)
  return (drone ? robot : hero).distanceTo(target)
}
function cacheNear() {
  return caches.findIndex(
    (o, i) =>
      !user().owned.includes(20 + i) && scan && o.position.distanceTo(drone ? robot : hero) < 1.85
  )
}
function isChip() {
  return drone && !user().secret && robot.distanceTo(chip.position) < 1.6
}
export function action(r: Run) {
  const pick = cacheNear()
  if (pick >= 0) {
    const p = user()
    p.coins += 25
    p.owned.push(20 + pick)
    save()
    fx('pick')
    toast([tr('مقاومة', 'Resistor'), tr('مصهر', 'Fuse'), tr('محرك', 'Motor')][pick] + ' · +25 ◈')
    return
  }
  if (isChip()) {
    user().secret = true
    user().coins += 55
    save()
    fx('pick')
    toast(tr('اكتشفت شريحة VOLT السرية! +55', 'Secret VOLT chip found! +55'))
    return
  }
  if (drone) {
    toast(tr('عد للمهندس لإنجاز المهمة', 'Switch to your engineer'))
    return
  }
  if (distance(r) > 2.35) {
    if (hero.distanceTo(target) > 14) warp()
    intro = 0
    guiding = true
    return
  }
  if (r.cross) return 'finish'
  const i = current(r)
  if (i >= 0) {
    r.got.push(i)
    save()
    fx('pick')
    toast(tr('أضفت إلى الحقيبة', 'Collected') + ' • ' + pickupNames[i][db.lang])
    return
  }
  return 'board'
}
function radar(pos: T.Vector3) {
  const map = $<HTMLCanvasElement>('radar')
  if (!map) return
  const g = map.getContext('2d')!
  g.clearRect(0, 0, 256, 196)
  g.save()
  g.translate(128, 98)
  g.scale(2, 2)
  g.strokeStyle = '#507ca6'
  g.lineWidth = 0.5
  for (const p of city.sites) g.strokeRect(p.x - 15, p.z - 15, 30, 30)
  const dot = (p: T.Vector3, c: string, k: number) => {
    g.fillStyle = c
    g.beginPath()
    g.arc(p.x, p.z, k, 0, Math.PI * 2)
    g.fill()
  }
  city.sites.forEach((p, i) =>
    dot(p, i === active ? '#fdb844' : powered[i] > 0.7 ? '#37ffaf' : '#7692b1', 2.4)
  )
  if (scan)
    caches.forEach((o, i) => {
      if (!user().owned.includes(20 + i)) dot(o.position, '#ca8cff', 2.5)
    })
  if (scan && !user().secret) dot(chip.position, '#ff6dff', 2.3)
  dot(target, '#ffdc57', 2)
  g.translate(pos.x, pos.z)
  g.rotate(-yaw)
  g.beginPath()
  g.moveTo(0, -5)
  g.lineTo(3, 3)
  g.lineTo(0, 2)
  g.lineTo(-3, 3)
  g.fillStyle = 'white'
  g.fill()
  g.restore()
}
let frames = 0,
  slow = 0
export function world(r: Run, t: number, dt: number) {
  const p = city.sites[active],
    pos = drone ? robot : hero,
    i = current(r)
  marker.position.copy(target)
  marker.visible = i < 0 && !win
  marker.rotation.y = t
  drops.children.forEach((item, j) => {
    item.visible = active === 0 && !r.got.includes(j)
    item.rotation.y = t
  })
  caches.forEach((o, i) => {
    o.visible = scan && !user().owned.includes(i + 20)
    o.rotation.y = t
  })
  chip.visible = !user().secret && (drone || scan)
  const held = (a: string, b: string) => +(keys.has(a) || keys.has(b))
  const x = stick.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
    z = stick.y + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  if (Math.hypot(x, z) > 0.08) {
    intro = 0
    guiding = false
  }
  if (guiding && !win) {
    temp.subVectors(target, pos)
    if (temp.length() < 1.15) guiding = false
    else yaw = Math.atan2(-temp.x, -temp.z)
  }
  const forward = new V(-Math.sin(yaw), 0, -Math.cos(yaw)),
    right = new V(Math.cos(yaw), 0, -Math.sin(yaw))
  const move = forward
    .clone()
    .multiplyScalar(guiding ? 1 : -z)
    .addScaledVector(right, x)
  const walking = !win && move.length() > 0.08,
    running = sprint || keys.has('ShiftLeft') || keys.has('ShiftRight')
  if (walking) {
    move
      .normalize()
      .multiplyScalar(
        Math.min(0.13, dt) * (drone ? 6 : running ? (user().owned.includes(11) ? 9.8 : 7) : 4.5)
      )
    if (city.canWalk(pos.x + move.x, pos.z, drone)) pos.x += move.x
    if (city.canWalk(pos.x, pos.z + move.z, drone)) pos.z += move.z
    if (!drone) actors.hero.rotation.y = Math.atan2(move.x, move.z)
  }
  if (!drone) robot.copy(hero).addScaledVector(right, -0.97).addScaledVector(forward, 0.38)
  actors.hero.position.copy(hero)
  actors.hero.visible = !!win || drone || !first
  actors.volt.position.copy(robot)
  actors.volt.position.y = (drone ? 0.53 : 1.55) + Math.sin(t * 2.4) * 0.083
  actors.volt.visible = !!win || !first || !drone
  actors.volt.rotation.y = yaw + (drone ? Math.PI : 0.23)
  actors.update(t, walking && !drone ? 1 : 0, !!win)
  if (win || r.cross) powered[active] = Math.min(1, powered[active] + dt * 0.95)
  if (end) powered.forEach((v, j) => (powered[j] = Math.min(1, v + dt * 0.56)))
  city.update(t, dt, powered, active, !!win, scan)
  if (win) {
    win += dt
    if (end) {
      const a = win * 0.44
      eye.position.set(54 * Math.sin(a), 14 + win * 3, 54 * Math.cos(a))
      eye.lookAt(0, 5, 0)
    } else {
      eye.position.copy(p).add(new V(Math.sin(win * 0.6 - 0.72) * 6, 2 + win * 1.2, 7 + win * 0.65))
      eye.lookAt(p.x, 2, p.z - 2)
    }
  } else {
    intro = Math.max(0, intro - dt * 0.64)
    focus.copy(pos)
    focus.y = drone ? 0.8 : first ? 1.58 : 1.43
    const aim = forward.clone().multiplyScalar(Math.cos(pitch))
    aim.y = -Math.sin(pitch)
    let follow = first ? 0 : drone ? 2.5 : 4.1
    for (let q = 0.25; q < follow; q += 0.25)
      if (!city.canWalk(pos.x - aim.x * q, pos.z - aim.z * q, drone)) {
        follow = Math.max(0.16, q - 0.2)
        break
      }
    eye.position.copy(focus).addScaledVector(aim, first ? 0.08 : -follow)
    if (intro) {
      eye.position.y += intro * 2.4
      eye.position.x -= intro * 3
    }
    eye.lookAt(focus.clone().addScaledVector(aim, first ? 2 : 5.4))
    eye.updateMatrixWorld()
    const d = pos.distanceTo(target),
      b = $('beacon')
    if (b) {
      temp.copy(target)
      temp.y = 2.12
      temp.project(eye)
      b.style.left = Math.min(84, Math.max(16, 50 + (temp.z > 1 ? -1 : 1) * temp.x * 50)) + '%'
      b.style.top = Math.min(65, Math.max(22, 50 - temp.y * 50)) + '%'
      b.textContent =
        (i < 0
          ? r.cross
            ? tr('العبور', 'Cross')
            : tr('لوحة التحكم', 'Console')
          : pickupNames[i][db.lang]) +
        '  ·  ' +
        d.toFixed(1) +
        ' m'
      const a = $('use')
      if (a)
        a.textContent =
          cacheNear() >= 0
            ? tr('اجمع القطعة', 'Collect part')
            : isChip()
              ? tr('اجمع الشريحة', 'Get chip')
              : drone
                ? 'VOLT'
                : d > 2.35
                  ? tr('توجّه للهدف', 'Guide me')
                  : r.cross
                    ? tr('إتمام العبور', 'Finish')
                    : i >= 0
                      ? tr('التقاط', 'Collect')
                      : tr('فتح اللوحة', 'Connect')
      radar(pos)
    }
  }
  if (!low && post) post.render(dt)
  else paint(cityScene, eye)
  if (db.quality === 'auto' && !low) {
    frames++
    if (dt > 0.038) slow++
    if (frames === 50) {
      if (slow > 27) {
        low = true
        ratio = Math.min(1, devicePixelRatio)
        renderer.shadowMap.enabled = false
        resize()
      }
      slow = frames = 0
    }
  }
}
