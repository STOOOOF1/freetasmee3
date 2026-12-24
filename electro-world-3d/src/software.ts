// Small CPU triangle renderer for browsers where GPU contexts are unavailable.
// Shares Three.js scene transforms, vertex attributes, instance buffers and animations.
import * as T from 'three'
type Geo = {
  p: Float32Array
  n: Float32Array
  c: Float32Array
  idx: ArrayLike<number>
  verts: Float32Array
}
type PixelMap = { version: number; width: number; height: number; bytes: Uint32Array }
const textures = new WeakMap<T.Texture, PixelMap>()
const geoCache = new WeakMap<T.BufferGeometry, Geo>()
function prepare(g: T.BufferGeometry) {
  let z = geoCache.get(g)
  if (!z) {
    const a = g.attributes.position,
      b = g.attributes.normal,
      d = g.attributes.color
    const p = new Float32Array(3 * a.count),
      n = p.slice(),
      c = p.slice().fill(1)
    for (let i = 0; i < a.count; i++) {
      p.set([a.getX(i), a.getY(i), a.getZ(i)], 3 * i)
      if (b) n.set([b.getX(i), b.getY(i), b.getZ(i)], 3 * i)
      if (d) c.set([d.getX(i), d.getY(i), d.getZ(i)], 3 * i)
    }
    z = {
      p,
      n,
      c,
      idx: g.index?.array || Uint32Array.from({ length: a.count }, (_, i) => i),
      verts: new Float32Array(a.count * 6),
    }
    geoCache.set(g, z)
  }
  return z
}
const clamp = (v: number) => Math.max(0, Math.min(255, v))
const rgb = (r: number, g: number, b: number) =>
  0xff000000 | (clamp(b) << 16) | (clamp(g) << 8) | clamp(r)
export function software(canvas: HTMLCanvasElement, power: number[]) {
  const ctx = canvas.getContext('2d')!
  let w = 0,
    h = 0,
    img: ImageData,
    buf: Uint32Array,
    depth: Float32Array
  const view = new T.Matrix4(),
    mat = new T.Matrix4(),
    model = new T.Matrix4(),
    nor = new T.Matrix3(),
    instance = new T.Matrix4(),
    temp = new T.Vector3(),
    base = new T.Color()
  function resize() {
    const f = Math.min(devicePixelRatio, 1152 / innerWidth, 960 / innerHeight)
    canvas.width = w = Math.round(innerWidth * f)
    canvas.height = h = Math.round(innerHeight * f)
    img = ctx.createImageData(w, h)
    buf = new Uint32Array(img.data.buffer)
    depth = new Float32Array(w * h)
  }
  resize()
  // Scanline fill, linear screen depth, interpolated vertex colour.
  const clampUnit = (x: number) => Math.max(0, Math.min(0.99999, x))
  function tri(a: number, b: number, c: number, v: Float32Array, alpha: number, tex?: PixelMap) {
    let x0 = v[a],
      x1 = v[b],
      x2 = v[c],
      y0 = v[a + 1],
      y1 = v[b + 1],
      y2 = v[c + 1]
    const z0 = v[a + 2],
      z1 = v[b + 2],
      z2 = v[c + 2]
    if (z0 < -1 || z1 < -1 || z2 < -1 || Math.max(x0, x1, x2) < 0 || Math.min(x0, x1, x2) >= w) return
    const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if (det > -0.035) return
    const top = Math.max(0, Math.ceil(Math.min(y0, y1, y2))),
      bottom = Math.min(h - 1, Math.floor(Math.max(y0, y1, y2)))
    if (top > bottom) return
    const du = (y2 - y0) / det,
      dv = (y0 - y1) / det,
      eu = (x0 - x2) / det,
      ev = (x1 - x0) / det
    for (let y = top; y <= bottom; y++) {
      let l = w,
        r = -1
      if (y >= y0 !== y >= y1) {
        const x = x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)
        l = Math.min(l, x)
        r = Math.max(r, x)
      }
      if (y >= y1 !== y >= y2) {
        const x = x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)
        l = Math.min(l, x)
        r = Math.max(r, x)
      }
      if (y >= y2 !== y >= y0) {
        const x = x2 + ((y - y2) * (x0 - x2)) / (y0 - y2)
        l = Math.min(l, x)
        r = Math.max(r, x)
      }
      l = Math.max(0, Math.ceil(l))
      r = Math.min(w - 1, Math.floor(r))
      let u = (l - x0) * du + (y - y0) * eu,
        t = (l - x0) * dv + (y - y0) * ev
      for (let j = l + y * w, e = r + y * w; j <= e; j++, u += du, t += dv) {
        const s = 1 - u - t,
          z = z0 * s + z1 * u + z2 * t
        if (z >= depth[j]) continue
        if (tex) {
          const tx = clampUnit(s * v[a + 3] + u * v[b + 3] + t * v[c + 3]),
            ty = clampUnit(1 - s * v[a + 4] - u * v[b + 4] - t * v[c + 4])
          buf[j] = tex.bytes[Math.floor(ty * tex.height) * tex.width + Math.floor(tx * tex.width)]
          depth[j] = z
          continue
        }
        const old = buf[j],
          k = 1 - alpha
        buf[j] = rgb(
          (s * v[a + 3] + u * v[b + 3] + t * v[c + 3]) * alpha + (old & 255) * k,
          (s * v[a + 4] + u * v[b + 4] + t * v[c + 4]) * alpha + ((old >> 8) & 255) * k,
          (s * v[a + 5] + u * v[b + 5] + t * v[c + 5]) * alpha + ((old >> 16) & 255) * k
        )
        depth[j] = z
      }
    }
  }
  function mesh(o: T.Mesh, instanceId = -1) {
    const g = o.geometry,
      m = o.material as T.MeshStandardMaterial
    if (
      !g.attributes.position ||
      !m.color ||
      m.opacity < 0.04 ||
      (g.type === 'PlaneGeometry' && instanceId < 0 && g.boundingSphere?.radius! > 20)
    )
      return
    model.copy(o.matrixWorld)
    base.copy(m.color)
    let lum = 0,
      fog = 0
    if (instanceId >= 0) {
      const batch = o as T.InstancedMesh
      batch.getMatrixAt(instanceId, instance)
      model.multiply(instance)
      temp.setFromMatrixPosition(model).applyMatrix4(view)
      if (Math.abs(temp.x) > 1.55 || Math.abs(temp.y) > 3 || temp.z > 1.001 || temp.z < 0) return
      batch.getColorAt(instanceId, base)
      const attrs = g.attributes.cityAttrs
      if (attrs) {
        const zone = attrs.getX(instanceId),
          p = zone < 0 ? 1 : power[zone]
        lum = attrs.getY(instanceId) * (0.18 + 1.8 * p)
        if (attrs.getZ(instanceId) > 0) lum += p * 0.66
      }
      fog = Math.max(0, Math.min(0.65, (temp.z - 0.988) * 40))
    }
    let tex: PixelMap | undefined
    if (m.map?.image instanceof HTMLCanvasElement && g.attributes.uv) {
      const t = m.map,
        canvas = t.image as HTMLCanvasElement
      tex = textures.get(t)
      if (!tex || tex.version !== t.version) {
        const { width, height } = canvas
        tex = {
          version: t.version,
          width,
          height,
          bytes: new Uint32Array(canvas.getContext('2d')!.getImageData(0, 0, width, height).data.buffer),
        }
        textures.set(t, tex)
      }
    }
    const { p, n, c, idx, verts: v } = prepare(g)
    mat.multiplyMatrices(view, model)
    nor.getNormalMatrix(model)
    const M = mat.elements,
      N = nor.elements,
      glow = m.emissive,
      str = m.emissiveIntensity || 0,
      lit = m.isMeshStandardMaterial
    for (let i = 0, j = 0; i < p.length; i += 3, j += 6) {
      const x = p[i],
        y = p[i + 1],
        z = p[i + 2],
        q = M[3] * x + M[7] * y + M[11] * z + M[15]
      if (q < 0.06) {
        v[j + 2] = -2
        continue
      }
      v[j] = (1 + (M[0] * x + M[4] * y + M[8] * z + M[12]) / q) * w * 0.5
      v[j + 1] = (1 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / q) * h * 0.5
      v[j + 2] = (M[2] * x + M[6] * y + M[10] * z + M[14]) / q
      if (tex) {
        v[j + 3] = g.attributes.uv.getX(i / 3)
        v[j + 4] = g.attributes.uv.getY(i / 3)
        continue
      }
      const r = n[i],
        s = n[i + 1],
        t = n[i + 2]
      const ax = N[0] * r + N[3] * s + N[6] * t,
        ay = N[1] * r + N[4] * s + N[7] * t,
        az = N[2] * r + N[5] * s + N[8] * t
      const len = 1 / Math.sqrt(ax * ax + ay * ay + az * az + 1e-10)
      const spec = lit ? Math.pow(Math.max(0, (0.35 * ax + 0.58 * ay + 0.72 * az) * len), 26) * 0.65 : 0
      const k = lit ? 0.26 + 0.9 * Math.max(0, (0.35 * ax + 0.76 * ay + 0.57 * az) * len) + lum : 1
      const rim = lit ? Math.max(0, (-ax * 0.95 + ay * 0.22 - az * 0.19) * len) ** 4 * 0.39 : 0
      v[j + 3] = (1 - fog) * 255 * Math.sqrt(c[i] * base.r * k + spec + (glow?.r || 0) * str) + fog * 37
      v[j + 4] =
        (1 - fog) * 255 * Math.sqrt(c[i + 1] * base.g * k + spec + rim * 0.47 + (glow?.g || 0) * str) +
        fog * 81
      v[j + 5] =
        (1 - fog) * 255 * Math.sqrt(c[i + 2] * base.b * k + spec + rim + (glow?.b || 0) * str) +
        fog * 122
    }
    for (let i = 0; i < idx.length; i += 3)
      tri(idx[i] * 6, idx[i + 1] * 6, idx[i + 2] * 6, v, m.opacity, tex)
  }
  function render(scene: T.Scene, camera: T.Camera) {
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    depth.fill(2)
    buf.fill(0)
    if (scene.background) {
      const dir = camera.getWorldDirection(temp),
        line =
          h *
          (0.5 + dir.y / (2 * Math.tan((Math.PI * 31) / 180) * Math.max(0.3, Math.hypot(dir.x, dir.z))))
      for (let y = 0; y < h; y++) {
        const u = Math.max(0, 1 - (Math.abs(y - line) / h) * 2)
        const road = y > line,
          grid = road && Math.abs((((240 * h) / (y - line)) % 120) - 60) < 2
        buf.fill(
          road
            ? rgb(12 + u * 25, 29 + u * 35 + (grid ? 14 : 0), 51 + u * 58 + (grid ? 16 : 0))
            : rgb(8 + u * 39, 17 + u * 84, 43 + u * 102),
          y * w,
          (y + 1) * w
        )
      }
    }
    const transparent: T.Mesh[] = []
    scene.traverseVisible((o) => {
      const m = o as T.InstancedMesh
      if (
        !m.isMesh ||
        (m.geometry.type === 'PlaneGeometry' && m.geometry.attributes.position.getX(0) < -50)
      )
        return
      if (m.isInstancedMesh) {
        for (let i = 0; i < m.count; i++) mesh(m, i)
      } else if ((m.material as T.Material).transparent) transparent.push(m)
      else mesh(m)
    })
    transparent.forEach((m) => mesh(m))
    ctx.putImageData(img, 0, 0)
    scene.traverseVisible((node) => {
      const o = node as T.LineSegments
      if (o.isLineSegments && o.renderOrder === 3) {
        const a = o.geometry.attributes.position
        ctx.beginPath()
        ctx.setLineDash([8, 5])
        ctx.lineWidth = 2
        ctx.strokeStyle = '#1ffaff'
        for (let i = 0; i < a.count; i += 2) {
          const u = new T.Vector3().fromBufferAttribute(a, i).project(camera)
          const v = temp.fromBufferAttribute(a, i + 1).project(camera)
          if (u.z > 1 || v.z > 1) continue
          ctx.moveTo(((u.x + 1) * w) / 2, ((1 - u.y) * h) / 2)
          ctx.lineTo(((v.x + 1) * w) / 2, ((1 - v.y) * h) / 2)
        }
        ctx.stroke()
        ctx.setLineDash([])
      }
      if ((node as T.Points).isPoints && o.geometry.attributes.launch) {
        const { position, launch } = o.geometry.attributes
        for (let i = 0; i < position.count; i++) {
          const phase = (performance.now() / 1000 + launch.getW(i)) % 3.42
          temp
            .fromBufferAttribute(position, i)
            .addScaledVector(new T.Vector3().fromBufferAttribute(launch, i), 1 - Math.exp(-phase * 1.9))
          temp.y -= phase * phase * 1.4
          temp.project(camera)
          if (temp.z >= 1) continue
          ctx.fillStyle = ['#92eaff', '#ffcf80', '#dc9bff'][i % 3]
          ctx.globalAlpha = 1 - phase / 3.42
          ctx.fillRect(((temp.x + 1) * w) / 2, ((1 - temp.y) * h) / 2, 3, 3)
        }
        ctx.globalAlpha = 1
      }
    })
  }
  return { render, resize }
}
