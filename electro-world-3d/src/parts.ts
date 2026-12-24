/**
 * Original workbench component models. Local +Y points up, +Z faces the user.
 * The two binding posts end at (±1.4, .33, 0). Geometry is baked by finish
 * rather than by primitive. Only moving parts and changing finishes are split.
 * Materials and textures belong to this instance, so the bench can dispose
 * an entire unit by traversing its object tree.
 */
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type XYZ = [number, number, number]
type Tick = (t: number, power: number, closed: boolean, failed: boolean, reading: string) => void
export type Part = { object: T.Group; update: Tick }
const half = Math.PI / 2,
  tau = Math.PI * 2
const xAxis: XYZ = [0, 0, -half],
  zAxis: XYZ = [half, 0, 0],
  origin: XYZ = [0, 0, 0]
const ink = 0x081424,
  navy = 0x173552,
  steel = 0x6b91ad,
  silver = 0xcfe5f4
const gold = 0xffc470,
  cu = 0xd6763b,
  cyan = 0x53eeff,
  red = 0xff4c65,
  mint = 0x50ffc1
const sides = [-1, 1] as const
type Finish = 'alloy' | 'paint' | 'led' | T.Material
type Streams = { p: number[]; n: number[]; rgb: number[]; i: number[] }
function finishMaterial(finish: Finish): T.Material {
  if (typeof finish !== 'string') return finish
  if (finish === 'led') return new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  return new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: finish === 'alloy' ? 0.72 : 0.22,
    roughness: finish === 'alloy' ? 0.29 : 0.54,
  })
}

/** Static mesh compiler. Keeps cylinder and lathe indices and drops unused UVs. */
class Build {
  private batches = new Map<Finish, Streams>()
  put(g: T.BufferGeometry, color: number, finish: Finish, at: XYZ = origin, rot: XYZ = origin) {
    let s = this.batches.get(finish)
    if (!s) {
      s = { p: [], n: [], rgb: [], i: [] }
      this.batches.set(finish, s)
    }
    const base = s.p.length / 3,
      c = new T.Color(color)
    if (rot !== origin) g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2])
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal')
    for (let k = 0; k < p.count; k++) {
      s.p.push(p.getX(k) + at[0], p.getY(k) + at[1], p.getZ(k) + at[2])
      s.n.push(n.getX(k), n.getY(k), n.getZ(k))
      s.rgb.push(c.r, c.g, c.b)
    }
    if (g.index) for (const i of g.index.array) s.i.push(base + i)
    else for (let i = 0; i < p.count; i++) s.i.push(base + i)
    g.dispose()
  }
  box(at: XYZ, size: XYZ, tint: number, mat: Finish = 'alloy', bevel = 0, rot: XYZ = origin) {
    this.put(
      bevel ? new RoundedBoxGeometry(...size, 1, bevel) : new T.BoxGeometry(...size),
      tint,
      mat,
      at,
      rot
    )
  }
  drum(
    at: XYZ,
    r: number,
    h: number,
    tint: number,
    mat: Finish = 'alloy',
    rot: XYZ = origin,
    seg = 24,
    top = r
  ) {
    this.put(new T.CylinderGeometry(top, r, h, seg), tint, mat, at, rot)
  }
  ring(
    at: XYZ,
    r: number,
    tube: number,
    tint: number,
    mat: Finish = 'alloy',
    rot: XYZ = zAxis,
    segments = 28
  ) {
    this.put(new T.TorusGeometry(r, tube, 6, segments), tint, mat, at, rot)
  }
  wire(points: XYZ[], r: number, tint: number, mat: Finish = 'alloy', n = 12) {
    this.put(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), n, r, 6, false),
      tint,
      mat
    )
  }
  shell(
    profile: [number, number][],
    tint: number,
    mat: Finish = 'alloy',
    at: XYZ = origin,
    rot: XYZ = origin
  ) {
    this.put(
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        32
      ),
      tint,
      mat,
      at,
      rot
    )
  }
  plate(
    at: XYZ,
    points: [number, number][],
    depth: number,
    tint: number,
    mat: Finish,
    bevel = 0,
    rot: XYZ = origin
  ) {
    const outline = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
    outline.closePath()
    this.put(
      new T.ExtrudeGeometry(outline, {
        depth,
        bevelEnabled: !!bevel,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 1,
      }).rotateX(-half),
      tint,
      mat,
      at,
      rot
    )
  }
  flush(parent: T.Object3D) {
    for (const [mat, s] of this.batches) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(s.rgb, 3))
      g.setIndex(s.i)
      const mesh = new T.Mesh(g, finishMaterial(mat))
      mesh.castShadow = mesh.receiveShadow = !mesh.material.transparent
      parent.add(mesh)
    }
    this.batches.clear()
  }
}
function indicator(color: number) {
  return new T.MeshBasicMaterial({ color, toneMapped: false })
}
function glass(color: number, opacity: number) {
  return new T.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    metalness: 0.18,
    roughness: 0.14,
    depthWrite: false,
  })
}
function cut(w: number, d: number, c: number): [number, number][] {
  return [
    [-w + c, -d],
    [w - c, -d],
    [w, -d + c],
    [w, d - c],
    [w - c, d],
    [-w + c, d],
    [-w, d - c],
    [-w, -d + c],
  ]
}
function addDeck(b: Build, ticks: Tick[], polar: boolean) {
  const status = indicator(steel)
  b.plate([0, 0.022, 0], cut(1.62, 0.905, 0.23), 0.055, ink, 'paint', 0.02)
  b.plate([0, 0.08, 0], cut(1.623, 0.906, 0.23), 0.01, steel, 'alloy', 0.006)
  b.plate([0, 0.1, 0], cut(1.602, 0.888, 0.23), 0.026, navy, 'paint', 0.013)
  // Etched ground plane and copper feed strips
  b.plate([0, 0.14, 0], cut(1.105, 0.692, 0.16), 0.003, ink, 'paint')
  for (const s of sides) {
    for (const z of sides) {
      b.drum([1.35 * s, 0.145, 0.652 * z], 0.065, 0.018, ink, 'paint', origin, 12)
      b.drum([1.35 * s, 0.157, 0.652 * z], 0.048, 0.019, silver, 'alloy', origin, 8, 0.042)
      b.box([1.35 * s, 0.168, 0.652 * z], [0.064, 0.004, 0.013], ink, 'paint', 0, [0, s * z * 0.73, 0])
      b.box([s * 0.85, 0.142, 0.802 * z], [0.47, 0.006, 0.021], steel)
      for (let j = 0; j < 3; j++)
        b.box(
          [s * (0.44 + 0.066 * j), 0.143, 0.802 * z],
          [0.03, 0.007, 0.075],
          j === 0 ? cyan : steel,
          j === 0 ? 'led' : 'alloy',
          0,
          [0, s * z * 0.39, 0]
        )
    }
    b.box([s * 1.1, 0.158, 0], [0.61, 0.028, 0.166], cu)
    b.box([s * 1.1, 0.175, 0], [0.61, 0.006, 0.044], gold)
    // A shallow recessed banana jack, visible even in the overhead view
    const p = polar ? (s < 0 ? red : cyan) : gold
    b.drum([s * 1.4, 0.164, 0], 0.227, 0.044, ink, 'paint', origin, 24, 0.212)
    b.drum([s * 1.4, 0.195, 0], 0.195, 0.035, polar ? p : steel, 'paint')
    b.ring([s * 1.4, 0.217, 0], 0.182, 0.015, p, 'led')
    b.drum([s * 1.4, 0.248, 0], 0.151, 0.092, cu, 'alloy', origin, 12, 0.143)
    b.drum([s * 1.4, 0.302, 0], 0.144, 0.016, gold)
    b.ring([s * 1.4, 0.309, 0], 0.114, 0.021, 0xffe7b2)
    b.drum([s * 1.4, 0.314, 0], 0.089, 0.013, ink, 'paint')
    if (polar) {
      b.box([s * 1.4, 0.157, -0.408], [0.191, 0.009, 0.055], p, 'led')
      if (s < 0) b.box([s * 1.4, 0.158, -0.408], [0.055, 0.009, 0.191], p, 'led')
    }
  }
  b.box([0, 0.143, 0.807], [0.62, 0.01, 0.081], ink, 'paint')
  b.box([0, 0.15, 0.807], [0.55, 0.01, 0.036], 0xffffff, status)
  b.box([0, 0.143, -0.8], [0.62, 0.008, 0.023], steel)
  ticks.push((_t, p, c, f) =>
    status.color.setHex(f ? red : p > 0.00001 ? mint : c ? 0x5395c0 : 0x465c73)
  )
}

function battery(b: Build) {
  const y = 0.603,
    r = 0.437
  for (const s of sides) {
    b.box([s * 0.9, 0.28, 0], [0.24, 0.235, 0.8], steel, 'alloy', 0.05)
    b.box([s * 1.034, 0.422, 0], [0.08, 0.51, 0.277], gold, 'alloy', 0.028)
    b.drum([s * 0.974, y, 0], 0.204, 0.081, silver, 'alloy', xAxis)
    b.drum([s * 0.912, y, 0], 0.4, 0.056, silver, 'alloy', xAxis)
    b.drum([s * 0.694, y, 0], r, 0.398, s < 0 ? 0xf04654 : 0x1d9fcc, 'paint', xAxis, 36)
    for (const x of [0.499, 0.875])
      b.ring([s * x, y, 0], r - 0.012, 0.022, silver, 'alloy', [0, half, 0])
    const sh: XYZ = [-0.2, 0, 0]
    b.box([s * 0.695, 1.036, 0.086], [0.218, 0.014, 0.053], 0xffffff, 'led', 0, sh)
    if (s < 0) b.box([s * 0.695, 1.038, 0.086], [0.053, 0.014, 0.22], 0xffffff, 'led', 0, sh)
  }
  b.drum([0, y, 0], r, 1.0, 0x0e314b, 'alloy', xAxis, 36)
  for (const s of sides) b.ring([s * 0.43, y, 0], r, 0.009, cyan, 'led', [0, half, 0])
  b.plate(
    [0, 1.055, 0.02],
    [
      [0.13, -0.263],
      [-0.186, 0.035],
      [-0.04, 0.035],
      [-0.135, 0.269],
      [0.183, -0.054],
      [0.042, -0.054],
    ],
    0.014,
    gold,
    'led'
  )
  b.box([0, 0.381, 0.553], [1.04, 0.198, 0.156], ink, 'paint', 0.046)
  for (let i = -3; i <= 3; i++) b.box([i * 0.127, 0.484, 0.552], [0.092, 0.013, 0.083], mint, 'led')
}

/** Small additive point-spread texture. No post-processing pass required. */
function halo(parent: T.Group, at: XYZ, size: number, color: number) {
  const n = 64,
    pixels = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31.5),
        k = 4 * (y * n + x)
      pixels[k] = pixels[k + 1] = pixels[k + 2] = 255
      pixels[k + 3] = Math.round(255 * (1 - r) ** 3)
    }
  const map = new T.DataTexture(pixels, n, n)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const bloom = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  )
  bloom.position.set(...at)
  bloom.scale.setScalar(size)
  parent.add(bloom)
  return bloom
}
function lamp(base: Build, obj: T.Group, ticks: Tick[]) {
  base.drum([0, 0.219, 0], 0.668, 0.144, steel, 'alloy', origin, 32, 0.61)
  base.drum([0, 0.308, 0], 0.596, 0.072, ink, 'paint', origin, 32, 0.56)
  base.ring([0, 0.314, 0], 0.566, 0.019, cu)
  base.drum([0, 0.393, 0], 0.319, 0.151, cu)
  base.drum([0, 0.465, 0], 0.277, 0.026, ink, 'paint')
  base.drum([0, 0.477, 0], 0.085, 0.014, gold)
  for (let i = 0; i < 4; i++) base.ring([0, 0.359 + i * 0.052, 0], 0.314, 0.028, i === 3 ? ink : gold)
  const bulb = new T.Group(),
    b = new Build()
  obj.add(bulb)
  for (const s of sides) {
    base.box([s * 0.73, 0.221, 0], [0.4, 0.094, 0.128], gold)
    base.drum([s * 0.48, 0.342, 0], 0.037, 0.044, silver)
    b.wire(
      [
        [s * 0.107, 0.492, 0],
        [s * 0.147, 0.754, -0.014],
        [s * 0.241, 1.004, 0.01],
      ],
      0.022,
      silver
    )
  }
  const globe = glass(0xb3e5fb, 0.29)
  b.shell(
    [
      [0.279, 0.477],
      [0.29, 0.6],
      [0.337, 0.71],
      [0.469, 0.863],
      [0.516, 0.97],
      [0.527, 1.108],
      [0.507, 1.233],
      [0.452, 1.342],
      [0.368, 1.427],
      [0.251, 1.502],
      [0.123, 1.537],
      [0, 1.548],
    ],
    0xffffff,
    globe
  )
  // Curved reflections in the blown glass
  const glint = new T.MeshBasicMaterial({
    color: 0xf0feff,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  })
  b.wire(
    [
      [-0.414, 1.36, -0.135],
      [-0.324, 1.418, -0.21],
      [-0.221, 1.449, -0.235],
      [-0.107, 1.466, -0.276],
    ],
    0.02,
    0xffffff,
    glint
  )
  b.wire(
    [
      [0.326, 1.348, 0.296],
      [0.388, 1.273, 0.303],
      [0.43, 1.16, 0.297],
    ],
    0.011,
    0xffffff,
    glint
  )
  const coil = indicator(cu),
    contact = indicator(ink)
  const path: XYZ[] = []
  for (let i = 0; i <= 36; i++)
    path.push([
      -0.247 + (0.494 * i) / 36,
      1.032 + 0.049 * Math.sin(i * 1.04),
      0.073 * Math.cos(i * 1.04),
    ])
  b.wire(path, 0.021, 0xffffff, coil, 54)
  base.ring([0, 0.289, 0], 0.616, 0.021, 0xffffff, contact)
  b.flush(bulb)
  const bloom = halo(bulb, [0, 1.13, 0], 3.55, 0xffab36)
  const ember = new T.Color(0xa57450),
    fire = new T.Color(0xfff4b0)
  ticks.push((_t, p, c, f) => {
    bulb.visible = c !== false
    const a = f || !c ? 0 : Math.sqrt(p)
    globe.color.setHex(f ? 0x403740 : 0xb3e5fb)
    globe.emissive.setHex(0xffac32).multiplyScalar(3.4 * a)
    globe.opacity = f ? 0.75 : 0.29 + 0.39 * a
    coil.color
      .copy(ember)
      .lerp(fire, Math.min(1, a * 2))
      .multiplyScalar(f ? 0.05 : 1)
    contact.color.setHex(f ? red : !c ? cyan : a > 0 ? gold : ink)
    bloom.visible = a > 0
    bloom.material.opacity = 0.93 * a
  })
}

function lever(b: Build, obj: T.Group, ticks: Tick[]) {
  b.box([0, 0.203, 0], [2.042, 0.111, 0.942], 0x314457, 'paint', 0.051)
  for (const s of sides) {
    b.box([s * 0.663, 0.296, 0], [0.447, 0.094, 0.866], cu, 'alloy', 0.03)
    for (const z of sides) {
      b.box([s * 0.637, 0.399, z * 0.287], [0.311, 0.262, 0.114], gold, 'alloy', 0.048)
      b.drum([s * 0.637, 0.449, z * 0.351], 0.092, 0.076, silver, 'alloy', zAxis, 12)
    }
  }
  b.drum([-0.637, 0.449, 0], 0.124, 0.894, steel, 'alloy', zAxis)
  const mov = new Build(),
    head = new T.Group()
  head.position.set(-0.637, 0.449, 0)
  obj.add(head)
  mov.box([0.642, 0, 0], [1.419, 0.105, 0.346], gold, 'alloy', 0.038)
  mov.box([0.673, 0.06, 0], [0.883, 0.027, 0.15], cu)
  mov.drum([0, 0.004, 0], 0.117, 0.426, silver, 'alloy', zAxis)
  mov.box([1.102, 0.069, 0], [0.179, 0.148, 0.217], silver, 'alloy', 0.036)
  const handle = new T.MeshStandardMaterial({ metalness: 0.21, roughness: 0.36 })
  mov.box([1.102, 0.183, 0], [0.326, 0.204, 1.036], 0xffffff, handle, 0.076)
  for (let j = -2; j <= 2; j++) mov.box([1.102, 0.286, j * 0.137], [0.186, 0.007, 0.024], ink, 'paint')
  mov.flush(head)
  const state = indicator(ink)
  b.box([0, 0.149, 0.617], [0.934, 0.009, 0.035], 0xffffff, state)
  b.ring([-0.678, 0.155, 0.607], 0.07, 0.014, 0xec915c, 'led', zAxis, 16)
  b.box([0.678, 0.157, 0.607], [0.029, 0.017, 0.146], mint, 'led')
  let then = -1
  ticks.push((t, _p, c, f) => {
    const a = c && !f ? 0 : 0.89
    const alpha = then < 0 || t < then ? 1 : 1 - Math.exp(-17 * (t - then))
    head.rotation.z += (a - head.rotation.z) * alpha
    then = t
    state.color.setHex(f ? red : c ? mint : gold)
    handle.color.setHex(c && !f ? 0x1ed0ae : 0xff7733)
  })
}

function resistor(b: Build, ticks: Tick[]) {
  const y = 0.513
  b.shell(
    [
      [0, -0.81],
      [0.232, -0.81],
      [0.288, -0.75],
      [0.305, -0.682],
      [0.305, -0.538],
      [0.252, -0.415],
      [0.252, 0.415],
      [0.305, 0.538],
      [0.305, 0.682],
      [0.288, 0.75],
      [0.232, 0.81],
      [0, 0.81],
    ],
    0xffdfa3,
    'paint',
    [0, y, 0],
    xAxis
  )
  for (const s of sides) {
    b.wire(
      [
        [0.785 * s, y, 0],
        [0.922 * s, y, 0],
        [1.017 * s, 0.433, 0],
        [1.06 * s, 0.186, 0],
      ],
      0.046,
      silver
    )
    b.drum([0.809 * s, y, 0], 0.136, 0.042, steel, 'alloy', xAxis)
    b.box([s * 0.642, 0.24, 0], [0.166, 0.179, 0.803], navy, 'paint', 0.046)
  }
  // Four-band code for resistances exactly representable by two significant
  // digits. Other values get neutral metallic ribs and the bench's text label.
  const colors = [
    0x171616, 0x793720, 0xc72336, 0xff6631, 0xffde22, 0x15804c, 0x2863c6, 0x9042bb, 0x929497, 0xf4efe4,
  ]
  const bands = [-0.617, -0.309, -0.032, 0.617].map((x) => {
    const mat = new T.MeshStandardMaterial({ roughness: 0.5 })
    b.drum([x, y, 0], Math.abs(x) > 0.5 ? 0.309 : 0.256, 0.098, 0xffffff, mat, xAxis, 32)
    return mat
  })
  let last: string | undefined
  ticks.push((_t, _p, _c, _f, r) => {
    if (last === r) return
    last = r
    const v = parseFloat(r) * (r.toLowerCase().includes('k') ? 1000 : 1)
    const exp = Math.floor(Math.log10(v)) - 1,
      n = v / 10 ** exp
    const encoded = exp >= -2 && exp <= 9 && Math.abs(n - Math.round(n)) < 1e-6
    const colors4 = [
      colors[Math.floor(Math.round(n) / 10)],
      colors[Math.round(n) % 10],
      exp === -2 ? silver : exp === -1 ? gold : colors[exp],
      gold,
    ]
    bands.forEach((m, j) => m.color.setHex(encoded ? colors4[j] : cu))
  })
}

function motor(b: Build, obj: T.Group, ticks: Tick[]) {
  // Cutaway axial motor. Exposed copper windings, fixed stator, turbine rotor.
  for (const s of sides) {
    b.box([0.786 * s, 0.244, 0], [0.336, 0.183, 0.862], steel, 'alloy', 0.052)
    b.box([0.79 * s, 0.35, 0], [0.18, 0.058, 0.491], cu, 'alloy', 0.016)
    for (const z of sides) b.drum([s * 0.815, 0.35, z * 0.342], 0.054, 0.043, silver, 'alloy', origin, 6)
  }
  b.drum([0, 0.282, 0], 0.686, 0.249, navy, 'alloy', origin, 32)
  b.drum([0, 0.414, 0], 0.682, 0.037, ink, 'paint', origin, 32)
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12,
      x = Math.sin(a),
      z = Math.cos(a)
    b.box([x * 0.563, 0.533, z * 0.563], [0.21, 0.206, 0.192], cu, 'alloy', 0.039, [0, a, 0])
    for (const side of sides)
      b.box(
        [x * 0.569 + side * z * 0.04, 0.64, z * 0.569 - side * x * 0.04],
        [0.019, 0.012, 0.174],
        gold,
        'alloy',
        0,
        [0, a, 0]
      )
  }
  b.ring([0, 0.632, 0], 0.703, 0.033, silver)
  b.ring([0, 0.469, 0], 0.682, 0.023, steel)
  const rotor = new T.Group(),
    wheel = new Build(),
    stripe = indicator(steel)
  obj.add(rotor)
  wheel.drum([0, 0.604, 0], 0.207, 0.252, steel)
  wheel.drum([0, 0.751, 0], 0.178, 0.064, silver, 'alloy', origin, 12, 0.132)
  wheel.drum([0, 0.835, 0], 0.083, 0.12, navy, 'alloy', origin, 6)
  wheel.ring([0, 0.707, 0], 0.214, 0.031, 0xffffff, stripe)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    const rot: XYZ = [0.04, a, 0]
    wheel.plate(
      [0, 0.66, 0],
      [
        [-0.051, 0.159],
        [0.064, 0.164],
        [0.183, 0.318],
        [0.19, 0.478],
        [0.062, 0.519],
        [0.038, 0.475],
        [0.015, 0.337],
      ],
      0.074,
      i === 0 ? 0x8cdaff : 0x2997c1,
      'alloy',
      0.012,
      rot
    )
    wheel.plate(
      [0, 0.742, 0],
      [
        [0.046, 0.446],
        [0.192, 0.419],
        [0.19, 0.478],
        [0.062, 0.519],
      ],
      0.008,
      i === 0 ? gold : cyan,
      'led',
      0,
      rot
    )
  }
  wheel.flush(rotor)
  let then = -1,
    speed = 0
  ticks.push((t, p, _c, f) => {
    const dt = then < 0 ? 0 : T.MathUtils.clamp(t - then, 0, 0.12)
    then = t
    speed += ((f || p <= 0 ? 0 : 1.35 + Math.sqrt(p) * 7.4) - speed) * (1 - Math.exp(-7 * dt))
    rotor.rotation.y += speed * dt
    stripe.color.setHex(f ? red : p > 0 ? mint : steel)
  })
}
function bell(b: Build, obj: T.Group, ticks: Tick[]) {
  const x = -0.173
  b.drum([x, 0.218, 0], 0.701, 0.128, steel, 'alloy', origin, 32, 0.684)
  b.drum([x, 0.287, 0], 0.687, 0.063, ink, 'paint', origin, 32)
  b.shell(
    [
      [0.652, 0.322],
      [0.666, 0.385],
      [0.609, 0.461],
      [0.566, 0.649],
      [0.517, 0.753],
      [0.429, 0.841],
      [0.317, 0.904],
      [0.186, 0.938],
      [0.048, 0.951],
      [0, 0.95],
    ],
    0xffbb4e,
    'alloy',
    [x, 0, 0]
  )
  b.ring([x, 0.362, 0], 0.656, 0.032, gold)
  b.ring([x, 0.453, 0], 0.608, 0.025, cu)
  b.drum([x, 0.939, 0], 0.143, 0.061, ink)
  b.drum([x, 0.99, 0], 0.097, 0.081, silver, 'alloy', origin, 8, 0.078)
  b.box([x, 1.032, 0], [0.124, 0.009, 0.024], ink, 'paint', 0, [0, 0.59, 0])
  b.box([0.724, 0.287, -0.301], [0.384, 0.26, 0.488], navy, 'paint', 0.065)
  b.drum([0.724, 0.479, -0.351], 0.143, 0.16, steel)
  const pivot = new T.Group(),
    striker = new Build()
  obj.add(pivot)
  pivot.position.set(0.724, 0.514, -0.351)
  striker.box([0, 0, 0.27], [0.089, 0.061, 0.578], silver, 'alloy', 0.018)
  striker.drum([0, 0.081, 0], 0.076, 0.065, gold, 'alloy', origin, 6)
  striker.put(new T.SphereGeometry(0.134, 16, 9), silver, 'alloy', [0, 0, 0.53])
  striker.flush(pivot)
  const pulse = indicator(steel)
  b.ring([x, 0.288, 0], 0.687, 0.017, 0xffffff, pulse)
  ticks.push((t, p, _c, f) => {
    const wave = (1 + Math.sin(t * 35)) * 0.5
    pivot.rotation.y = f || !p ? 0.01 : -0.416 * wave
    pulse.color.setHex(f ? red : p > 0 ? mint : steel)
  })
}
function fuse(b: Build, ticks: Tick[]) {
  const y = 0.489,
    pane = glass(0x94ebff, 0.24)
  b.drum([0, y, 0], 0.245, 1.264, 0xffffff, pane, xAxis, 32)
  for (const s of sides) {
    b.box([0.813 * s, 0.255, 0], [0.351, 0.209, 0.781], steel, 'alloy', 0.038)
    b.drum([0.759 * s, y, 0], 0.28, 0.303, silver, 'alloy', xAxis)
    b.drum([0.757 * s, y, 0], 0.29, 0.132, cu, 'alloy', xAxis)
    b.ring([0.616 * s, y, 0], 0.268, 0.021, gold, 'alloy', [0, half, 0])
    for (const z of sides) b.box([s * 0.75, y, 0.28 * z], [0.154, 0.395, 0.061], gold, 'alloy', 0.026)
    b.wire(
      [
        [s * 0.627, y, 0],
        [s * 0.348, y, 0.021 * s],
        [s * 0.161, y, -0.054 * s],
      ],
      0.036,
      gold
    )
    b.wire(
      [
        [s * 0.559, y + 0.183, -0.157],
        [s * 0.14, y + 0.183, -0.157],
      ],
      0.012,
      0xd4f8ff,
      'led'
    )
  }
  const link = indicator(gold)
  b.wire(
    [
      [-0.173, y, 0.054],
      [0, y, 0],
      [0.173, y, -0.054],
    ],
    0.031,
    0xffffff,
    link
  )
  ticks.push((_t, p, _c, f) => {
    pane.color.setHex(f ? 0x765159 : 0x94ebff)
    pane.opacity = f ? 0.48 : 0.24
    link.visible = !f
    link.color.setHex(p > 0 ? 0xffed91 : gold)
  })
}

function meter(b: Build, obj: T.Group, ticks: Tick[], amps: boolean) {
  const accent = amps ? 0xffae4d : 0x77daff
  b.box([0, 0.316, 0], [2.02, 0.317, 1.266], 0x34465a, 'paint', 0.098)
  b.box([0, 0.478, -0.045], [1.899, 0.074, 0.971], steel, 'alloy', 0.03)
  b.box([0, 0.52, -0.045], [1.865, 0.053, 0.932], ink, 'paint', 0.026)
  b.box([0, 0.483, 0.503], [0.976, 0.017, 0.049], accent, 'led')
  for (const s of sides) {
    b.drum([0.748 * s, 0.493, 0.513], 0.093, 0.078, ink, 'paint', origin, 16)
    b.drum([0.748 * s, 0.534, 0.513], 0.066, 0.046, s < 0 ? red : cyan, 'led', origin, 16)
    b.drum([0.748 * s, 0.557, 0.513], 0.031, 0.017, ink, 'paint', origin, 12)
  }
  // Keep the physics modules usable in headless unit tests.
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 234
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const readout = new T.Mesh(
    new T.PlaneGeometry(1.797, 0.823),
    new T.MeshBasicMaterial({ map, toneMapped: false })
  )
  readout.rotation.x = -half
  readout.position.set(0, 0.552, -0.045)
  obj.add(readout)
  let last = ''
  ticks.push((_t, _p, _c, f, r) => {
    const value = f ? 'ERR' : r || '0.00'
    if (last === value) return
    last = value
    const color = f ? '#ff6276' : amps ? '#ffba5e' : '#7de4ff'
    ctx.fillStyle = '#091929'
    ctx.fillRect(0, 0, 512, 234)
    ctx.fillStyle = color
    ctx.font = 'bold 43px monospace'
    ctx.textAlign = 'left'
    ctx.fillText(amps ? 'DC  A' : 'DC  V', 22, 48)
    for (let i = 0; i < 15; i++) ctx.fillRect(175 + i * 21, 25, 6, i % 5 === 0 ? 26 : 14)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = color
    ctx.shadowBlur = 8
    ctx.font = 'bold 133px monospace'
    ctx.fillText(value, 256, 146, 463)
    ctx.shadowBlur = 0
    ctx.textBaseline = 'alphabetic'
    map.needsUpdate = true
  })
}

function sample(b: Build, ticks: Tick[], empty: boolean) {
  b.box([0, 0.199, 0], [1.949, 0.086, 1.087], 0x23455c, 'paint', 0.039)
  b.box([0, 0.248, 0], [1.46, 0.028, 0.838], ink, 'paint', 0.011)
  for (const s of sides) {
    b.box([s * 0.803, 0.341, 0], [0.267, 0.27, 0.924], silver, 'alloy', 0.067)
    b.box([s * 0.703, 0.456, 0], [0.113, 0.177, 0.729], gold, 'alloy', 0.024)
    for (const z of sides) {
      b.drum([s * 0.834, 0.494, z * 0.334], 0.055, 0.053, ink, 'alloy', origin, 8)
      b.box([s * 0.563, 0.275, z * 0.404], [0.226, 0.026, 0.043], cyan, 'led')
    }
  }
  if (empty) {
    for (let j = -2; j <= 2; j++)
      b.box([j * 0.203, 0.271, 0], [0.084, 0.017, 0.399], steel, 'alloy', 0, [0, -0.38, 0])
    return
  }
  const slab = new T.MeshStandardMaterial(),
    ribs = new T.MeshStandardMaterial()
  b.box([0, 0.421, 0], [1.361, 0.238, 0.61], 0xffffff, slab, 0.063)
  for (const s of sides) {
    b.box([0, 0.524, s * 0.266], [1.12, 0.012, 0.031], 0xffffff, ribs)
    for (let i = 0; i < 4; i++)
      b.box([s * (0.569 - 0.064 * i), 0.541, 0], [0.028, 0.013, 0.446], 0xffffff, ribs)
  }
  let last: string | undefined
  ticks.push((_t, _p, _c, _f, r) => {
    if (last === r) return
    last = r
    const copper = r === 'copper',
      graphite = r === 'graphite',
      vitreous = r === 'glass'
    slab.color.setHex(copper ? 0xed8140 : graphite ? 0x526576 : vitreous ? 0x92e8ff : 0x211e2b)
    slab.metalness = copper ? 0.67 : graphite ? 0.42 : 0.02
    slab.roughness = vitreous ? 0.11 : copper ? 0.25 : graphite ? 0.51 : 0.89
    slab.transparent = vitreous
    slab.depthWrite = !vitreous
    slab.opacity = vitreous ? 0.43 : 1
    slab.needsUpdate = true
    ribs.color.setHex(copper ? gold : graphite ? 0x738393 : vitreous ? 0xd4f5ff : 0x494058)
  })
}

export function makePart(kind: string): Part {
  const object = new T.Group(),
    b = new Build(),
    ticks: Tick[] = []
  object.name = 'workbench-' + kind
  addDeck(b, ticks, ['battery', 'ammeter', 'voltmeter'].includes(kind))
  switch (kind) {
    case 'battery':
      battery(b)
      break
    case 'lamp':
      lamp(b, object, ticks)
      break
    case 'switch':
      lever(b, object, ticks)
      break
    case 'resistor':
      resistor(b, ticks)
      break
    case 'motor':
      motor(b, object, ticks)
      break
    case 'bell':
      bell(b, object, ticks)
      break
    case 'fuse':
      fuse(b, ticks)
      break
    case 'ammeter':
    case 'voltmeter':
      meter(b, object, ticks, kind === 'ammeter')
      break
    case 'material':
      sample(b, ticks, false)
      break
    default:
      sample(b, ticks, true)
  }
  b.flush(object)
  const update: Tick = (t, p, c, f, r) => {
    const power = Number.isFinite(p) ? T.MathUtils.clamp(p, 0, 1) : 0
    for (const tick of ticks) tick(t, power, c, f, r ?? '')
  }
  return { object, update }
}
