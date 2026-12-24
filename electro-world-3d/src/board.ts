import * as T from 'three'
import { gsap } from 'gsap'
import { bench, paint } from './world'
import { makePart } from './parts'
import { solve, probe, part, type Kind, type Network, type Part } from './circuit'
import { check, names, lessons, task } from './missions'
import { tr, user, save, db, type Run } from './profile'
import { fx, say } from './audio'
import { $, fill, btn, ib, toast } from './ui'
export const dict: Record<string, string[]> = {
  battery: ['بطارية', 'Battery'],
  lamp: ['مصباح', 'Lamp'],
  switch: ['مفتاح', 'Switch'],
  motor: ['محرك', 'Motor'],
  bell: ['جرس', 'Bell'],
  fuse: ['مصهر', 'Fuse'],
  ammeter: ['أميتر', 'Ammeter'],
  voltmeter: ['فولتميتر', 'Voltmeter'],
  resistor: ['مقاومة', 'Resistor'],
  material: ['عيّنة', 'Sample'],
  socket: ['وصلة', 'Link'],
  hospital: ['المستشفى', 'Hospital'],
  pump: ['مضخة', 'Pump'],
  ad: ['إعلان', 'Advert'],
  graphite: ['جرافيت', 'Graphite'],
  glass: ['زجاج', 'Glass'],
  copper: ['نحاس', 'Copper'],
  rubber: ['مطاط', 'Rubber'],
}
const words: Record<string, string[]> = {
  open: ['المسار مفتوح. تحقق من طريق العودة.', 'Open circuit. Check the return wire.'],
  live: ['التيار يمر', 'Current flowing'],
  short: [
    'قصر كهربائي! فصلت الحماية المصدر. أزل مسار القصر.',
    'Short circuit! Source isolated. Remove the bypass.',
  ],
  overload: [
    'حمل زائد! عدّل الدائرة والمس القطعة التالفة لاستبدالها.',
    'Overload! Fix the circuit and tap the failed part to replace it.',
  ],
  invalid: ['توصيل غير صالح. راجع أقطاب البطاريات.', 'Incompatible sources. Check battery terminals.'],
  openTest: ['توقف المحرك. أغلق المفتاح الآن واختبر.', 'Motor stopped. Close the switch and test.'],
  disconnect: [
    'المصباحان يعملان. المس مصباحًا لفصله ثم اختبر.',
    'Both lamps lit. Tap one to remove it and test.',
  ],
  restore: ['أعد المصباح الآن، ثم اختبر للمرة الأخيرة.', 'Refit the lamp. Test once more.'],
  wrong: ['راجع شرط المهمة وقراءات القطع.', 'Check the goal and the part readings.'],
  fault: ['المس السلك المعطّل لإصلاحه.', 'Touch the faulty wire to mend it.'],
  measure: ['فعّل المسبار وقِس الجهد بين طرفي سلك.', 'Select a probe and test both ends of a lead.'],
  scan: ['استخدم الأشعة لكشف القطع.', 'Scan to reveal the break.'],
  budget: ['تجاوزت القدرة 5 W. افصل الحمل غير الضروري.', 'Above 5 W. Disconnect the optional load.'],
  win: ['تحققت الشروط', 'Mission complete'],
  next: ['نجحت المعايرة. حان دور المحطة المركزية.', 'Calibration complete. Restore the core.'],
}
export const message = (key: string) => words[key]?.[db.lang] || key
export function goal(run: Run) {
  const q = run.q
  if (!q.id)
    return tr(
      'أضف مكونات من الحقيبة، واسحب بين الأطراف. المس جسم القطعة لضبطها.',
      'Add parts from the bag. Drag between posts. Tap a component to adjust it.'
    )
  if (q.step === 1) return message(q.id === 3 ? 'openTest' : 'disconnect')
  if (q.step === 2) return message('restore')
  if (q.target) return lessons[7][2 + db.lang] + ' ' + q.target.toFixed(2) + ' A'
  return lessons[q.id - 1][2 + db.lang]
}
const val = (n: number) => (Number.isFinite(n) ? Number(n.toFixed(3)).toString() : '∞')
const camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 400)
const dispose = (o: T.Object3D) => {
  o.traverse((c) => {
    const x = c as T.Mesh
    if (x.geometry) x.geometry.dispose()
    if (x.material)
      for (const m of [x.material].flat()) {
        ;(m as T.MeshBasicMaterial).map?.dispose()
        m.dispose()
      }
  })
  o.removeFromParent()
}
const partName = (p: Part) => dict[p.name || p.kind][db.lang]
const actionName = (p: Part) => {
  if (p.failed) return tr('استبدال', 'Replace')
  if (p.kind === 'switch') return p.closed ? tr('مغلق', 'Closed') : tr('مفتوح', 'Open')
  if (p.kind === 'material') return dict[p.material!][db.lang]
  if (!p.closed) return tr('إعادة', 'Restore')
  if (p.kind === 'battery') return p.value + ' V'
  if (p.kind === 'fuse') return p.limit + ' A'
  if (p.kind === 'voltmeter' || p.kind === 'ammeter') return ''
  return p.value + ' Ω'
}
type Vec = { x: number; y: number }
export class Board {
  run: Run
  cables = new T.Group()
  glow = new T.PointLight(0xffc256, 0, 6)
  sizeObserver?: ResizeObserver
  models: ReturnType<typeof makePart>[] = []
  positions: Vec[] = []
  centers: Vec[] = []
  reading: ReturnType<typeof solve>
  selected = -1
  tool = 'wire'
  flow = 0
  inspect = -1
  zoom = 1
  tilt = 0.49
  history: Network[] = []
  finish: () => void
  panel: (content: string, title: string) => void
  close: () => void
  note = ''
  down = -1
  turnX = 0
  turnY = 0
  rotating = false
  prev: Vec = { x: 0, y: 0 }
  get q() {
    return this.run.q
  }
  get net() {
    return this.q.net
  }
  get lab() {
    return this.run.mode === 'lab'
  }
  constructor(r: Run, finish: () => void, panel: Board['panel'], close: () => void) {
    bench.add(this.cables, this.glow)
    this.run = r
    this.finish = finish
    this.panel = panel
    this.close = close
    this.reading = solve(this.net)
    $('view').innerHTML = `<div class="bench">
 <header class="bar"><div class="row">${ib('pause', 'Menu', tr('القائمة', 'Menu'))}<div><small class="kicker">ELECTRO / ${this.lab ? 'LAB' : String(this.q.id).padStart(2, '0')}</small><h3>${this.lab ? tr('المختبر الحر', 'Free lab') : names[this.q.id - 1][db.lang]}</h3></div></div>
 <div class="row">${this.lab ? btn('add', 'Plus', tr('مكوّن', 'Add')) : '<b id="clock" dir="ltr"></b>'}${ib('help', 'CircleHelp', tr('طريقة اللعب', 'Help'))}${ib('closeBoard', 'X', tr('مغادرة اللوحة', 'Exit bench'))}</div></header>
 <div class="work"><aside class="instruments">
 <div class="speech"><div class="row"><img src="./art4.webp" alt=""><strong dir="ltr">VOLT</strong>${ib('hint', 'Lightbulb', tr('تلميح', 'Hint'))}</div><p id="objective"></p></div>
 <div id="meters"></div><div id="advice" aria-live="polite"></div></aside><div class="desk" id="desk"></div></div>
 <div class="toolbelt"><div id="tools" class="row"></div>${btn('test', 'Zap', tr('اختبر الدائرة', 'Test circuit'), 'primary')}</div></div>`
    const d = $('desk')
    d.onpointerdown = (e) => this.pointer(e, 'down')
    d.onpointermove = (e) => this.pointer(e, 'move')
    d.onpointerup = (e) => this.pointer(e, 'up')
    d.onpointercancel = () => {
      this.down = -1
      this.rotating = false
      this.selected = -1
      this.draw()
    }
    this.build()
    this.sizeObserver = new ResizeObserver(() => this.layout())
    this.sizeObserver.observe(d)
    gsap.fromTo(
      this,
      { zoom: 0.78 },
      { zoom: 1, duration: 0.42, ease: 'power2.out', onUpdate: () => this.layout() }
    )
  }
  destroy() {
    this.sizeObserver?.disconnect()
    dispose(this.cables)
    this.glow.removeFromParent()
    gsap.killTweensOf(this)
    this.models.forEach((m) => dispose(m.object))
    this.models = []
  }
  build() {
    this.models.forEach((m) => dispose(m.object))
    this.models = this.net.parts.map((p) => makePart(p.kind))
    this.models.forEach((m) => bench.add(m.object))
    this.refresh()
  }
  refresh() {
    this.selected = this.down = -1
    this.note = ''
    this.reading = solve(this.net)
    if (this.lab) user().lab = this.q
    save()
    this.layout()
    this.info()
  }
  info() {
    const r = this.reading,
      q = this.q
    const easy = db.grade === 0,
      advanced = db.grade === 2
    const explain = easy
      ? tr('المس الحلقات الذهبية للتوصيل.', 'Use the gold rings to connect.')
      : advanced
        ? 'V = I × R · P = V × I'
        : ''
    $('objective').textContent = goal(this.run) + (explain ? ' ' + explain : '')
    const stat = (l: string, x: string) =>
      '<div><small>' + l + '</small><b dir="ltr">' + x + '</b></div>'
    const bad = r.status === 'short' || r.status === 'invalid'
    $('meters').innerHTML =
      stat(tr('التيار', 'Supply'), bad ? '—' : val(r.current) + ' A') +
      stat(tr('القدرة', 'Power'), bad ? '—' : val(r.watts) + ' W') +
      stat(
        tr('المكافئة', 'Equivalent'),
        bad || this.net.parts.filter((v) => v.kind === 'battery').length !== 1
          ? '—'
          : val(Math.round(r.eq * 100) / 100) + ' Ω'
      ) +
      stat(tr('الأسلاك', 'Leads'), this.net.wires.length + (this.lab ? '' : ' / ' + q.opt))
    $('advice').textContent =
      this.note ||
      (this.tool === 'probe'
        ? tr('المس نقطتين لقياس فرق الجهد', 'Touch two posts to measure voltage')
        : this.tool === 'inspect'
          ? tr('اختر قطعة لفحصها', 'Select a part to inspect')
          : this.tool === 'delete'
            ? tr('اختر قطعة لحذفها', 'Tap to delete a part')
            : q.id === 9 && !q.found
              ? message('measure')
              : q.id === 2 && !q.scan
                ? message('scan')
                : r.status === 'open'
                  ? tr(
                      'اسحب بين طرفين أو المسهما بالتتابع.',
                      'Drag between two posts or tap each in turn.'
                    )
                  : message(r.status))
    $('advice').className = bad || r.burn.length ? 'bad' : ''
    const control = (id: string, ic: string, l: string, on = false) => btn(id, ic, l, on ? 'active' : '')
    $('tools').innerHTML = [
      control('undo', 'Undo2', tr('تراجع', 'Undo')),
      control('reset', 'RotateCcw', tr('إعادة', 'Reset')),
      control('probe', 'Gauge', tr('مسبار', 'Probe'), this.tool === 'probe'),
      control('xray', 'ScanLine', tr('أشعة', 'Scan'), q.scan),
      control(
        'flow',
        'Activity',
        [tr('التدفق', 'Flow'), tr('اصطلاحي', 'Current'), tr('إلكترونات', 'Electrons')][this.flow],
        !!this.flow
      ),
      control('inspect', 'Move3d', tr('فحص', 'Inspect'), this.tool === 'inspect'),
      control('tilt', 'Layers', tr('الزاوية', 'Tilt'), this.tilt > 0.6),
      this.lab ? control('delete', 'Trash2', tr('حذف', 'Remove'), this.tool === 'delete') : '',
    ].join('')
    fill()
  }
  layout() {
    const d = $('desk')
    if (!d) return
    const b = d.getBoundingClientRect(),
      w = b.width,
      h = b.height,
      n = this.net.parts.length
    let cols = 1,
      best = 0
    for (let k = 1; k <= Math.max(1, n); k++) {
      const s = Math.min(w / k / 4.48, h / Math.ceil(Math.max(n, 1) / k) / 3.87)
      if (s > best) {
        best = s
        cols = k
      }
    }
    const rows = Math.ceil(n / cols),
      s = Math.min(best, 110) * this.zoom
    const cx = innerWidth / 2 - b.left,
      cy = innerHeight / 2 - b.top
    const inspect = this.inspect >= 0,
      scale = inspect ? Math.min(w / 4.45, h / 4.3) : s,
      tilt = inspect ? 0.32 : this.tilt
    Object.assign(camera, {
      left: -innerWidth / 2 / scale,
      right: innerWidth / 2 / scale,
      top: innerHeight / 2 / scale,
      bottom: -innerHeight / 2 / scale,
    })
    camera.position.set(0, 90 * Math.cos(tilt), 90 * Math.sin(tilt))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    this.positions = []
    this.centers = []
    this.models.forEach(({ object: o }, i) => {
      const row = Math.floor(i / cols),
        width = Math.min(n - row * cols, cols)
      const x = inspect ? w / 2 : (((i % cols) + 0.5) * w) / width,
        y = inspect ? h / 2 : ((row + 0.5) * h) / rows - 5
      o.visible = !inspect || this.inspect === i
      o.position.set((x - cx) / scale, 0, ((y - cy) / scale + 0.33 * Math.sin(tilt)) / Math.cos(tilt))
      o.rotation.set(inspect ? this.turnX : 0, inspect ? this.turnY : 0, 0)
      this.centers.push({ x, y })
      for (const side of [-1, 1]) this.positions.push({ x: x + side * 1.4 * scale, y })
    })
    d.style.setProperty('--part', scale + 'px')
    this.draw()
  }
  draw() {
    while (this.cables.children.length) dispose(this.cables.children[0])
    const d = $('desk')
    if (!d) return
    if (this.inspect >= 0) {
      const i = this.inspect,
        p = this.net.parts[i]
      d.innerHTML =
        '<div class="inspect">' +
        btn('leaveInspect', 'X', tr('إنهاء الفحص', 'Close')) +
        '<span>' +
        partName(p) +
        ' · ' +
        tr('اسحب للتدوير', 'Drag to rotate') +
        '</span><b dir="ltr">' +
        val(this.reading.drop[i]) +
        ' V · ' +
        val(this.reading.amps[i]) +
        ' A · ' +
        val(this.reading.power[i]) +
        ' W</b></div>'
      fill()
      return
    }
    const pos = ({ x, y }: Vec) => 'left:' + x + 'px;top:' + y + 'px'
    const bounds = d.getBoundingClientRect()
    let wires = ''
    this.net.wires.forEach(({ a, b, broken }, j) => {
      const u = this.positions[a],
        v = this.positions[b],
        dx = v.x - u.x,
        dy = v.y - u.y
      const s = Number.parseFloat(d.style.getPropertyValue('--part'))
      const gap = s * (1.16 + (j % 3) * 0.15)
      const curve =
        Math.abs(dy) < 10
          ? u.y < d.clientHeight * 0.45 !== (j % 2 === 1)
            ? gap
            : -gap
          : (dy > 0 ? 1 : -1) * Math.min(Math.abs(dy) * 0.38, gap)
      const ex = (k: number) => (k % 2 ? 1 : -1) * s * (Math.abs(dx) > s * 5 ? 0.95 : 0.64)
      const path =
        'M ' +
        u.x +
        ' ' +
        u.y +
        ' C ' +
        (u.x + ex(a)) +
        ' ' +
        (u.y + curve * 1.37) +
        ' ' +
        (v.x + ex(b)) +
        ' ' +
        (v.y + (Math.abs(dy) < 10 ? curve : -curve) * 1.37) +
        ' ' +
        v.x +
        ' ' +
        v.y
      const cut = broken && ((this.q.id === 2 && this.q.scan) || this.q.found)
      const f = this.reading.flow[j],
        moving = this.flow && Math.abs(f) > 0.00001
      const col = cut
        ? '#ff625b'
        : a === 0 || b === 0
          ? '#ff6251'
          : a === 1 || b === 1
            ? '#4aceff'
            : ['#d7a4ff', '#ffc14e', '#39f2bd'][j % 3]
      // Convert the projected control polygon to a raised 3D wire. The SVG hit corridor
      // uses the exact same cubic in screen space, independent of camera tilt.
      if (!cut) {
        const point = (x: number, y: number, h: number) =>
          new T.Vector3(
            (x + bounds.left - innerWidth / 2) / s,
            h,
            ((y + bounds.top - innerHeight / 2) / s + h * Math.sin(this.tilt)) / Math.cos(this.tilt)
          )
        const height = 1.45 + (j % 3) * 0.16
        const spline = new T.CubicBezierCurve3(
          point(u.x, u.y, 0.36),
          point(u.x + ex(a), u.y + curve * 1.37, height),
          point(v.x + ex(b), v.y + (Math.abs(dy) < 10 ? curve : -curve) * 1.37, height),
          point(v.x, v.y, 0.36)
        )
        const cable = new T.Mesh(
          new T.TubeGeometry(spline, 36, Math.max(0.05, 3.4 / s), 8, false),
          new T.MeshStandardMaterial({
            color: col,
            metalness: 0.33,
            roughness: 0.28,
            emissive: col,
            emissiveIntensity: 0.1,
          })
        )
        this.cables.add(cable)
      }
      wires +=
        '<g data-lead="' +
        j +
        '" class="' +
        (cut ? 'cut' : '') +
        '"><path d="' +
        path +
        '" stroke="transparent" stroke-width="24"/><path d="' +
        path +
        '" stroke="#031626" stroke-width="10"/><path d="' +
        path +
        '" stroke="' +
        col +
        '" stroke-width="6"/><path d="' +
        path +
        '" stroke="#ffffff65" stroke-width="2" transform="translate(0,-1)"/>' +
        (moving
          ? '<path class="pulse" d="' +
            path +
            '" stroke="' +
            (this.flow === 2 ? '#fff583' : 'white') +
            '" stroke-width="5" style="animation-direction:' +
            (f > 0 === (this.flow === 1) ? 'normal' : 'reverse') +
            '"/>'
          : '') +
        '</g>'
    })
    d.innerHTML =
      '<svg class="wires" width="100%" height="100%" fill="none" stroke-linecap="round">' +
      wires +
      '<path id="dragline" stroke="#72fff8" stroke-width="4" stroke-dasharray="8 6"/></svg>' +
      this.net.parts
        .map((p, i) => {
          const value =
            (this.q.scan || db.grade === 2) && !(this.q.id === 9 && !this.q.found)
              ? '<b dir="ltr">' +
                val(Math.abs(this.reading.drop[i])) +
                ' V · ' +
                val(Math.abs(this.reading.amps[i])) +
                ' A</b>'
              : ''
          return (
            '<button class="component ' +
            (p.failed ? 'broken' : '') +
            '" style="' +
            pos(this.centers[i]) +
            '" data-do="part-' +
            i +
            '"><span>' +
            partName(p) +
            ' <bdi>' +
            actionName(p) +
            '</bdi></span>' +
            value +
            '</button>'
          )
        })
        .join('') +
      this.positions
        .map(
          (v, i) =>
            '<button class="post ' +
            (this.selected === i ? 'sel' : '') +
            '" data-post="' +
            i +
            '" aria-label="' +
            partName(this.net.parts[i >> 1]) +
            ' ' +
            (i + 1) +
            '" style="' +
            pos(v) +
            '">' +
            (this.net.parts[i >> 1].kind === 'battery' ? (i % 2 ? '−' : '+') : '') +
            '</button>'
        )
        .join('') +
      (!this.net.parts.length
        ? btn('add', 'Plus', tr('أضف أول مكوّن', 'Add your first component'), 'center primary')
        : '')
  }
  pointer(e: PointerEvent, type: string) {
    const d = $('desk'),
      b = d.getBoundingClientRect(),
      x = e.clientX - b.left,
      y = e.clientY - b.top,
      el = e.target as HTMLElement
    if (this.inspect >= 0) {
      if (type === 'down' && !el.closest('button')) {
        d.setPointerCapture(e.pointerId)
        this.rotating = true
        this.prev = { x, y }
      }
      if (type === 'move' && this.rotating) {
        this.turnY += (x - this.prev.x) * 0.02
        this.turnX += (y - this.prev.y) * 0.02
        this.prev = { x, y }
        this.models[this.inspect].object.rotation.set(this.turnX, this.turnY, 0)
      }
      if (type === 'up') this.rotating = false
      return
    }
    if (type === 'down') {
      const w = el.closest<HTMLElement>('[data-lead]')
      if (w) {
        this.lead(+w.dataset.lead!)
        return
      }
      if (!el.dataset.post) {
        if (!el.closest('button')) {
          this.selected = -1
          this.draw()
        }
        return
      }
      this.down = +el.dataset.post
      d.setPointerCapture(e.pointerId)
    }
    if (this.down < 0) return
    const u = this.positions[this.down]
    if (type === 'move')
      $('dragline')?.setAttribute(
        'd',
        'M ' + u.x + ' ' + u.y + ' Q ' + x + ' ' + (u.y - 30) + ' ' + x + ' ' + y
      )
    if (type === 'up') {
      const start = this.down
      this.down = -1
      let near = -1,
        min = 30
      this.positions.forEach((p, i) => {
        const dist = Math.hypot(x - p.x, y - p.y)
        if (dist < min) {
          near = i
          min = dist
        }
      })
      if (near >= 0 && near !== start) this.connect(start, near)
      else if (near === start && this.selected >= 0 && this.selected !== start)
        this.connect(this.selected, start)
      else {
        this.selected = this.selected === start ? -1 : start
        fx()
        this.draw()
      }
    }
  }
  snapshot() {
    this.history.push(structuredClone(this.net))
    if (this.history.length > 35) this.history.shift()
  }
  connect(a: number, b: number) {
    this.selected = -1
    if (this.tool === 'probe') {
      const x = probe(this.reading, a, b)
      this.note = x === null ? tr('نقطتان غير مرتبطتين', 'Floating probes') : 'ΔV = ' + val(x) + ' V'
      if (this.q.id === 9) {
        const w = this.net.wires[this.q.fault]
        if ([w.a, w.b].includes(a) && [w.a, w.b].includes(b) && Math.abs(x || 0) > 5.9) {
          this.q.found = true
          this.note += ' · ' + message('fault')
          save()
        }
      }
      this.draw()
      this.info()
      fx('pick')
      return
    }
    if (this.q.fault >= 0) {
      toast(message(this.q.id === 2 ? 'scan' : 'measure'))
      this.draw()
      return
    }
    const exists = this.net.wires.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a))
    if (
      !exists &&
      this.net.wires.length <
        (this.run.mode === 'pro' || (this.run.diff === 2 && !this.lab)
          ? this.q.opt
          : this.run.diff === 1 && !this.lab
            ? this.q.opt + 2
            : 36)
    ) {
      this.snapshot()
      this.net.wires.push({ a, b })
      fx('wire')
    } else
      toast(
        exists
          ? tr('السلك موجود', 'Already connected')
          : tr('نفدت الأسلاك. أعد ترتيبها.', 'No leads left. Rewire.')
      )
    this.refresh()
  }
  lead(i: number) {
    const w = this.net.wires[i]
    if (this.q.fault >= 0) {
      if (!(this.q.id === 2 ? this.q.scan : this.q.found)) {
        toast(message(this.q.id === 2 ? 'scan' : 'measure'))
        return
      }
      if (!w.broken) {
        toast(tr('السلك سليم', 'Wire intact'))
        return
      }
      this.snapshot()
      w.broken = false
      fx('wire')
    } else {
      this.snapshot()
      this.net.wires.splice(i, 1)
    }
    this.refresh()
  }
  tap(i: number) {
    const p = this.net.parts[i]
    if (this.tool === 'inspect') {
      this.inspect = i
      this.turnX = this.turnY = 0
      this.layout()
      return
    }
    if (this.lab && this.tool === 'delete') {
      this.snapshot()
      this.net.parts.splice(i, 1)
      this.net.wires = this.net.wires
        .filter((w) => w.a >> 1 !== i && w.b >> 1 !== i)
        .map((w) => ({ a: w.a > 2 * i ? w.a - 2 : w.a, b: w.b > 2 * i ? w.b - 2 : w.b }))
      this.tool = 'wire'
      this.build()
      return
    }
    if (p.failed) {
      this.snapshot()
      p.failed = false
    } else if (p.kind === 'switch' || (p.kind === 'lamp' && (this.lab || [5, 6].includes(this.q.id)))) {
      this.snapshot()
      p.closed = !p.closed
      fx(p.closed ? 'wire' : 'click')
    } else if (p.kind === 'material') {
      this.snapshot()
      const list = ['glass', 'rubber', 'graphite', 'copper']
      p.material = list[(list.indexOf(p.material!) + 1) % list.length]
    } else if (
      (p.kind === 'resistor' && this.q.id !== 9) ||
      (this.lab && ['battery', 'motor', 'bell', 'fuse'].includes(p.kind))
    ) {
      const unit = p.kind === 'battery' ? 'V' : p.kind === 'fuse' ? 'A' : 'Ω'
      const values =
        p.kind === 'battery'
          ? [1.5, 3, 4.5, 6, 9, 12]
          : p.kind === 'fuse'
            ? [0.25, 0.5, 1, 2, 4]
            : [1, 2, 4, 6, 8, 10, 12, 15, 18, 24, 30, 48, 60, 100, 220, 470, 1000]
      this.panel(
        '<div class="grid values">' +
          values
            .map((v) =>
              btn(
                'value-' + i + '-' + v,
                '',
                v + ' ' + unit,
                (p.kind === 'fuse' ? p.limit : p.value) === v ? 'active' : ''
              )
            )
            .join('') +
          '</div>',
        partName(p)
      )
      return
    } else {
      this.note =
        partName(p) +
        ' · ' +
        val(this.reading.drop[i]) +
        ' V · ' +
        val(this.reading.amps[i]) +
        ' A · ' +
        val(this.reading.power[i]) +
        ' W' +
        (p.limit ? ' · ' + tr('الحد ', 'Limit ') + p.limit + (p.kind === 'lamp' ? ' W' : ' A') : '')
      this.info()
      return
    }
    this.refresh()
  }
  test() {
    if (this.inspect >= 0) this.do('leaveInspect')
    const r = this.reading
    this.run.tries++
    if (r.burn.length) {
      this.snapshot()
      r.burn.forEach((i) => (this.net.parts[i].failed = true))
      this.refresh()
    }
    if (this.lab) {
      this.note = message(r.status)
      this.info()
      fx(
        this.net.parts.some((p, i) => p.kind === 'bell' && r.power[i] > 0.01)
          ? 'bell'
          : r.status === 'live'
            ? 'wire'
            : 'fail'
      )
      return
    }
    const before = this.q.step,
      res = check(this.q, r)
    if (res === 'win') {
      this.finish()
      return
    }
    if (res === 'next') {
      this.run.q = task(12, 1)
      this.history = []
      this.build()
      fx('pick')
      say(12)
    } else if (before === this.q.step) {
      this.run.errors.push(res)
      fx('fail')
      say(13)
    } else fx('pick')
    this.note =
      message(res) +
      (this.run.errors.length > 1 && this.run.diff === 0
        ? ' ' + lessons[this.q.id - 1][6 + db.lang]
        : '')
    this.info()
    save()
  }
  do(cmd: string) {
    const [k, arg, v] = cmd.split('-')
    if (this.inspect >= 0 && k !== 'leaveInspect') {
      this.inspect = -1
      this.layout()
    }
    switch (k) {
      case 'part':
        this.tap(+arg)
        return
      case 'test':
        this.test()
        return
      case 'undo': {
        const prev = this.history.pop()
        if (prev) {
          this.q.net = prev
          this.build()
        } else toast(tr('لا توجد خطوة سابقة', 'Nothing to undo'))
        return
      }
      case 'reset':
        this.snapshot()
        if (this.lab) this.q.net = { parts: [], wires: [] }
        else {
          const t = task(this.q.id, this.q.stage)
          t.target = this.q.target
          if (this.q.fault >= 0) {
            t.fault = this.q.fault
            t.net.wires.forEach((w, i) => (w.broken = i === t.fault))
          }
          this.run.q = t
          this.history = []
        }
        this.tool = 'wire'
        this.build()
        return
      case 'add':
        this.panel(
          '<div class="grid choices">' +
            Object.keys(dict)
              .slice(0, 11)
              .map((x, i) =>
                btn(
                  'new-' + x,
                  [
                    'BatteryFull',
                    'Lightbulb',
                    'Power',
                    'Settings',
                    'Radio',
                    'ShieldCheck',
                    'Gauge',
                    'Gauge',
                    'Activity',
                    'Layers',
                    'Cable',
                  ][i],
                  dict[x][db.lang]
                )
              )
              .join('') +
            '</div>',
          tr('حقيبة الأدوات', 'Components')
        )
        return
      case 'new':
        this.close()
        if (this.net.parts.length >= 9) {
          toast(tr('الحد تسع قطع في اللوحة', 'Nine components per board'))
          return
        }
        this.snapshot()
        this.net.parts.push(part(arg as Kind))
        this.tool = 'wire'
        this.build()
        return
      case 'value': {
        this.snapshot()
        const p = this.net.parts[+arg]
        if (p.kind === 'fuse') p.limit = +v
        else p.value = +v
        this.close()
        this.refresh()
        return
      }
      case 'probe':
      case 'inspect':
      case 'delete':
        this.tool = this.tool === k ? 'wire' : k
        this.selected = -1
        this.note = ''
        break
      case 'xray':
        fx('pick')
        this.q.scan = !this.q.scan
        this.note = ''
        save()
        break
      case 'flow':
        this.flow = (this.flow + 1) % 3
        this.note = [
          tr('توقف عرض التدفق', 'Flow hidden'),
          tr(
            'التيار الاصطلاحي خارج المصدر من الموجب إلى السالب.',
            'Conventional current outside the source goes from + to −.'
          ),
          tr(
            'الإلكترونات في السلك الفلزي تتحرك بعكس التيار الاصطلاحي.',
            'Electrons drift opposite to conventional current in metal.'
          ),
        ][this.flow]
        break
      case 'tilt':
        this.tilt = this.tilt > 0.6 ? 0.49 : 0.83
        this.layout()
        break
      case 'leaveInspect':
        this.inspect = -1
        this.tool = 'wire'
        this.layout()
        break
      case 'hint': {
        this.run.hints++
        const l = lessons[this.q.target ? 7 : this.q.id - 1]
        this.note = this.lab
          ? tr(
              'انقر على سلك لإزالته. تحمي الدائرة نفسها من القصر.',
              'Tap a wire to remove it. Shorts trigger protection.'
            )
          : this.run.hints === 1 && this.reading.status === 'short'
            ? message('short')
            : this.run.hints === 1 && this.run.diff > 0
              ? goal(this.run)
              : l[6 + db.lang] +
                (this.run.hints > 1
                  ? ' ' +
                    (this.q.target
                      ? 'R = V / I'
                      : this.q.id === 3
                        ? tr(
                            'اترك المفتاح مفتوحًا في الاختبار الأول.',
                            'Keep the switch open on the first test.'
                          )
                        : this.q.id === 1
                          ? tr(
                              'لكل قطب طرف مختلف من المصباح.',
                              'Each pole needs a different lamp terminal.'
                            )
                          : goal(this.run))
                  : '')
        say(this.q.target ? 8 : this.q.id)
        save()
        break
      }
    }
    this.info()
    this.draw()
  }
  frame(t: number) {
    this.glow.intensity = 0
    this.models.forEach((m, i) => {
      const p = this.net.parts[i],
        r = this.reading,
        k = p.kind
      if (k === 'lamp' && m.object.visible && r.power[i] > 0.01 && this.glow.intensity === 0) {
        this.glow.position.copy(m.object.position)
        this.glow.position.y = 1.62
        this.glow.intensity = Math.min(4, r.power[i] * 1.4)
      }
      m.update(
        t,
        Math.min(1, r.power[i] / (k === 'lamp' ? p.limit! : 1.6)),
        p.closed,
        !!p.failed,
        k === 'material'
          ? p.material!
          : k === 'voltmeter'
            ? val(r.drop[i]) + ' V'
            : k === 'ammeter'
              ? val(r.amps[i]) + ' A'
              : String(p.value)
      )
    })
    paint(bench, camera)
  }
}
