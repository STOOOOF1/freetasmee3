/**
 * Original parametric character art for Electro World. Units are metres.
 * node scripts/actors.mjs rebuilds the texture-free, articulated actors.glb.
 * Each rigid joint batches the different coloured panels into a vertex-painted
 * surface and keeps glass / self-lit details in separate optical layers.
 */
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { writeFileSync } from 'node:fs'
const pi = Math.PI,
  rad = pi / 2
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((data) => {
      this.result = data
      this.onloadend?.()
    })
  }
}
const materials = {}
function mat(name, color, metalness, roughness, power = 0) {
  const m = new T.MeshStandardMaterial({ name, color, metalness, roughness, vertexColors: true })
  if (power) m.emissive.set(color).multiplyScalar(power)
  materials[name] = m
}
mat('ceramic', 0xffffff, 0.41, 0.31)
mat('shield', 0x102039, 0.64, 0.12)
mat('ion', 0x31ddff, 0.07, 0.28, 1.28)
mat('pulse', 0x19dfff, 0.09, 0.25, 1.67)
mat('aurora', 0x216fad, 0.49, 0.23, 0.06)
const ceramic = 0xeaf2f8,
  trim = 0x98a9c3,
  suit = 0x183451,
  mid = 0x264664,
  joint = 0x0d1b30,
  titanium = 0x527089,
  signal = 0xffac44,
  rubber = 0x111725
const ALL = new T.Scene()
const bone = (p, name, ...pos) => {
  const o = new T.Group()
  o.name = name
  if (pos.length) o.position.set(...pos)
  p.add(o)
  return o
}
const sets = new Map()
function paint(p, tone, g, pos, rot = [0, 0, 0]) {
  if (!sets.has(p)) sets.set(p, {})
  const name = typeof tone === 'string' ? tone : 'ceramic'
  const batch = (sets.get(p)[name] ??= [])
  g.deleteAttribute('uv')
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  g.translate(...pos)
  const color = new T.Color(name === 'ceramic' ? tone : 0xffffff)
  const n = g.getAttribute('normal')
  const colors = new Uint8Array(n.count * 3)
  for (let i = 0; i < n.count; i++) {
    // Painted bounce light. Emissive stripes stay uniform.
    const k = name === 'ceramic' ? 0.89 + 0.11 * n.getY(i) : 1
    colors[i * 3] = Math.round(255 * color.r * k)
    colors[i * 3 + 1] = Math.round(255 * color.g * k)
    colors[i * 3 + 2] = Math.round(255 * color.b * k)
  }
  g.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
  batch.push(g)
}
function bake() {
  for (const [o, pools] of sets)
    for (const [name, geometries] of Object.entries(pools)) {
      const geom = mergeGeometries(geometries)
      // KHR_mesh_quantization keeps positions within ~16 micrometres.
      for (const attr of ['position', 'normal']) {
        const input = geom.getAttribute(attr)
        if (input.array.some((x) => Math.abs(x) > 1.00001)) throw Error('Quantization bounds')
        const packed = Int16Array.from(input.array, (v) => Math.round(v * 32767))
        geom.setAttribute(attr, new T.Int16BufferAttribute(packed, 3, true))
      }
      const mesh = new T.Mesh(geom, materials[name])
      mesh.name = o.name + '_' + name
      o.add(mesh)
    }
}
function mirror(p, source) {
  const copy = source.clone(true)
  copy.traverse((node) => {
    node.name = node.name.replace(/_R/g, '_L')
  })
  copy.position.x *= -1
  copy.scale.x *= -1
  p.add(copy)
}
// Superelliptical lathe. Independent x/z envelopes and centre offsets
// produce tapered plates, inset seams and noncircular gaskets.
function lathe(p, c, pos, keys, exp = 0.8, count = 16, rot) {
  const vals = [],
    idx = []
  const sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), exp)
  const rows = [
    [keys[0][0], 0.0001, 0.0001, keys[0][3], keys[0][4]],
    ...keys,
    [keys.at(-1)[0], 0.0001, 0.0001, keys.at(-1)[3], keys.at(-1)[4]],
  ]
  rows.forEach(([y, x, z = x, d = 0, a = 0], r) => {
    for (let i = 0; i < count; i++) {
      const u = (i * 2 * pi) / count
      vals.push(a + sp(Math.sin(u)) * x, y, d + sp(Math.cos(u)) * z)
      const m = count * r + i,
        n = count * r + ((i + 1) % count)
      if (r) idx.push(m - count, n - count, m, n - count, n, m)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vals, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  paint(p, c, g, pos, rot)
}
function orb(p, c, pos, x, y, z = x, segments = 16, rot) {
  paint(
    p,
    c,
    new T.SphereGeometry(1, segments, Math.max(6, Math.ceil(segments * 0.615))).scale(x, y, z),
    pos,
    rot
  )
}
function pad(p, c, pos, x, y, z, rot, exp = 0.48, n = 12) {
  lathe(
    p,
    c,
    pos,
    [
      [-y, x * 0.8, z * 0.8],
      [-y * 0.72, x, z],
      [y * 0.72, x, z],
      [y, x * 0.8, z * 0.8],
    ],
    exp,
    n,
    rot
  )
}
function round(p, c, pos, r, h, rot, n = 18) {
  paint(p, c, new T.CylinderGeometry(r, r, h, n), pos, rot)
}
function ring(p, c, pos, r, w, rot, n = 24) {
  paint(p, c, new T.TorusGeometry(r, w, 6, n), pos, rot)
}
function hose(p, c, r, points, k = 8) {
  const curve = new T.CatmullRomCurve3(points.map((x) => new T.Vector3(...x)))
  paint(p, c, new T.TubeGeometry(curve, k, r, 6), [0, 0, 0])
}
function spark(p, c, pos, s, back = false) {
  const profile = new T.Shape()
  const verts = [
    [-0.08, 0.53],
    [0.32, 0.53],
    [0.07, 0.08],
    [0.39, 0.08],
    [-0.23, -0.58],
    [-0.07, -0.1],
    [-0.39, -0.1],
  ]
  verts.forEach(([x, y], i) => profile[i ? 'lineTo' : 'moveTo'](x * s, y * s))
  profile.closePath()
  const g = new T.ExtrudeGeometry(profile, { depth: 0.002, bevelEnabled: false })
  g.setIndex(
    new T.BufferAttribute(
      Uint16Array.from({ length: g.attributes.position.count }, (_, i) => i),
      1
    )
  )
  paint(p, c, g, pos, [0, back ? pi : 0, 0])
}
const hero = bone(ALL, 'Hero')
const hips = bone(hero, 'Hips', 0, 0.908, 0)
const chest = bone(hips, 'Chest', 0, 0.117, 0)
// Flex seals and lamellar belt.
lathe(
  hips,
  suit,
  [0, 0, 0],
  [
    [-0.105, 0.1, 0.08],
    [-0.075, 0.155, 0.104],
    [0.015, 0.172, 0.113],
    [0.105, 0.154, 0.111],
    [0.18, 0.159, 0.11],
  ]
)
lathe(
  hips,
  rubber,
  [0, 0.059, 0],
  [
    [-0.043, 0.172, 0.113],
    [-0.026, 0.183, 0.124],
    [0.03, 0.179, 0.123],
    [0.043, 0.168, 0.118],
  ],
  0.72
)
pad(hips, titanium, [0, 0.058, 0.128], 0.052, 0.037, 0.012)
pad(hips, joint, [0, 0.058, 0.142], 0.039, 0.024, 0.006)
pad(hips, 'ion', [0, 0.059, 0.15], 0.027, 0.007, 0.003)
for (const d of [-1, 1]) {
  pad(hips, mid, [0.159 * d, 0.045, 0.047], 0.035, 0.053, 0.052, [0, 0.48 * d, -0.11 * d])
  pad(hips, trim, [0.173 * d, 0.052, 0.066], 0.032, 0.022, 0.038, [0, 0.48 * d, -0.11 * d])
  pad(hips, rubber, [0.103 * d, 0.05, -0.109], 0.053, 0.042, 0.028, [0, -0.23 * d, 0])
  pad(hips, signal, [0.102 * d, 0.059, -0.14], 0.035, 0.006, 0.006, [0, -0.23 * d, 0])
}
// The tool roll, insulated probes and cable are asymmetric.
pad(hips, joint, [-0.181, -0.026, -0.044], 0.036, 0.076, 0.049, [0, 0.16, -0.14])
for (let i = -1; i <= 1; i++) {
  round(hips, i === 1 ? signal : trim, [-0.205, 0.036, 0.024 * i - 0.045], 0.01, 0.099, [0, 0, -0.14], 9)
  round(hips, joint, [-0.207, 0.055, 0.024 * i - 0.045], 0.0104, 0.009, [0, 0, -0.14], 9)
}
hose(
  hips,
  signal,
  0.007,
  [
    [0.178, 0.077, -0.04],
    [0.223, -0.059, -0.085],
    [0.18, -0.125, -0.118],
    [0.13, 0.052, -0.124],
  ],
  15
)
lathe(
  chest,
  suit,
  [0, 0, 0],
  [
    [-0.036, 0.148, 0.105],
    [0.095, 0.168, 0.111],
    [0.266, 0.226, 0.129],
    [0.342, 0.214, 0.115],
    [0.386, 0.126, 0.098],
  ],
  0.83
)
for (let j = 0; j < 3; j++) {
  pad(
    chest,
    j === 0 ? mid : titanium,
    [0, 0.026 + 0.049 * j, 0.103],
    0.114 + j * 0.006,
    0.023,
    0.022,
    [0.06, 0, 0],
    0.58
  )
}
lathe(
  chest,
  'aurora',
  [0, 0, 0],
  [
    [0.115, 0.145, 0.112],
    [0.155, 0.194, 0.128],
    [0.259, 0.229, 0.143],
    [0.329, 0.218, 0.135],
    [0.371, 0.149, 0.119],
  ],
  0.76
)
for (const d of [-1, 1]) {
  pad(chest, ceramic, [0.128 * d, 0.312, 0.093], 0.09, 0.064, 0.039, [0.19, 0.32 * d, 0.29 * d], 0.65)
  hose(
    chest,
    joint,
    0.016,
    [
      [0.122 * d, 0.166, 0.112],
      [0.171 * d, 0.307, 0.131],
      [0.144 * d, 0.375, 0.033],
      [0.122 * d, 0.333, -0.12],
    ],
    12
  )
  hose(chest, 'ion', 0.006, [
    [0.006 * d, 0.183, 0.147],
    [0.094 * d, 0.223, 0.138],
    [0.137 * d, 0.25, 0.123],
  ])
  pad(chest, trim, [0.129 * d, 0.098, 0.083], 0.023, 0.04, 0.026, [0, 0.61 * d, -0.27 * d])
}
pad(chest, rubber, [0, 0.281, 0.138], 0.06, 0.065, 0.015, [0, 0, 0], 0.93)
ring(chest, titanium, [0, 0.282, 0.156], 0.048, 0.007)
spark(chest, 'ion', [0, 0.279, 0.159], 0.067)
for (const [y, r, h, c] of [
  [0.383, 0.115, 0.075, joint],
  [0.396, 0.132, 0.022, titanium],
  [0.404, 0.121, 0.009, 'ion'],
])
  round(chest, c, [0, y, 0], r, h)
// Rear power pack with edge guards, twin capacitor cells and embossed insignia.
pad(chest, joint, [0, 0.222, -0.126], 0.153, 0.182, 0.065, [0.05, 0, 0], 0.5)
pad(chest, trim, [0, 0.236, -0.182], 0.1, 0.158, 0.034)
pad(chest, suit, [0, 0.228, -0.203], 0.091, 0.147, 0.025)
pad(chest, 'aurora', [0, 0.256, -0.226], 0.076, 0.104, 0.009)
for (const d of [-1, 1]) {
  round(chest, mid, [0.127 * d, 0.219, -0.177], 0.036, 0.263)
  for (const j of [0.086, 0.105, 0.331, 0.343])
    round(chest, j === 0.105 || j === 0.331 ? 'ion' : ceramic, [0.127 * d, j, -0.177], 0.038, 0.012)
  pad(chest, 'ion', [0.128 * d, 0.217, -0.214], 0.007, 0.075, 0.004)
  pad(chest, titanium, [0.166 * d, 0.191, -0.134], 0.009, 0.093, 0.025, [0, 0.08 * d, 0])
}
for (let i = 0; i < 4; i++)
  pad(chest, i < 3 ? 'ion' : titanium, [(i - 1.5) * 0.029, 0.115, -0.229], 0.011, 0.011, 0.005)
round(chest, joint, [0, 0.26, -0.237], 0.066, 0.008, [rad, 0, 0])
ring(chest, 'ion', [0, 0.26, -0.241], 0.061, 0.004)
spark(chest, 'ion', [0, 0.26, -0.242], 0.078, true)
round(chest, joint, [0.134, 0.425, -0.17], 0.005, 0.158)
round(chest, signal, [0.134, 0.508, -0.17], 0.008, 0.019)
const helmet = bone(chest, 'Helmet', 0, 0.597, 0)
lathe(
  helmet,
  ceramic,
  [0, 0, 0],
  [
    [-0.179, 0.093, 0.102, 0.01],
    [-0.16, 0.144, 0.149, 0.009],
    [-0.108, 0.178, 0.182, 0.001],
    [-0.023, 0.193, 0.194],
    [0.073, 0.188, 0.193],
    [0.148, 0.142, 0.159, -0.008],
    [0.188, 0.089, 0.111, -0.011],
    [0.202, 0.032, 0.058, -0.012],
  ],
  0.89,
  24
)
lathe(
  helmet,
  joint,
  [0, 0, 0],
  [
    [-0.115, 0.153, 0.119, 0.063],
    [-0.073, 0.185, 0.152, 0.042],
    [0.026, 0.196, 0.168, 0.032],
    [0.097, 0.169, 0.139, 0.049],
    [0.123, 0.118, 0.104, 0.071],
  ],
  0.73,
  24
)
lathe(
  helmet,
  'shield',
  [0, 0, 0],
  [
    [-0.103, 0.111, 0.072, 0.108],
    [-0.084, 0.158, 0.096, 0.1],
    [-0.013, 0.187, 0.119, 0.093],
    [0.052, 0.186, 0.119, 0.089],
    [0.093, 0.161, 0.09, 0.101],
    [0.105, 0.13, 0.063, 0.117],
  ],
  0.78,
  24
)
hose(
  helmet,
  'ion',
  0.004,
  [
    [0.168, 0.059, 0.154],
    [0.1, 0.086, 0.192],
    [0, 0.089, 0.201],
    [-0.1, 0.086, 0.192],
    [-0.168, 0.059, 0.154],
  ],
  22
)
for (const d of [-1, 1]) {
  for (const [x, r, h, c] of [
    [0.183, 0.084, 0.041, joint],
    [0.203, 0.069, 0.028, trim],
    [0.219, 0.061, 0.009, 'aurora'],
    [0.225, 0.044, 0.008, mid],
  ])
    round(helmet, c, [x * d, -0.016, -0.014], r, h, [0, 0, rad])
  ring(helmet, 'ion', [0.23 * d, -0.016, -0.014], 0.038, 0.004, [0, rad, 0])
  pad(helmet, 'aurora', [0.086 * d, -0.124, 0.146], 0.046, 0.031, 0.019, [0.16, 0.46 * d, 0.17 * d])
  pad(helmet, signal, [0.102 * d, -0.055, -0.171], 0.028, 0.007, 0.005, [0, -0.61 * d, 0])
}
pad(helmet, 'aurora', [0, -0.135, 0.161], 0.049, 0.031, 0.016)
for (let i = -1; i <= 1; i++) pad(helmet, joint, [i * 0.017, -0.132, 0.177], 0.005, 0.015, 0.004)
pad(helmet, suit, [0, -0.037, -0.187], 0.089, 0.044, 0.019)
pad(helmet, 'ion', [0, -0.029, -0.207], 0.069, 0.007, 0.005)
for (let i = -1; i <= 1; i++) pad(helmet, titanium, [i * 0.029, -0.055, -0.206], 0.009, 0.005, 0.005)
const crest = bone(helmet, 'Crest')
for (const d of [-1, 1]) {
  hose(
    crest,
    'aurora',
    0.019,
    [
      [d * 0.06, 0.125, 0.15],
      [d * 0.063, 0.18, 0.085],
      [d * 0.07, 0.194, -0.05],
      [d * 0.079, 0.134, -0.152],
      [d * 0.08, 0.041, -0.177],
    ],
    16
  )
}
const fin = bone(helmet, 'Fin')
for (const d of [-1, 1]) {
  pad(fin, 'aurora', [0.194 * d, 0.091, -0.058], 0.014, 0.101, 0.031, [-0.38, 0, -0.16 * d], 0.67)
  pad(fin, 'ion', [0.2 * d, 0.111, -0.023], 0.01, 0.046, 0.005, [-0.38, 0, -0.16 * d])
}
hose(
  fin,
  'aurora',
  0.018,
  [
    [0, 0.13, 0.153],
    [0, 0.186, 0.099],
    [0, 0.214, -0.014],
    [0, 0.178, -0.125],
    [0, 0.091, -0.18],
  ],
  17
)
const arm = bone(chest, 'Arm_R', 0.229, 0.308, 0)
orb(arm, joint, [0, 0, 0], 0.084, 0.083, 0.079, 12)
lathe(
  arm,
  suit,
  [0, 0, 0],
  [
    [-0.288, 0.054, 0.055],
    [-0.167, 0.067, 0.068],
    [-0.125, 0.069, 0.069],
    [-0.042, 0.077, 0.076],
  ],
  0.95,
  12
)
lathe(
  arm,
  ceramic,
  [0, 0, 0],
  [
    [-0.114, 0.084, 0.084, 0, 0.009],
    [-0.089, 0.09, 0.093, 0, 0.008],
    [-0.012, 0.094, 0.097],
    [0.04, 0.075, 0.075],
    [0.063, 0.044, 0.044],
  ],
  0.87,
  14
)
pad(arm, 'aurora', [0.091, -0.048, 0], 0.01, 0.048, 0.065, [0, 0, 0.035], 0.6)
pad(arm, 'ion', [0.103, -0.046, 0], 0.004, 0.008, 0.048)
round(arm, trim, [0, -0.137, 0], 0.074, 0.017)
round(arm, mid, [0, -0.22, 0], 0.064, 0.028)
const elbow = bone(arm, 'Elbow_R', 0, -0.285, 0)
orb(elbow, joint, [0, 0, 0], 0.063, 0.065, 0.063, 10)
lathe(
  elbow,
  suit,
  [0, 0, 0],
  [
    [-0.239, 0.046, 0.047],
    [-0.087, 0.069, 0.066],
    [-0.039, 0.056, 0.056],
  ],
  0.77,
  12
)
lathe(
  elbow,
  ceramic,
  [0, 0, 0],
  [
    [-0.204, 0.055, 0.056],
    [-0.18, 0.059, 0.061],
    [-0.077, 0.074, 0.074],
    [-0.054, 0.073, 0.069],
  ],
  0.72,
  12
)
round(elbow, 'ion', [0, -0.208, 0], 0.055, 0.011)
round(elbow, mid, [0, -0.223, 0], 0.054, 0.019)
pad(elbow, rubber, [0.057, -0.11, 0.024], 0.016, 0.053, 0.042, [0, -0.23, 0], 0.65)
pad(elbow, 'ion', [0.072, -0.108, 0.026], 0.004, 0.035, 0.026, [0, -0.23, 0])
// Glove with palm cuff, separate knuckles and thumb.
pad(elbow, rubber, [0, -0.276, 0], 0.042, 0.049, 0.053, [0, 0, -0.1], 0.77)
pad(elbow, mid, [0.034, -0.284, 0], 0.018, 0.039, 0.047, [0, 0, -0.037], 0.62)
for (let i = 0; i < 4; i++)
  orb(
    elbow,
    suit,
    [-0.004, -0.329 + Math.abs(1 - i) * 0.005, -0.036 + i * 0.024],
    0.025,
    0.04,
    0.014,
    8,
    [0, 0, -0.27]
  )
orb(elbow, rubber, [-0.033, -0.289, 0.042], 0.023, 0.049, 0.022, 8, [0.19, 0.04, -0.38])
const thigh = bone(hips, 'Thigh_R', 0.097, -0.026, 0)
lathe(
  thigh,
  suit,
  [0, 0, 0],
  [
    [-0.365, 0.068, 0.066],
    [-0.252, 0.081, 0.089],
    [-0.112, 0.089, 0.102],
    [-0.035, 0.092, 0.101],
    [0.04, 0.079, 0.083],
  ],
  0.9,
  14
)
lathe(
  thigh,
  mid,
  [0, 0, 0],
  [
    [-0.277, 0.083, 0.089],
    [-0.124, 0.092, 0.104],
    [-0.107, 0.091, 0.101],
  ],
  0.84,
  12
)
pad(thigh, titanium, [0.08, -0.18, 0.007], 0.021, 0.084, 0.076, [0, 0.12, -0.074])
pad(thigh, signal, [0.103, -0.16, 0.005], 0.004, 0.008, 0.056)
round(thigh, joint, [0, -0.302, 0], 0.08, 0.031)
const shin = bone(thigh, 'Shin_R', 0, -0.375, 0)
orb(shin, joint, [0, 0, 0], 0.075, 0.079, 0.076, 12)
pad(shin, titanium, [0, -0.008, 0.061], 0.065, 0.071, 0.04, [0, 0, 0], 0.74)
pad(shin, trim, [0, -0.015, 0.097], 0.039, 0.038, 0.012)
lathe(
  shin,
  mid,
  [0, 0, 0],
  [
    [-0.363, 0.061, 0.064],
    [-0.245, 0.069, 0.073, -0.012],
    [-0.185, 0.081, 0.089, -0.013],
    [-0.064, 0.071, 0.07],
  ],
  0.9,
  12
)
lathe(
  shin,
  'aurora',
  [0, 0, 0],
  [
    [-0.272, 0.067, 0.073, -0.009],
    [-0.146, 0.082, 0.088, -0.01],
    [-0.093, 0.083, 0.081, -0.006],
  ],
  0.8,
  12
)
pad(shin, ceramic, [0, -0.17, 0.062], 0.051, 0.096, 0.021, [-0.095, 0, 0], 0.66)
round(shin, 'ion', [0, -0.299, 0], 0.071, 0.013)
round(shin, rubber, [0, -0.317, 0], 0.074, 0.022)
const ankle = bone(shin, 'Ankle_R', 0, -0.346, 0)
lathe(
  ankle,
  rubber,
  [0, 0.346, 0],
  [
    [-0.507, 0.08, 0.14, 0.052],
    [-0.488, 0.084, 0.145, 0.052],
    [-0.469, 0.084, 0.145, 0.052],
    [-0.459, 0.081, 0.143, 0.052],
  ],
  0.53,
  14
)
lathe(
  ankle,
  suit,
  [0, 0.346, 0],
  [
    [-0.465, 0.082, 0.14, 0.052],
    [-0.414, 0.081, 0.138, 0.05],
    [-0.381, 0.078, 0.105, 0.018],
    [-0.344, 0.074, 0.078],
    [-0.303, 0.064, 0.065],
  ],
  0.68,
  14
)
pad(ankle, titanium, [0, -0.077, 0.144], 0.074, 0.032, 0.05, [-0.22, 0, 0], 0.68)
pad(ankle, 'ion', [0, -0.082, -0.09], 0.053, 0.008, 0.004)
// VOLT. Pearl shell, curved smoked glass display, concentric headphone seals.
const volt = bone(ALL, 'Volt')
const torso = bone(volt, 'Hull', 0, -0.172, 0)
lathe(
  torso,
  ceramic,
  [0, 0, 0],
  [
    [-0.132, 0.051, 0.048],
    [-0.099, 0.09, 0.079],
    [-0.049, 0.113, 0.098],
    [0.039, 0.119, 0.103],
    [0.109, 0.08, 0.076],
    [0.136, 0.054, 0.055],
  ],
  0.98,
  20
)
lathe(
  torso,
  mid,
  [0, 0, 0],
  [
    [0.001, 0.122, 0.105],
    [0.063, 0.119, 0.108],
    [0.105, 0.095, 0.089],
    [0.139, 0.059, 0.06],
  ],
  0.96,
  18
)
round(torso, joint, [0, 0.153, 0], 0.065, 0.054)
round(torso, 'pulse', [0, 0.151, 0], 0.066, 0.009)
round(torso, joint, [0, 0.064, 0.104], 0.039, 0.016, [rad, 0, 0])
ring(torso, 'pulse', [0, 0.064, 0.115], 0.026, 0.004)
spark(torso, 'pulse', [0, 0.064, 0.115], 0.031)
round(torso, joint, [0, 0.043, -0.103], 0.043, 0.015, [rad, 0, 0])
ring(torso, 'pulse', [0, 0.043, -0.111], 0.03, 0.006)
const dome = bone(torso, 'Dome', 0, 0.381, 0)
lathe(
  dome,
  ceramic,
  [0, 0, 0],
  [
    [-0.229, 0.084, 0.093, 0.008],
    [-0.213, 0.156, 0.153],
    [-0.179, 0.207, 0.166, -0.015],
    [-0.121, 0.245, 0.198, -0.015],
    [-0.031, 0.264, 0.216, -0.016],
    [0.054, 0.261, 0.208, -0.016],
    [0.126, 0.235, 0.189, -0.016],
    [0.181, 0.196, 0.182],
    [0.216, 0.126, 0.128],
    [0.231, 0.062, 0.062],
  ],
  0.9,
  32
)
// Coaxial glass and polished bead with a rolled rim.
lathe(
  dome,
  titanium,
  [0, 0.003, 0],
  [
    [0.078, 0.229, 0.157],
    [0.125, 0.238, 0.17],
    [0.169, 0.226, 0.166],
    [0.19, 0.202, 0.155],
    [0.203, 0.159, 0.128],
    [0.222, 0.09, 0.075],
  ],
  0.79,
  40,
  [rad, 0, 0]
)
lathe(
  dome,
  'shield',
  [0, 0.003, 0],
  [
    [0.132, 0.227, 0.158],
    [0.158, 0.223, 0.158],
    [0.186, 0.204, 0.15],
    [0.209, 0.18, 0.136],
    [0.238, 0.123, 0.094],
    [0.249, 0.079, 0.055],
    [0.252, 0.043, 0.029],
    [0.253, 0.009, 0.006],
  ],
  0.79,
  40,
  [rad, 0, 0]
)
const eyes = bone(dome, 'Eyes', 0, 0.019, 0.25)
for (const d of [-1, 1]) {
  const z = 0.001,
    x = 0.092 * d
  for (const [r, w, c] of [
    [0.049, 0.009, 'pulse'],
    [0.038, 0.002, trim],
  ]) {
    const eye = new T.TorusGeometry(r, w, 8, 26).scale(0.84, 1.135, 1)
    paint(eyes, c, eye, [x, 0, z], [0, d * 0.34, 0])
  }
  orb(eyes, ceramic, [x - 0.018, 0.024, z + 0.003], 0.008, 0.01, 0.005, 8)
  orb(eyes, 'pulse', [x + 0.01, 0.014, z + 0.002], 0.004, 0.004, 0.004, 8)
  for (const [u, r, h, c] of [
    [0.245, 0.103, 0.065, mid],
    [0.278, 0.084, 0.033, ceramic],
    [0.298, 0.073, 0.017, joint],
    [0.308, 0.045, 0.014, titanium],
    [0.315, 0.028, 0.012, mid],
  ])
    round(dome, c, [d * u, -0.052, -0.006], r, h, [0, 0, rad], 24)
  ring(dome, 'pulse', [0.311 * d, -0.052, -0.006], 0.053, 0.005, [0, rad, 0])
  hose(
    dome,
    mid,
    0.015,
    [
      [0.255 * d, 0.016, 0],
      [0.237 * d, 0.126, 0],
      [0.151 * d, 0.209, 0],
      [0, 0.231, 0],
    ],
    16
  )
  hose(
    dome,
    'pulse',
    0.004,
    [
      [0.266 * d, 0.018, 0],
      [0.248 * d, 0.132, 0],
      [0.151 * d, 0.224, 0],
      [0, 0.246, 0],
    ],
    16
  )
}
hose(
  dome,
  'pulse',
  0.004,
  [
    [-0.018, -0.042, 0.253],
    [0, -0.053, 0.251],
    [0.018, -0.042, 0.253],
  ],
  10
)
round(dome, mid, [0, 0.193, 0.157], 0.027, 0.015, [0.68, 0, 0])
ring(dome, 'pulse', [0, 0.2, 0.162], 0.016, 0.003, [rad + 0.68, 0, 0], 16)
pad(dome, mid, [0, -0.042, -0.232], 0.077, 0.026, 0.008)
for (let i = -1; i <= 1; i++) pad(dome, 'pulse', [i * 0.034, -0.042, -0.241], 0.009, 0.009, 0.003)
const flipper = bone(torso, 'Wing_R', 0.115, 0.05, 0)
orb(flipper, joint, [0, 0, 0], 0.042, 0.043, 0.044, 12)
round(flipper, titanium, [0, -0.042, 0], 0.035, 0.051)
lathe(
  flipper,
  ceramic,
  [0, 0, 0],
  [
    [-0.176, 0.033, 0.033],
    [-0.16, 0.044, 0.044],
    [-0.104, 0.052, 0.052],
    [-0.069, 0.045, 0.045],
    [-0.054, 0.032, 0.032],
  ],
  0.96,
  14
)
round(flipper, mid, [0, -0.181, 0], 0.035, 0.024)
round(flipper, 'pulse', [0, -0.174, 0], 0.037, 0.007)
orb(flipper, titanium, [0, -0.204, 0], 0.029, 0.033, 0.036, 10)
for (let i = -1; i <= 1; i++)
  hose(
    flipper,
    joint,
    0.007,
    [
      [0, -0.207, 0.019 * i],
      [0.001, -0.248, 0.028 * i],
      [-0.012, -0.261, 0.029 * i],
    ],
    4
  )
hose(
  flipper,
  joint,
  0.009,
  [
    [-0.01, -0.205, 0.023],
    [-0.04, -0.222, 0.023],
    [-0.044, -0.238, 0.021],
  ],
  5
)
const jet = bone(torso, 'Jet_R', 0.061, -0.102, 0)
orb(jet, joint, [0, 0, 0], 0.049, 0.05, 0.048, 12)
lathe(
  jet,
  ceramic,
  [0, 0, 0],
  [
    [-0.159, 0.033, 0.046, 0.009],
    [-0.132, 0.051, 0.062, 0.012],
    [-0.078, 0.059, 0.063, 0.007],
    [-0.032, 0.051, 0.052],
    [-0.016, 0.038, 0.04],
  ],
  0.94,
  16
)
round(jet, mid, [0, -0.155, 0.008], 0.04, 0.02)
round(jet, 'pulse', [0, -0.168, 0.008], 0.03, 0.01)
bake()
mirror(chest, arm)
mirror(hips, thigh)
mirror(torso, flipper)
mirror(torso, jet)
const bytes = await new GLTFExporter().parseAsync(ALL, { binary: true, trs: true })
writeFileSync(new URL('../public/actors.glb', import.meta.url), new Uint8Array(bytes))
for (const actor of [hero, volt]) {
  let tris = 0,
    calls = 0
  actor.traverse((o) => {
    if (o.isMesh) {
      tris += o.geometry.index.count / 3
      calls++
    }
  })
  const box = new T.Box3().setFromObject(actor, true)
  console.log(
    actor.name,
    'triangles',
    tris,
    'joints × materials',
    calls,
    'bounds',
    box.min.toArray(),
    box.max.toArray()
  )
}
console.log('actors.glb', bytes.byteLength, 'bytes')
